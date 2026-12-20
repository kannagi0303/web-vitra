import { LitElement, css, html, type TemplateResult } from 'lit'
import { AuraController } from '../aura/controller.js'
import { defineElement } from '../core/define.js'
import { glassStyles, type GlassMaterial } from '../glass/materials.js'
import { animateOpening } from '../motion/opening.js'
import { adjust, edges, measure, place, workArea, type WindowBounds } from '../windows/geometry.js'
import { chromeStyles } from '../windows/chrome.js'
import { attachRim } from '../glass/displacement.js'

export type { WindowBounds } from '../windows/geometry.js'
export type WindowCommand = 'minimize' | 'maximize' | 'restore' | 'close'
type Opening = ReturnType<typeof animateOpening>
const groups = new WeakMap<ParentNode, VitraWindow[]>()

// The backdrop belongs to the host, so that the SVG map and the sampled
// desktop share a document even when the controls use their own shadow roots.
export class VitraWindow extends LitElement {
  // Standalone defaults. The desktop supplies placement and material presets.
  static styles = [css`
    :host {
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      overflow: hidden;
      border-radius: var(--vi-frame-r, calc(13px * var(--vi-scale, 1)));
      border: 1px solid var(--vi-line, #ffffff29);
      font-family: var(--vi-font, 'Segoe UI', sans-serif);
      font-size: var(--vi-ui-text, calc(13px * var(--vi-scale, 1)));
      color: var(--vi-ink, light-dark(#13263e, #f5f7ff));
      background: var(
        --vi-window-bg,
        color-mix(in srgb, var(--vi-pane, light-dark(#deebff, #070f20)) var(--vi-density, 65%), transparent)
      );
      backdrop-filter: var(
        --vi-window-filter,
        blur(var(--vi-frost, 3px)) saturate(var(--vi-sat, 125%)) var(--refraction, blur(0px))
      );
      box-shadow: var(--vi-window-shadow, 0 18px 54px #04112744, 0 3px 10px #04112722);
      transition-property: color, background-color, border-color, box-shadow;
      transition-duration: var(--vi-duration, 360ms);
      transition-timing-function: var(--vi-easing, ease);
    }
    :host([hidden]) {
      display: none;
    }
    @media (prefers-reduced-motion: reduce) {
      :host {
        transition: none;
      }
    }
  `, glassStyles, chromeStyles]

  static properties = {
    caption: { attribute: 'title', reflect: true },
    resizable: { type: Boolean, reflect: true },
    minimizable: { type: Boolean, reflect: true },
    maximizable: { type: Boolean, reflect: true },
    material: { reflect: true },
    effect: { reflect: true },
    maximized: { state: true },
  }

  declare caption: string
  declare material?: GlassMaterial
  declare resizable: boolean
  declare minimizable: boolean
  declare maximizable: boolean
  declare effect: 'light-trail' | 'spring-flip' | 'fade' | 'scale' | 'translate'
  declare maximized: boolean
  source?: HTMLElement
  speed = 1
  bounds = () => workArea(this)
  shortcuts: Record<string, WindowCommand> = { Escape: 'minimize' }
  minimum = { width: 240, height: 110 }
  private release?: () => void
  private listeners?: AbortController
  private observer?: ResizeObserver
  private observed?: Element
  private group?: VitraWindow[]
  private animation?: Opening
  private saved?: { box: WindowBounds; width: string; height: string }
  private drag?: { id: number; box: WindowBounds; x: number; y: number; edge: string; sx: number; sy: number }
  private lastArea?: WindowBounds
  private leaving = false
  private previousFocus?: HTMLElement

  constructor() {
    super()
    this.effect = 'scale'
    this.maximized = false
    new AuraController(this)
  }

  get animating() { return !!this.animation }
  get dragging() { return !!this.drag }
  get closing() { return this.leaving }
  get active() { return !!this.group && this.group.at(-1) === this }
  private get framed() {
    return !!(this.caption || this.resizable || this.minimizable || this.maximizable ||
      this.hasAttribute('draggable') || this.querySelector(':scope > [slot=titlebar]'))
  }

  connectedCallback() {
    super.connectedCallback()
    const { signal } = this.listeners = new AbortController()
    this.addEventListener('pointerdown', this.start, { capture: true, signal })
    this.addEventListener('pointermove', this.move, { signal })
    this.addEventListener('lostpointercapture', this.stopDrag, { signal })
    this.addEventListener('focusin', () => this.activate(), { signal })
    this.addEventListener('keydown', this.key, { signal })
    this.addEventListener('dragstart', e => { if (e.target === this) e.preventDefault() }, { signal })
    this.updateComplete.then(() => {
      if (signal.aborted) return
      this.release ??= attachRim(this)
      if (!this.framed) return
      this.observer = new ResizeObserver(() => this.fit())
      window.addEventListener('resize', () => this.fit(), { signal })
      if (!this.hidden) {
        this.activate()
        this.fit()
      }
    })
  }

  disconnectedCallback() {
    this.listeners?.abort()
    this.observer?.disconnect()
    this.observed = undefined
    this.stop()
    this.drag = undefined
    this.detach()
    this.release?.()
    this.release = undefined
    super.disconnectedCallback()
  }

  protected updated() {
    this.toggleAttribute('data-framed', this.framed)
    this.toggleAttribute('data-maximized', this.maximized)
    if (this.framed) {
      if (!this.hasAttribute('tabindex')) this.tabIndex = -1
      if (!this.hasAttribute('role')) this.setAttribute('role', 'dialog')
      if (this.caption && (!this.hasAttribute('aria-label') || this.getAttribute('aria-label') === this.autoName)) {
        this.setAttribute('aria-label', this.caption)
        this.autoName = this.caption
      }
    }
  }

  private autoName?: string

  private notify(name: string, detail?: unknown) {
    this.dispatchEvent(new CustomEvent('vi-' + name, { bubbles: true, composed: true, detail }))
  }

  private order() {
    const group = this.group
    group?.forEach((win, i) => {
      win.style.zIndex = String(i + 2)
      win.toggleAttribute('data-active', win.active)
    })
  }

  private detach() {
    if (!this.group) return
    this.group.splice(this.group.indexOf(this), 1)
    this.order()
    this.group = undefined
    this.removeAttribute('data-active')
  }

  /** Activation is local to the window's parent, including a shadow root. */
  activate() {
    const parent = this.parentNode
    if (!this.framed || this.active || this.hidden || !parent) return
    this.detach()
    const group = groups.get(parent) ?? []
    groups.set(parent, group)
    this.group = group
    group.push(this)
    this.order()
    this.notify('activate')
  }

  fit() {
    if (this.hidden || !this.framed) return
    const parent = this.offsetParent ?? this.parentElement
    if (this.observer && parent && parent !== this.observed) {
      this.observer.disconnect()
      this.observer.observe(parent)
      this.observed = parent
    }
    const area = this.bounds()
    if (area.width <= 0 || area.height <= 0) return
    this.style.maxHeight = area.height + 'px'
    this.style.maxWidth = area.width + 'px'
    if (this.maximized) place(this, area)
    else {
      const box = adjust(measure(this), area, '', 0, 0, this.minimum)
      // A work area can shrink on rotation, split screen or browser zoom.
      // Keep deliberate overhang until that happens.
      if (this.lastArea && (area.width < this.lastArea.width || area.height < this.lastArea.height)) {
        box.left = Math.max(area.left, Math.min(box.left, area.left + area.width - box.width))
        box.top = Math.max(area.top, Math.min(box.top, area.top + area.height - box.height))
      }
      place(this, box, false)
    }
    this.lastArea = area
  }

  private start = (event: PointerEvent) => {
    if (!this.framed || event.button || this.drag) return
    this.activate()
    const path = event.composedPath()
    if (path.find(node => node instanceof VitraWindow) !== this) return
    const target = path[0]
    const edge = this.resizable && target instanceof HTMLElement && target.getRootNode() === this.renderRoot &&
      target.matches('[part=resize-handle]') ? target.dataset.edge ?? '' : ''
    const slot = this.renderRoot.querySelector('slot[name=titlebar]')
    const slotIndex = slot ? path.indexOf(slot) : -1
    const caption = slotIndex > 0 ? path[slotIndex - 1] : null
    if (this.maximized) return
    if (!edge && (!(caption instanceof Element) || !this.hasAttribute('draggable') ||
      this.getAttribute('draggable') === 'false' || path.slice(0, slotIndex).some(node =>
        node instanceof Element && node.matches('button,a,input,textarea,select,vi-button,[data-no-drag]')))) return
    event.preventDefault()
    this.stop()
    this.focus({ preventScroll: true })
    // Mouseup and the follow-up double click must still reach the title slot.
    const capture = !edge && caption instanceof Element ? caption : this
    capture.setPointerCapture(event.pointerId)
    const box = measure(this)
    const rect = this.getBoundingClientRect()
    this.drag = { id: event.pointerId, box, x: event.clientX, y: event.clientY, edge,
      sx: rect.width / box.width || 1, sy: rect.height / box.height || 1 }
  }

  private move = (event: PointerEvent) => {
    const drag = this.drag
    if (!drag || drag.id !== event.pointerId) return
    const dx = (event.clientX - drag.x) / drag.sx, dy = (event.clientY - drag.y) / drag.sy
    const box = adjust(drag.box, this.bounds(), drag.edge, dx, dy, this.minimum)
    place(this, box, !!drag.edge)
    this.notify(drag.edge ? 'resize' : 'move', box)
  }

  private stopDrag = (e: PointerEvent) => {
    if (this.drag?.id === e.pointerId) this.drag = undefined
  }

  private key = (e: KeyboardEvent) => {
    if (e.isComposing || e.defaultPrevented || e.repeat || !this.framed || !this.active) return
    const key = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Meta', e.key]
      .filter(Boolean).join('+')
    const action = this.shortcuts[key]
    if (!Object.hasOwn(this.shortcuts, key) || (action === 'minimize' && !this.minimizable) ||
      (action === 'maximize' && !this.maximizable)) return
    e.preventDefault()
    e.stopPropagation()
    this[action]()
  }

  private stop() {
    this.animation?.cancel()
    this.animation = undefined
    this.leaving = false
  }

  finishSoon() { this.animation?.finishSoon() }

  private play(out: boolean, end?: () => void) {
    this.stop()
    this.leaving = out
    const animation = this.animation = animateOpening(this, {
      effect: this.effect, speed: this.speed, out,
      source: out ? undefined : this.source,
      destination: out ? this.source : undefined,
    })
    return animation.finished.then(() => {
      if (this.animation !== animation) return
      this.animation = undefined
      this.leaving = false
      end?.()
    })
  }

  async show(source = this.source) {
    this.source = source
    const active = this.ownerDocument.activeElement
    if (this.hidden && active instanceof HTMLElement) this.previousFocus = active
    this.stop()
    this.hidden = false
    await this.updateComplete
    if (!this.isConnected || this.hidden || this.leaving) return
    this.activate()
    this.fit()
    this.focus({ preventScroll: true })
    await this.play(false)
  }

  private hide(action: 'minimize' | 'close') {
    if (this.hidden || !this.dispatchEvent(new CustomEvent('vi-before-' + action, { cancelable: true }))) return
    return this.play(true, () => {
      const focused = this.matches(':focus-within')
      const group = this.group
      this.hidden = true
      this.detach()
      if (focused) (group?.at(-1) ?? this.previousFocus ?? this.source)?.focus({ preventScroll: true })
      this.notify(action)
    })
  }

  close() { return this.hide('close') }
  minimize() { return this.hide('minimize') }
  maximize() {
    if (this.maximized || this.hidden) return
    this.stop()
    this.saved = { box: measure(this), width: this.style.width, height: this.style.height }
    this.maximized = true
    this.fit()
    this.notify('maximize')
  }
  restore() {
    if (this.hidden || this.leaving) return this.show()
    if (!this.saved) return
    this.maximized = false
    this.style.width = this.saved.width
    this.style.height = this.saved.height
    place(this, this.saved.box, false)
    this.saved = undefined
    this.fit()
    this.notify('restore')
  }

  private toggleSize = () => {
    if (this.maximizable) this.maximized ? this.restore() : this.maximize()
  }

  render(): TemplateResult {
    if (!this.framed) return html`<slot></slot>`
    return html`
      <slot name="titlebar" @dblclick=${(e: MouseEvent) => {
        if (!e.composedPath().some(el => el instanceof HTMLButtonElement)) this.toggleSize()
      }}>
        <header part="titlebar">
          <strong part="title"><slot name="title">${this.caption}</slot></strong>
          <slot name="actions"></slot>
          ${this.minimizable ? html`<button part="minimize" aria-label="Minimize" @click=${this.minimize}>−</button>` : null}
          ${this.maximizable ? html`<button part="maximize" aria-label=${this.maximized ? 'Restore' : 'Maximize'}
            @click=${this.toggleSize}>${this.maximized ? '❐' : '□'}</button>` : null}
          <button class="close" part="close" aria-label="Close" @click=${this.close}>×</button>
        </header>
      </slot>
      ${this.querySelector(':scope > [slot=titlebar]') ? html`<slot></slot>`
        : html`<section part="body"><slot></slot></section>`}
      ${this.resizable && !this.maximized ? edges.map(edge => html`
        <i aria-hidden="true" part="resize-handle" data-edge=${edge} class=${edge.length === 2 ? 'corner' : ''}
           style=${'cursor:' + edge + '-resize'}></i>`) : null}
    `
  }
}

defineElement('vi-window', VitraWindow)
declare global {
  interface HTMLElementTagNameMap {
    'vi-window': VitraWindow
  }
}
