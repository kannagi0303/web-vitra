import { lightTargets, shadowTargets } from './controller.js'
import type { AuraRegion } from './region.js'
import type { Lamp } from './index.js'

interface Tile {
  x: number
  y: number
  side: number
  dpr: number
}

interface Pointer {
  x: number
  y: number
  opacity: number
}

/** Draw inner edge highlights with the same radial and depth curves as Vitra Motion. */
export function paintRims(
  ctx: CanvasRenderingContext2D,
  lamp: Lamp,
  p: Pointer,
  tile: Tile,
  nav: Element | null,
  windows: HTMLElement[],
  region?: AuraRegion,
) {
  const { body } = document
  const { x, y, side, dpr } = tile
  const day = body.classList.contains('day')
  const flat = body.classList.contains('flat')
  const prefersLight = region && matchMedia('(prefers-color-scheme: light)').matches
  const power = (lamp.power / 100) * p.opacity
  function gradient(reach: number, lip: boolean) {
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, reach)
    for (let i = 0; i <= 20; i++) {
      const t = i / 20
      const weight = lip ? 1 - t * t * (3 - 2 * t) : 1 - t
      const alpha = Math.round(255 * Math.pow(weight, lamp.falloff / 50))
      g.addColorStop(t, lamp.hue + alpha.toString(16).padStart(2, '0'))
    }
    return g
  }
  const rim = gradient(lamp.reach, false)
  const glint = gradient((lamp.reach * 96) / 110, true)

  function intersects(b: DOMRect) {
    return (
      b.width > 0 && b.height > 0 && b.right >= x && b.left <= x + side && b.bottom >= y && b.top <= y + side
    )
  }

  function light(el: Element, solid = false, toggle = false) {
    const b = el.getBoundingClientRect()
    if (!intersects(b)) return
    const style = getComputedStyle(el)
    const corner = style.borderTopLeftRadius
    const radius = Math.min(
      (parseFloat(corner) || 0) * (corner.endsWith('%') ? Math.min(b.width, b.height) / 100 : 1),
      b.width / 2,
      b.height / 2,
    )
    if (solid) {
      // An overlapping pane hides highlights from every pane behind it.
      ctx.beginPath()
      ctx.roundRect(b.x, b.y, b.width, b.height, radius)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.globalAlpha = 1
      ctx.fillStyle = '#000'
      ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
    }
    const isFlat = region ? style.getPropertyValue('--vi-window-filter').trim() === 'none' : flat
    if (isFlat && !el.matches('.optic,vi-lens')) return
    const range = region ? lamp.reach : 32
    if (p.x <= b.left - range || p.x >= b.right + range || p.y <= b.top - range || p.y >= b.bottom + range) return
    if (el.matches('.picker')) return
    const lip = toggle || el.matches('.bar,.handle,header,input,select,progress,.toggle,[data-aura="lip"]')
    const strength = el.matches('nav b,.appicon') ? 1.14 : 1
    const lightMode = region
      ? style.colorScheme === 'light' || (style.colorScheme !== 'dark' && prefersLight)
      : day
    const peak = lip ? 0.08 : lightMode ? 0.6 : (60 * strength) / 255
    ctx.strokeStyle = lip ? glint : rim
    const depth = lip ? 1.6 : 3 * strength
    const count = Math.ceil(depth * dpr)
    const step = depth / count
    for (let i = 0; i < count; i++) {
      const inset = (i + 0.5) * step
      const d = inset / strength
      if (b.width <= 2 * inset || b.height <= 2 * inset) break
      const weight = lip
        ? 1 - inset / 1.6
        : d < 0.8
          ? 0.2 + d
          : d < 1.7
            ? 1 - (0.78 * (d - 0.8)) / 0.9
            : (0.22 * (3 - d)) / 1.3
      ctx.globalAlpha = Math.min(1, Math.max(0, weight * peak * power))
      ctx.lineWidth = step
      ctx.beginPath()
      ctx.roundRect(
        b.x + inset,
        b.y + inset,
        b.width - 2 * inset,
        b.height - 2 * inset,
        Math.max(0, radius - inset),
      )
      ctx.stroke()
    }
  }

  if (region) {
    ctx.save()
    region.paint(ctx, intersects, light)
    ctx.restore()
    return
  }

  const layers = [
    ...windows,
    body.querySelector('.lab'),
    body.querySelector('header'),
    body.querySelector('#status'),
    ...body.querySelectorAll(':scope > .optic'),
    body.querySelector('#lensDock'),
    body.querySelector('#inspector'),
    ...body.querySelectorAll(':scope > .picker'),
  ].filter((el): el is Element => el !== null)
  const targets = shadowTargets(new Set(nav ? [...layers, nav] : layers))

  function clipped(el: Element, clip: Element | null, toggle = false) {
    if (!clip) return light(el, false, toggle)
    const b = clip.getBoundingClientRect()
    if (!intersects(b)) return
    ctx.save()
    ctx.beginPath()
    ctx.rect(b.left, b.top, b.width, b.height)
    ctx.clip()
    light(el, false, toggle)
    ctx.restore()
  }

  function paintRegistered(container: Element) {
    for (const { el, clip, toggle } of targets.get(container) ?? []) clipped(el, clip, toggle)
  }

  ctx.save()
  paintRegistered(body)
  if (nav) {
    ctx.save()
    const b = nav.getBoundingClientRect()
    ctx.beginPath()
    ctx.rect(b.left, b.top, b.width, b.height)
    ctx.clip()
    for (const icon of nav.querySelectorAll('button b')) light(icon)
    paintRegistered(nav)
    ctx.restore()
  }
  for (const layer of layers) {
    const b = layer.getBoundingClientRect()
    if (layer.hasAttribute('hidden') || !intersects(b)) continue
    light(layer, true)
    if (layer.matches('.optic')) continue
    // Keep nested light and shadow controls inside the window's corner arcs.
    const radius = parseFloat(getComputedStyle(layer).borderTopLeftRadius) || 0
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(b.x, b.y, b.width, b.height, radius)
    ctx.clip()
    for (const child of layer.querySelectorAll(lightTargets)) {
      clipped(child, child.closest('main,.scrollArea,[data-aura-clip]'))
    }
    paintRegistered(layer)
    ctx.restore()
  }
  ctx.restore()
}
