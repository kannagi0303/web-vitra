import { watchAura } from './controller.js'
import { paintRims } from './paint.js'
import { AuraRegion } from './region.js'
import { LitElement, css, html, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'

export { AuraController } from './controller.js'

type Knob = 'reach' | 'power' | 'falloff' | 'smoothing' | 'response'
type LightSpec = [key: Knob, label: string, min: number, max: number, initial: number, unit: string]

export const lightSpecs: LightSpec[] = [
  ['reach', 'Radius', 28, 245, 110, 'px'],
  ['power', 'Intensity', 0, 180, 100, '%'],
  ['falloff', 'Falloff', 10, 100, 50, '%'],
  ['smoothing', 'Smoothing', 0, 100, 0, '%'],
  ['response', 'Response', 0, 450, 0, 'ms'],
]

export type Lamp = Record<Knob, number> & { enabled: boolean; hue: string }

export interface AuraOptions {
  /** Omit for the legacy desktop adapter. */
  root?: HTMLElement
  canvas?: HTMLCanvasElement
  /** Visible windows in back-to-front order. */
  windows?: () => HTMLElement[]
  animating?: () => boolean
}

/** One pointer-sized overlay and animation clock shared by the live desktop. */
export class Aura {
  readonly lamp: Lamp = {
    enabled: true,
    hue: '#ffffff',
    reach: 110,
    power: 100,
    falloff: 50,
    smoothing: 0,
    response: 0,
  }
  private readonly options: AuraOptions
  private readonly canvas: HTMLCanvasElement
  private readonly ownsCanvas: boolean
  private readonly ctx: CanvasRenderingContext2D
  private readonly region?: AuraRegion
  private readonly viewport?: HTMLElement
  private readonly events = new AbortController()
  private readonly reduce = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly unsubscribe?: () => void
  private readonly pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false, opacity: 0 }
  private last = 0
  private frame = 0

  constructor(options: AuraOptions) {
    this.options = options
    const { root } = options
    const canvas = options.canvas ?? (root ? null : document.body.querySelector<HTMLCanvasElement>('canvas#rimLight'))
    this.ownsCanvas = !canvas
    this.canvas = canvas ?? document.createElement('canvas')
    const context = this.canvas.getContext('2d')
    if (!context) throw new Error('Vitra Aura requires a 2D canvas')
    this.ctx = context
    if (this.ownsCanvas) {
      if (!root) this.canvas.id = 'rimLight'
      this.canvas.setAttribute('data-vi-aura', '')
      this.canvas.setAttribute('aria-hidden', 'true')
      this.canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:45;transition:none'
      document.body.append(this.canvas)
    }

    if (root) {
      this.region = new AuraRegion(root, this.request)
      const wrapper = this.canvas.parentElement
      if (wrapper?.hasAttribute('data-vi-aura')) this.viewport = wrapper
    } else {
      this.unsubscribe = watchAura(this.request)
    }
    const { signal } = this.events
    const fade = () => {
      this.pointer.inside = false
      this.request()
    }
    const host = root ?? document.documentElement
    const move = (event: PointerEvent) => {
      const owner = event.composedPath().find((el) => el instanceof Element && el.localName === 'vi-aura')
      if (owner && owner !== host) return fade()
      const p = this.pointer
      if (!p.inside) {
        p.x = event.clientX
        p.y = event.clientY
      }
      p.inside = true
      p.tx = event.clientX
      p.ty = event.clientY
      this.request()
    }
    host.addEventListener('pointermove', move, { passive: true, capture: true, signal })
    host.addEventListener('pointerdown', move, { passive: true, capture: true, signal })
    host.addEventListener('pointerleave', fade, { signal })
    window.addEventListener('blur', fade, { signal })
    window.visualViewport?.addEventListener('resize', this.request, { signal })
    window.visualViewport?.addEventListener('scroll', this.request, { signal })
    window.addEventListener('pointercancel', fade, { signal })
    window.addEventListener('pointerup', (e) => (e.pointerType === 'touch' ? fade() : this.request()), {
      signal,
    })
    for (const type of [
      'scroll',
      'resize',
      'click',
      'keydown',
      'transitionend',
      'animationend',
      'input',
      'pointerdown',
    ]) {
      window.addEventListener(type, this.request, { capture: true, signal })
    }
  }

  reset() {
    for (const [key, , , , initial] of lightSpecs) this.lamp[key] = initial
    this.lamp.enabled = true
    this.lamp.hue = '#ffffff'
    this.request()
  }

  request = () => {
    if (!this.pointer.opacity && (!this.pointer.inside || !this.lamp.enabled)) return
    if (!this.frame && !this.events.signal.aborted) this.frame = requestAnimationFrame(this.paint)
  }

  destroy() {
    this.events.abort()
    this.unsubscribe?.()
    this.region?.destroy()
    cancelAnimationFrame(this.frame)
    this.ctx.resetTransform()
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    if (this.ownsCanvas) this.canvas.remove()
  }

  private paint = (now: number) => {
    const { pointer: p, lamp, ctx, canvas } = this
    this.frame = 0
    const dt = Math.min(48, now - this.last || 16)
    this.last = now
    const target = lamp.enabled && p.inside ? 1 : 0
    const reduced = this.reduce.matches || (this.options.root &&
      getComputedStyle(this.options.root).getPropertyValue('--vi-duration').trim() === '0ms')
    const mix = reduced || !lamp.smoothing ? 1 : 1 - Math.exp(-dt / lamp.smoothing)
    p.x += (p.tx - p.x) * mix
    p.y += (p.ty - p.y) * mix
    p.opacity +=
      (target - p.opacity) *
      (reduced || !lamp.response ? 1 : 1 - Math.exp((-dt * 3) / lamp.response))

    const side = 2 * lamp.reach + 6
    const dpr = Math.min(2, devicePixelRatio)
    const pixels = Math.ceil(side * dpr)
    if (canvas.width !== pixels || canvas.height !== pixels) {
      canvas.width = canvas.height = pixels
      canvas.style.width = canvas.style.height = side + 'px'
    }
    ctx.resetTransform()
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (!target && p.opacity < 0.004) {
      p.opacity = 0
      return
    }

    const x = Math.round(p.x - side / 2)
    const y = Math.round(p.y - side / 2)
    // The tile is defined in viewport coordinates. Undo the containing block's
    // scale and offset only once, so nested slots and scrollers stay aligned.
    if (this.viewport) {
      const box = this.viewport.getBoundingClientRect()
      if (!box.width || !box.height) return
      const sx = this.viewport.offsetWidth / box.width
      const sy = this.viewport.offsetHeight / box.height
      canvas.style.transform = `translate(${(x - box.x) * sx}px,${(y - box.y) * sy}px) scale(${sx},${sy})`
    } else {
      canvas.style.transform = 'translate(' + x + 'px,' + y + 'px)'
    }
    ctx.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr)
    const nav = this.region ? null : document.body.querySelector('nav')
    paintRims(ctx, lamp, p, { x, y, side, dpr }, nav, this.options.windows?.() ?? [], this.region)

    if (
      Math.abs(p.opacity - target) > 0.004 ||
      Math.hypot(p.x - p.tx, p.y - p.ty) > 0.15 ||
      this.options.animating?.() ||
      nav?.getAnimations({ subtree: true }).length
    )
      this.request()
  }
}

function limit(value: number, min: number, max: number, fallback: number) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
}

/** A local pointer light, clipped to the wrapper and independent of the desktop. */
export class VitraAura extends LitElement {
  static override properties = {
    disabled: { type: Boolean, reflect: true },
    color: { reflect: true, useDefault: true },
    intensity: { type: Number, reflect: true, useDefault: true },
    reach: { type: Number, reflect: true, useDefault: true },
    falloff: { type: Number, reflect: true, useDefault: true },
    smoothing: { type: Number, reflect: true, useDefault: true },
    response: { type: Number, reflect: true, useDefault: true },
  }
  declare disabled: boolean
  declare color: string
  declare intensity: number
  declare reach: number
  declare falloff: number
  declare smoothing: number
  declare response: number

  static override styles = css`
    :host { display: block; position: relative }
    :host([hidden]) { display: none }
    [data-vi-aura] {
      position: absolute;
      inset: 0;
      overflow: hidden;
      overflow: clip;
      border-radius: inherit;
      pointer-events: none;
      z-index: 2147483646;
    }
    canvas { position: absolute; top: 0; left: 0; transform-origin: 0 0 }
  `

  private engine?: Aura

  constructor() {
    super()
    this.disabled = false
    this.color = '#ffffff'
    this.intensity = 1
    this.reach = 110
    this.falloff = 0.5
    this.smoothing = 0
    this.response = 0
  }

  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }

  override disconnectedCallback() {
    this.engine?.destroy()
    this.engine = undefined
    super.disconnectedCallback()
  }

  protected override updated() {
    if (!this.isConnected) return
    const canvas = this.renderRoot.querySelector('canvas')!
    this.engine ??= new Aura({ root: this, canvas })
    const lamp = this.engine.lamp
    const color = this.color?.trim() ?? ''
    lamp.hue = /^#[\da-f]{6}$/i.test(color) ? color :
      /^#[\da-f]{3}$/i.test(color) ? color.replace(/[\da-f]/gi, '$&$&') : '#ffffff'
    lamp.enabled = !this.disabled
    lamp.power = limit(this.intensity, 0, 1.8, 1) * 100
    lamp.reach = limit(this.reach, 1, 300, 110)
    lamp.falloff = limit(this.falloff, 0.1, 1, 0.5) * 100
    lamp.smoothing = limit(this.smoothing, 0, 100, 0)
    lamp.response = limit(this.response, 0, 450, 0)
    this.engine.request()
  }

  override render(): TemplateResult {
    return html`<slot></slot><div data-vi-aura aria-hidden="true"><canvas></canvas></div>`
  }
}

defineElement('vi-aura', VitraAura)
declare global {
  interface HTMLElementTagNameMap { 'vi-aura': VitraAura }
}
