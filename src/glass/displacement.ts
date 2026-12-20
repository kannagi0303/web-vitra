import { clamp } from './parameters.js'

const svgNS = 'http://www.w3.org/2000/svg'
let serial = 0

interface Displacement {
  update(key: string, width: number, height: number, scale: number,
    draw: (pixels: Uint8ClampedArray) => void): string
  resize(width: number, height: number): void
  destroy(): void
}

export function supportsDisplacement() {
  return typeof CSS !== 'undefined' &&
    CSS.supports('backdrop-filter', 'blur(1px) url(#vitra-displacement)')
}

/** The target and its filter must live in the same DOM tree. */
export function createDisplacement(target: HTMLElement): Displacement {
  const doc = target.ownerDocument
  const tree = target.getRootNode()
  const scope = tree instanceof ShadowRoot ? tree : doc
  const container = doc.createElementNS(svgNS, 'svg')
  const filter = doc.createElementNS(svgNS, 'filter')
  // A second copy of the package can have its own serial counter.
  do filter.id = 'vitra-displacement-' + ++serial
  while (scope.getElementById(filter.id))
  filter.setAttribute('filterUnits', 'userSpaceOnUse')
  filter.setAttribute('primitiveUnits', 'userSpaceOnUse')
  filter.setAttribute('color-interpolation-filters', 'sRGB')
  filter.setAttribute('x', '0')
  filter.setAttribute('y', '0')
  const source = doc.createElementNS(svgNS, 'feImage')
  source.setAttribute('x', '0')
  source.setAttribute('y', '0')
  source.setAttribute('preserveAspectRatio', 'none')
  source.setAttribute('result', 'map')
  const shift = doc.createElementNS(svgNS, 'feDisplacementMap')
  shift.setAttribute('in', 'SourceGraphic')
  shift.setAttribute('in2', 'map')
  shift.setAttribute('xChannelSelector', 'R')
  shift.setAttribute('yChannelSelector', 'G')
  filter.append(source, shift)
  container.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none;overflow:hidden'
  container.setAttribute('aria-hidden', 'true')
  container.setAttribute('data-vi-defs', '')
  container.append(filter)
  const holder = scope instanceof ShadowRoot ? scope : doc.body
  holder.append(container)

  const url = 'url(#' + filter.id + ')'
  let current = ''
  let ready = false

  function resize(width: number, height: number) {
    for (const node of [filter, source]) {
      node.setAttribute('width', String(width))
      node.setAttribute('height', String(height))
    }
  }

  function update(
    key: string,
    width: number,
    height: number,
    scale: number,
    draw: (pixels: Uint8ClampedArray) => void,
  ) {
    // Keep very large surfaces on the CSS-only path instead of allocating an
    // unbounded RGBA buffer and generating a huge inline texture.
    if (!width || !height || width * height > 4096 * 4096) return ''
    if (key === current) return ready ? url : ''
    current = key
    ready = false
    const canvas = doc.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    let href: string
    try {
      const map = ctx.createImageData(width, height)
      draw(map.data)
      ctx.putImageData(map, 0, 0)
      href = canvas.toDataURL()
    } catch (error) {
      if (error instanceof DOMException || error instanceof RangeError) return ''
      throw error
    } finally {
      // Release the temporary bitmap immediately, especially on mobile Safari.
      canvas.width = canvas.height = 0
    }
    if (href === 'data:,') return ''
    resize(width, height)
    source.setAttribute('href', href)
    shift.setAttribute('scale', String(scale))
    ready = true
    return url
  }

  return { update, resize, destroy: () => container.remove() }
}

// Vitra thin-pane profile in CSS pixels, including the title bar lip.
function profile(t: number) {
  return Math.sqrt(Math.sqrt(Math.max(0, 1 - (1 - t) ** 4)))
}

function rimBend(depth: number) {
  const t = clamp(depth / 5, 0, 1),
    h = profile(t)
  const slope = (profile(Math.min(1, t + 0.001)) - h) * 920
  const sin = slope / Math.hypot(1, slope) / 1.5
  return 4 * Math.tanh((h * 4.6 * (slope - sin / Math.sqrt(1 - sin * sin))) / 4)
}

export function attachRim(el: HTMLElement) {
  if (!supportsDisplacement()) return () => {}
  const displacement = createDisplacement(el)
  // A custom caption replaces the fallback header in the shadow slot.
  const bar = el.querySelector<HTMLElement>(':scope > .bar, :scope > [slot="titlebar"]') ??
    el.shadowRoot?.querySelector<HTMLElement>('[part~="titlebar"], .bar')
  const saved = el.style.getPropertyValue('--refraction')
  let rendered = ''
  let timer = 0
  function refresh() {
    const width = el.offsetWidth,
      height = el.offsetHeight
    if (!width || !height) return
    const title = bar ? bar.offsetHeight + 1 : 0
    // ResizeObserver can first run during an opening keyframe (90px radius).
    // Cache the resting contour, not the temporary animated one.
    const style = getComputedStyle(el)
    const frame = parseFloat(style.getPropertyValue('--vi-frame-r'))
    const radius = Math.min(
      Number.isFinite(frame) ? frame : parseFloat(style.borderTopLeftRadius) || 0,
      width / 2,
      height / 2,
    )
    const margin = Math.ceil(Math.max(5, radius))
    const key = [width, height, title, radius].join(':')
    if (rendered === key) return
    rendered = key
    const url = displacement.update(key, width, height, 8, (data) => {
      // Red and green encode signed x/y offsets. Skip the neutral interior.
      new Uint32Array(data.buffer).fill(0xff008080)
      for (let y = 0; y < height; y++) {
        const v = y + 0.5 - height / 2,
          lip = title - y - 0.5
        for (let x = 0; x < width; x++) {
          if (
            x === margin &&
            width > 2 * margin &&
            y >= margin &&
            y < height - margin &&
            Math.abs(y - title) > 6
          ) {
            x = width - margin
          }
          const u = x + 0.5 - width / 2
          const a = Math.abs(u) - width / 2 + radius,
            b = Math.abs(v) - height / 2 + radius
          const ax = Math.max(a, 0),
            ay = Math.max(b, 0),
            len = Math.hypot(ax, ay)
          const depth = radius - len - Math.min(0, Math.max(a, b))
          const horizontal = lip >= 0 && lip < 5 && depth > 5
          if (depth < 0 || (!horizontal && depth >= 5)) continue
          const nx = horizontal ? 0 : len ? (ax / len) * Math.sign(u) : a > b ? Math.sign(u) : 0
          const ny = horizontal ? 1 : len ? (ay / len) * Math.sign(v) : a > b ? 0 : Math.sign(v)
          const shift = (rimBend(horizontal ? lip : depth) * 255) / 8
          const i = 4 * (y * width + x)
          data[i] = 127.5 - nx * shift
          data[i + 1] = 127.5 - ny * shift
        }
      }
    })
    el.style.setProperty('--refraction', url || 'blur(0px)')
  }
  const observer = new ResizeObserver(() => {
    if (!rendered) return refresh()
    // Keep the old texture aligned while dragging. Encode the precise new
    // contour once the stream of resize notifications settles.
    displacement.resize(el.offsetWidth, el.offsetHeight)
    clearTimeout(timer)
    timer = window.setTimeout(refresh, 48)
  })
  observer.observe(el, { box: 'border-box' })
  if (bar) observer.observe(bar, { box: 'border-box' })
  refresh()
  return () => {
    clearTimeout(timer)
    observer.disconnect()
    displacement.destroy()
    el.style.setProperty('--refraction', saved)
  }
}

export function lensMap(
  filter: ReturnType<typeof createDisplacement>,
  width: number,
  height: number,
  radius: number,
  zoom: number,
  bevel: number,
  bend: number,
) {
  if (zoom === 1 && !bend) return ''
  // Position is intentionally absent. A drag only changes the backdrop sampling area.
  const key = [width, height, radius, zoom, bevel, bend].join(':')
  const scale = Math.max(1, Math.ceil(Math.max(width, height) * (1 - 1 / zoom) + 2 * bend))
  return filter.update(key, width, height, scale, (data) => {
    const margin = Math.ceil(Math.max(bevel, radius))
    if (zoom === 1) new Uint32Array(data.buffer).fill(0xff008080)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (zoom === 1 && x === margin && y >= margin && y < height - margin && width > 2 * margin)
          x = width - margin
        const u = x + 0.5 - width / 2,
          v = y + 0.5 - height / 2
        const a = Math.abs(u) - width / 2 + radius,
          b = Math.abs(v) - height / 2 + radius
        const ax = Math.max(a, 0),
          ay = Math.max(b, 0),
          len = Math.sqrt(ax * ax + ay * ay)
        const depth = radius - len - Math.min(Math.max(a, b), 0)
        const nx = len ? (ax / len) * Math.sign(u) : a > b ? Math.sign(u) : 0
        const ny = len ? (ay / len) * Math.sign(v) : a > b ? 0 : Math.sign(v)
        const t = clamp(1 - depth / bevel, 0, 1)
        const edge = bend * t * t * (2 - t)
        const i = 4 * (y * width + x)
        data[i] = 255 * (0.5 + (u * (1 / zoom - 1) - nx * edge) / scale)
        data[i + 1] = 255 * (0.5 + (v * (1 / zoom - 1) - ny * edge) / scale)
        data[i + 3] = 255
      }
    }
  })
}
