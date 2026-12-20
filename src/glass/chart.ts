import { slider } from '../core/slider.js'
import { clamp, defaults, directions, lensParams, updateKnob } from './parameters.js'

import { colors } from '../core/palette.js'

interface ChartOptions {
  localize: (el: HTMLElement) => void
  translateLabel: (s: string) => string
}

function chartPixels(ctx: CanvasRenderingContext2D, label: ChartOptions['translateLabel']) {
  const { width, height } = ctx.canvas
  const sky = ctx.createLinearGradient(0, 0, width, height)
  sky.addColorStop(0, '#112441')
  sky.addColorStop(0.56, '#244067')
  sky.addColorStop(1, '#441b57')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  colors.forEach((color, i) => {
    ctx.beginPath()
    ctx.moveTo(0, 390 + i * 24)
    ctx.bezierCurveTo(300, 390 + i * 12, 640, 5 + i * 29, width, 36 + i * 36)
    ctx.lineWidth = 19
    ctx.strokeStyle = color
    ctx.stroke()
  })
  ctx.strokeStyle = '#d3faff65'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  for (let x = 0; x <= width; x += 40) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
  }
  for (let y = 0; y <= height; y += 40) {
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
  }
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 116px Segoe UI, sans-serif'
  ctx.fillText('Vitra', 84, 228)
  ctx.font = '600 22px Segoe UI, sans-serif'
  ctx.fillText(label('OPTICAL STUDY') + '     /     01', 55, 60)
  ctx.fillText(label('GLASS      +      LIGHT'), 660, 432)
  return ctx.getImageData(0, 0, width, height).data
}

/** A self-contained, CPU-sampled reference chart works without SVG backdrop filters. */
export function mountLens(root: HTMLElement, { localize, translateLabel }: ChartOptions) {
  const canvas = root.querySelector<HTMLCanvasElement>('#lens')!
  const controls = root.querySelector<HTMLElement>('.lens-controls')!
  const { width: W, height: H } = canvas
  const ctx = canvas.getContext('2d')!
  const chart = (canvas.cloneNode(false) as HTMLCanvasElement).getContext('2d')!
  const filter = (canvas.cloneNode(false) as HTMLCanvasElement).getContext('2d')!
  const params = defaults(lensParams)
  const controller = new AbortController()
  const { signal } = controller
  let sharp = chartPixels(chart, translateLabel)
  let pixels = sharp,
    lastBlur = 0
  let hw: number, hh: number, frame: ImageData
  let x = 458,
    y = 235,
    request = 0

  function renderControls() {
    controls.innerHTML = lensParams.map((spec) => slider(spec, params[spec[0]])).join('')
    localize(controls)
  }

  function resizeLens() {
    hw = Math.round(params.width / 2)
    hh = Math.round(params.height / 2)
    if (frame?.width !== hw * 2 || frame?.height !== hh * 2) {
      frame = ctx.createImageData(hw * 2, hh * 2)
    }
  }

  function paint() {
    request = 0
    const power = params.bend / 100,
      z = params.zoom / 100,
      r = Math.min(params.radius, hw, hh)
    const theta = (params.angle * Math.PI) / 180,
      lx = Math.cos(theta),
      ly = Math.sin(theta)
    const accent = getComputedStyle(canvas).getPropertyValue('--a').trim()
    const rgb = /^#[\da-f]{6}$/i.test(accent) ? parseInt(accent.slice(1), 16) : 0x508cff
    const accentRGB = [rgb >> 16, (rgb >> 8) & 255, rgb & 255]
    const tint = params.tint / 100
    if (lastBlur !== params.blur) {
      lastBlur = params.blur
      filter.clearRect(0, 0, W, H)
      filter.filter = 'blur(' + lastBlur + 'px)'
      filter.drawImage(chart.canvas, 0, 0)
      pixels = lastBlur ? filter.getImageData(0, 0, W, H).data : sharp
    }
    ctx.drawImage(chart.canvas, 0, 0)
    const left = x - hw,
      top = y - hh
    // Sample in chart coordinates, independent of the CSS size and device scale.
    for (let v = -hh; v < hh; v++) {
      for (let u = -hw; u < hw; u++) {
        const qx = Math.abs(u) - hw + r,
          qy = Math.abs(v) - hh + r
        const ax = Math.max(qx, 0),
          ay = Math.max(qy, 0),
          len = Math.sqrt(ax * ax + ay * ay)
        const depth = r - len - Math.min(Math.max(qx, qy), 0)
        const rim = Math.max(0, 1 - depth / Math.min(params.bezel, hw, hh))
        const offset = depth > 0 ? power * params.thickness * rim * rim : 0
        const nx = len ? (ax / len) * Math.sign(u) : qx > qy ? Math.sign(u) : 0
        const ny = len ? (ay / len) * Math.sign(v) : qx > qy ? 0 : Math.sign(v)
        const sx = depth > 0 ? x + u / z - offset * nx : x + u
        const sy = depth > 0 ? y + v / z - offset * ny : y + v
        const ix = Math.floor(sx),
          iy = Math.floor(sy),
          fx = sx - ix,
          fy = sy - iy
        const src = 4 * (iy * W + ix),
          dst = 4 * ((v + hh) * frame.width + u + hw)
        const shine = (params.shine / 100) * rim * rim * (26 + 26 * (nx * lx + ny * ly))
        for (let c = 0; c < 3; c++) {
          const a = src + c,
            b = a + 4 * W
          if (depth <= 0) {
            frame.data[dst + c] = sharp[a]
            continue
          }
          const sample =
            (1 - fy) * (pixels[a] * (1 - fx) + pixels[a + 4] * fx) +
            fy * (pixels[b] * (1 - fx) + pixels[b + 4] * fx)
          frame.data[dst + c] = shine + sample * (1 - tint) + accentRGB[c] * tint
        }
        frame.data[dst + 3] = 255
      }
    }
    ctx.putImageData(frame, left, top)
    if (!params.border) return
    const light = ctx.createLinearGradient(x + lx * hw, y + ly * hh, x - lx * hw, y - ly * hh)
    light.addColorStop(0, 'white')
    light.addColorStop(0.42, '#ffffff48')
    light.addColorStop(1, '#bffaffed')
    ctx.beginPath()
    ctx.roundRect(left, top, hw * 2, hh * 2, r)
    ctx.lineWidth = params.border
    ctx.strokeStyle = light
    ctx.shadowColor = '#90ecff'
    ctx.shadowBlur = 14
    ctx.stroke()
    ctx.shadowBlur = 0
  }

  function move(a: number, b: number) {
    x = clamp(Math.round(a), hw + 4, W - hw - 4)
    y = clamp(Math.round(b), hh + 4, H - hh - 4)
    if (!request) request = requestAnimationFrame(paint)
  }

  function point(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    move(((e.clientX - rect.left) * W) / rect.width, ((e.clientY - rect.top) * H) / rect.height)
  }

  function repaint(language = false) {
    if (signal.aborted) return
    if (language) {
      sharp = chartPixels(chart, translateLabel)
      lastBlur = -1
    }
    resizeLens()
    move(x, y)
  }

  canvas.addEventListener(
    'pointerdown',
    (e) => {
      canvas.setPointerCapture(e.pointerId)
      point(e)
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) point(e)
    },
    { signal },
  )
  canvas.addEventListener(
    'keydown',
    (e) => {
      const delta = directions[e.key]
      if (!delta) return
      e.preventDefault()
      move(x + delta[0] * 12, y + delta[1] * 12)
    },
    { signal },
  )
  controls.addEventListener(
    'input',
    (e) => {
      e.stopPropagation()
      if (updateKnob(e.target, lensParams, params)) repaint()
    },
    { signal },
  )
  root.querySelector('#resetLens')!.addEventListener(
    'click',
    (e) => {
      e.stopPropagation()
      Object.assign(params, defaults(lensParams))
      renderControls()
      resizeLens()
      move(458, 235)
    },
    { signal },
  )
  renderControls()
  resizeLens()
  paint()
  return {
    repaint,
    destroy() {
      controller.abort()
      cancelAnimationFrame(request)
    },
  }
}
