import { css, type PropertyValues } from 'lit'
import { defineElement } from '../core/define.js'
import { clamp, directions } from './parameters.js'
import { VitraGlass } from './surface.js'

interface Grab {
  pointer: number
  x: number
  y: number
  left: number
  top: number
  scaleX: number
  scaleY: number
}

/** A movable glass surface. Position it inside a positioned parent or use position:fixed. */
export class VitraLens extends VitraGlass {
  static override properties = { locked: { type: Boolean, reflect: true } }
  declare locked: boolean

  static override styles = [
    VitraGlass.styles,
    css`
      :host {
        position: absolute;
        z-index: 1;
        top: 0;
        left: 0;
        width: min(284px, 100%);
        height: min(178px, 100%);
        cursor: grab;
        touch-action: none;
        user-select: none;
        outline-offset: 4px;
        border: none;
        --vi-window-bg: initial;
        --vi-window-filter: initial;
        --vi-window-shadow: initial;
        --vi-button-sheen: initial;
        box-shadow: 0 9px 25px #06132533, inset 0 0 0 var(--stroke) #ffffff55;
      }
      :host(:not([material])) {
        --vi-frost: 0px;
        --vi-sat: 120%;
        --vi-pane: #eef9ff;
        --vi-density: 5%;
        --_vi-fill: color-mix(in srgb, var(--vi-accent, #3477eb) var(--_vi-tint),
          rgb(238 249 255 / var(--_vi-density)));
      }
      :host(:focus) { z-index: 2 }
      :host(:focus-visible) { outline: 2px solid var(--vi-accent, #3477eb) }
      :host(:active) { cursor: grabbing }
      :host([locked]) { pointer-events: none }
    `,
  ]

  private grab?: Grab
  private lifetime?: AbortController
  private bounds?: ResizeObserver

  constructor() {
    super()
    this.locked = false
    this.refraction = 0.72
    this.thickness = 13
    this.zoom = 1.18
    this.radius = 44
    this.bezel = 34
    this.shine = 100 / 130
    this.stroke = 2
    this.shadow = 13
    this.ambient = 0.95
  }

  override connectedCallback() {
    super.connectedCallback()
    const { signal } = this.lifetime = new AbortController()
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', 'Lens')
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group')
    this.addEventListener('pointerdown', this.start, { signal })
    this.addEventListener('pointermove', this.drag, { signal })
    this.addEventListener('lostpointercapture', this.stop, { signal })
    this.addEventListener('keydown', this.keyboard, { signal })
    this.ownerDocument.defaultView?.addEventListener('resize', this.constrain, { signal })
    this.bounds = new ResizeObserver(this.constrain)
    this.bounds.observe(this)
    if (this.offsetParent) this.bounds.observe(this.offsetParent)
  }

  override disconnectedCallback() {
    this.stop()
    this.bounds?.disconnect()
    this.lifetime?.abort()
    super.disconnectedCallback()
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('locked')) {
      if (this.locked) this.stop()
      this.tabIndex = this.locked ? -1 : 0
    }
  }

  /** Coordinates are CSS pixels relative to the offset parent's padding box. */
  moveTo(x: number, y: number) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    const doc = this.ownerDocument.documentElement
    const parent = this.offsetParent
    const area = !parent || parent === this.ownerDocument.body ? doc : parent
    const left = clamp(x, 0, Math.max(0, area.clientWidth - this.offsetWidth))
    const top = clamp(y, 0, Math.max(0, area.clientHeight - this.offsetHeight))
    if (left === this.offsetLeft && top === this.offsetTop) return
    Object.assign(this.style, { left: left + 'px', top: top + 'px', right: 'auto', bottom: 'auto' })
    this.dispatchEvent(new CustomEvent('vi-move', {
      bubbles: true, composed: true, detail: { x: left, y: top },
    }))
  }

  private constrain = () => {
    if (this.offsetWidth && this.offsetHeight) this.moveTo(this.offsetLeft, this.offsetTop)
  }

  private start = (event: PointerEvent) => {
    if (this.locked || this.grab || event.button !== 0 || event.defaultPrevented) return
    if (event.target instanceof Element && event.target.closest('button, input, select, textarea, a')) return
    const box = this.getBoundingClientRect()
    if (!box.width || !box.height) return
    this.focus({ preventScroll: true })
    this.grab = {
      pointer: event.pointerId, x: event.clientX, y: event.clientY,
      left: this.offsetLeft, top: this.offsetTop,
      scaleX: this.offsetWidth / box.width, scaleY: this.offsetHeight / box.height,
    }
    this.setPointerCapture(event.pointerId)
  }

  private drag = (event: PointerEvent) => {
    const g = this.grab
    if (!g || g.pointer !== event.pointerId || this.locked) return
    this.moveTo(g.left + (event.clientX - g.x) * g.scaleX, g.top + (event.clientY - g.y) * g.scaleY)
  }

  private stop = () => {
    if (this.grab && this.hasPointerCapture(this.grab.pointer)) this.releasePointerCapture(this.grab.pointer)
    this.grab = undefined
  }

  private keyboard = (event: KeyboardEvent) => {
    const delta = Object.hasOwn(directions, event.key) && directions[event.key]
    if (!delta || this.locked || event.target !== this || event.defaultPrevented) return
    event.preventDefault()
    const step = event.shiftKey ? 20 : 4
    this.moveTo(this.offsetLeft + delta[0] * step, this.offsetTop + delta[1] * step)
  }
}

defineElement('vi-lens', VitraLens)
declare global {
  interface HTMLElementTagNameMap { 'vi-lens': VitraLens }
}
