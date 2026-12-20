import { colors } from '../core/palette.js'
import { effects, noise, radialPath, sweepPath } from './wave.js'
import { lifecycle, type MotionHandle } from './lifecycle.js'

export type Playback = 'full-screen' | 'simultaneous' | 'cascade' | 'ripple'
export type Direction = 'left' | 'right' | 'up' | 'down'
export type Region = { x: number; y: number; w: number; h: number; r: number; parent?: number }

interface Reveal {
  root: Element
  kind: number
  playback: Playback
  direction: Direction
  organic: boolean
  speed: number
  layerInterval: number
  origin: { x: number; y: number }
  regions: Region[]
  signal?: AbortSignal
  capture: (edge: SVGSVGElement) => { old: HTMLElement; remove(): void }
  apply: () => void
}

// Unrelated bundles and simultaneous surfaces must never share a mask ID.
const namespace = 'vi-' + Math.random().toString(36).slice(2) + '-'
let serial = 0

function svg<K extends keyof SVGElementTagNameMap>(
  parent: Element,
  name: K,
  attrs: Record<string, string | number> = {},
) {
  const el = parent.ownerDocument.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value))
  parent.append(el)
  return el
}

function buildOverlay(options: Reveal, edge: SVGSVGElement, id: string) {
  const { kind, playback, organic, regions, layerInterval } = options
  const { w: width, h: height } = regions[0]
  const { x: ox, y: oy } = options.origin
  const effect = effects[kind]!
  const speed = 1 / options.speed
  const full = playback === 'full-screen'
  const cascade = playback === 'cascade'
  const vary = Number(organic)
  const seed = Math.random() * 5000 * vary
  const drift = Math.sin(seed * 2.31)
  const radial = kind === 3 || kind === 5
  const direction = radial ? 'left' : options.direction
  const vertical = direction === 'up' || direction === 'down'
  const duration = effect.duration * (full ? 1 : 0.62) * speed * (1 + 0.09 * drift)
  const spread = (cascade ? (regions.length - 1) * layerInterval : playback === 'ripple' ? 600 : 0) * speed

  const defs = svg(edge, 'defs')
  const mask = svg(defs, 'mask', {
    id,
    maskUnits: 'userSpaceOnUse',
    x: 0,
    y: 0,
    width,
    height,
    'mask-type': 'luminance',
  })
  const gradient = svg(defs, 'linearGradient', {
    id: id + '-spectrum',
    gradientUnits: 'userSpaceOnUse',
    x1: 0,
    x2: 0,
    y1: 0,
    y2: 180,
    spreadMethod: 'reflect',
  })
  colors.forEach((color, i) => svg(gradient, 'stop', { offset: i / 4, 'stop-color': color }))

  // Paint parents first. Each child overwrites its own area of the luminance mask.
  const stroke = kind === 7 ? `url(#${gradient.id})` : effect.color
  const waves = regions.map(({ x, y, w: rw, h: rh, r, parent }, i) => {
    const w = vertical ? rh : rw
    const h = vertical ? rw : rh
    const distance = Math.min(1, Math.hypot(x + rw / 2 - ox, y + rh / 2 - oy) / Math.hypot(width, height))
    const f = playback === 'ripple' ? (i ? distance : 0) : i / Math.max(1, regions.length - 1)
    const phase = seed + vary * 1.6 * noise(seed + i * 3)
    const clip = svg(defs, 'clipPath', { id: id + '-region-' + i })
    svg(clip, 'rect', { width: w, height: h, rx: r })
    const attrs = {
      transform:
        direction === 'up' ? `matrix(0 1 1 0 ${x} ${y})` :
        direction === 'down' ? `matrix(0 -1 1 0 ${x} ${y + rh})` :
        direction === 'right' ? `translate(${x + rw} ${y}) scale(-1 1)` : `translate(${x} ${y})`,
      'clip-path': `url(#${clip.id})`,
    }
    // Clip the square title bar and its controls to the rounded window.
    if (parent === undefined && r > 0 && !cascade) {
      const bounds = svg(defs, 'clipPath', { id: id + '-panel-' + i })
      svg(bounds, 'rect', { x, y, width: rw, height: rh, rx: r })
    }
    const inPanel = (root: SVGElement) => parent !== undefined && regions[parent].r > 0
      ? svg(root, 'g', { 'clip-path': `url(#${id}-panel-${parent})` })
      : root
    const group = svg(inPanel(mask), 'g', attrs)
    const wave = {
      w,
      h,
      phase,
      control: parent !== undefined,
      delay: spread * (f + 0.065 * drift * Math.sin(f * Math.PI * 2)),
      duration: duration * (1 + vary * 0.09 * Math.cos(seed + i)),
      energy: vary * (0.75 + 0.5 * noise(seed + i)),
      centerX: full ? ox : w * (0.5 + 0.22 * vary * Math.cos(phase)),
      centerY: full ? oy : h * (0.5 + 0.22 * vary * Math.sin(phase)),
      base: svg(group, 'rect', { width: w, height: h, fill: 'white' }),
      cut: svg(group, 'path', { fill: 'black' }),
      done: false,
    }
    if (kind === 8) return { ...wave, highlight: null }

    // The outgoing mask is painted back to front. Apply the same occlusion
    // to the highlight, even in Ripple / Simultaneous and after reordering.
    let host: SVGElement = edge
    const covers = regions.slice(i + 1).filter(b =>
      (b.parent === undefined || b.parent === i || b.parent === parent) &&
      b.x < x + rw && b.x + b.w > x && b.y < y + rh && b.y + b.h > y,
    )
    if (covers.length) {
      const coverId = id + '-edge-' + i
      const holes = svg(defs, 'mask', { id: coverId, maskUnits: 'userSpaceOnUse', x, y, width: rw, height: rh })
      svg(holes, 'rect', { x, y, width: rw, height: rh, fill: 'white' })
      for (const panel of covers) {
        svg(holes, 'rect', {
          x: panel.x,
          y: panel.y,
          width: panel.w,
          height: panel.h,
          rx: panel.r,
          fill: 'black',
        })
      }
      host = svg(edge, 'g', { mask: `url(#${coverId})` })
    }
    const front = svg(inPanel(host), 'g', attrs)
    const size = Math.min(1, h / 150, w / 200)
    const glow = svg(front, 'path', {
      fill: 'none',
      stroke,
      'stroke-width': Math.max(3, effect.width * size),
      opacity: 0.32,
    })
    const line = svg(front, 'path', {
      fill: 'none',
      stroke: kind === 7 ? stroke : '#ffffffca',
      'stroke-width': kind === 7 ? 3 : 1.2,
    })
    return { ...wave, highlight: { front, glow, line } }
  })
  const end = Math.max(...waves.map((wave) => wave.delay + wave.duration))

  // No layout reads during playback, even at 1/4 speed.
  function update(elapsed: number) {
    if (elapsed >= end) return false
    if (organic && kind === 7)
      gradient.setAttribute('gradientTransform', `translate(0 ${(elapsed / speed) * 0.19})`)
    for (const wave of waves) {
      if (wave.done || elapsed < wave.delay) continue
      const t = Math.min(1, (elapsed - wave.delay) / wave.duration)
      const eased = t + 0.055 * wave.energy * Math.sin(wave.phase) * Math.sin(2 * Math.PI * t)
      const progress = eased * eased * (3 - 2 * eased)
      if (t === 1 || !wave.highlight) {
        const v = Math.round(255 * (1 - progress))
        wave.base.setAttribute('fill', `rgb(${v},${v},${v})`)
        if (t === 1) {
          wave.done = true
          wave.cut.remove()
          wave.highlight?.front.remove()
        }
        continue
      }
      const phase = wave.phase + t * (5 + 1.3 * wave.energy * Math.cos(wave.phase))
      const path = radial
        ? radialPath(kind, wave, progress, phase)
        : sweepPath(kind, wave, progress, phase, seed, drift, wave.control)
      wave.cut.setAttribute('d', radial ? path : path + 'H' + wave.w + 'V0Z')
      const { front, line, glow } = wave.highlight
      if (organic) {
        glow.setAttribute('opacity', String(0.34 + 0.16 * Math.sin(phase * 1.7)))
        line.setAttribute('opacity', String(0.84 + 0.16 * Math.cos(phase * 1.4)))
      }
      glow.setAttribute('d', path)
      line.setAttribute('d', path)
      front.setAttribute('opacity', String(Math.min(1, t * 12, (1 - t) * 12)))
    }
    return true
  }
  return { end, update }
}


// The overlay owns the only frame loop. Geometry, clipping and occlusion
// are computed once, before the mutation is applied.
export function playReveal(options: Reveal): MotionHandle {
  const { root } = options
  const edge = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  edge.dataset.viFront = ''
  edge.setAttribute('aria-hidden', 'true')
  const id = namespace + ++serial
  const { end, update } = buildOverlay(options, edge, id)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const scene = options.capture(edge)
  // The mask uses black and white as coverage values. Browser auto-darkening
  // can otherwise turn a black cutout white, leaving just the moving outline.
  // Set this after capture, which installs the scoped SVG's positioning styles.
  edge.style.colorScheme = 'only light'
  let frame = 0
  let elapsed = 0
  let rate = 1
  let active = true
  const handle = lifecycle(() => {
    active = false
    cancelAnimationFrame(frame)
    window.removeEventListener('pagehide', handle.cancel)
    window.removeEventListener('resize', handle.cancel)
    scene.remove()
    edge.remove()
  }, () => {
    rate = Math.max(rate, (end - elapsed) / 120)
  }, options.signal)
  window.addEventListener('pagehide', handle.cancel)
  window.addEventListener('resize', handle.cancel)
  try {
    scene.old.style.mask = `url(#${id})`
    options.apply()
    let last = performance.now()
    const draw = (now: number) => {
      if (!active) return
      elapsed += Math.max(0, now - last) * rate
      last = Math.max(last, now)
      try {
        if (root.isConnected && edge.isConnected && !reduce.matches && update(elapsed))
          frame = requestAnimationFrame(draw)
        else handle.cancel()
      } catch (error) {
        handle.cancel()
        throw error
      }
    }
    draw(last)
    return handle
  } catch (error) {
    handle.cancel()
    throw error
  }
}
