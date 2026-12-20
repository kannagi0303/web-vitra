import { LitElement, css, html, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'

import { floating } from './floating.js'
export { floating }

const openSurfaces: VitraPopover[] = []

export class VitraPopover extends LitElement {
  static styles = [floating, css`
    :host { display: inline-flex; vertical-align: middle }
    :host(vi-tooltip) [part=surface] { pointer-events: none; padding: 6px 10px; font-size: .9em }
    :host(vi-dropdown) [part=surface] { padding: 5px; min-width: 136px }
  `]
  static properties = { open: { type: Boolean, reflect: true }, placement: {}, text: {} }
  declare open: boolean
  declare placement: 'top' | 'bottom'
  declare text: string
  protected tooltip = false
  protected menu = false
  private listeners?: AbortController
  private observer?: ResizeObserver
  protected get trigger() {
    return this.querySelector<HTMLElement>(this.tooltip ? ':scope > :first-child' : ':scope > [slot=trigger]')
  }
  private get surface() { return this.renderRoot.querySelector<HTMLElement>('[part=surface]')! }

  show() { this.open = true }
  hide() { this.open = false }
  toggle() { this.open = !this.open }

  private cleanup() {
    const index = openSurfaces.indexOf(this)
    if (index >= 0) openSurfaces.splice(index, 1)
    this.listeners?.abort()
    this.observer?.disconnect()
    if (this.surface?.hidePopover && this.surface.matches(':popover-open')) this.surface.hidePopover()
  }
  connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  disconnectedCallback() {
    this.cleanup()
    super.disconnectedCallback()
  }
  private place = () => {
    const rect = this.getBoundingClientRect()
    const panel = this.surface
    const x = Math.max(8, Math.min(rect.left, innerWidth - panel.offsetWidth - 8))
    const above = rect.top - panel.offsetHeight - 6
    const below = rect.bottom + 6
    const top = this.placement === 'top' || (below + panel.offsetHeight > innerHeight - 8 && above >= 8)
    const y = Math.max(8, Math.min(top && above >= 8 ? above : below, innerHeight - 8 - panel.offsetHeight))
    Object.assign(panel.style, { left: x + 'px', top: y + 'px' })
  }

  protected updated() {
    if (!this.isConnected) return
    this.cleanup()
    const trigger = this.trigger
    if (!this.tooltip && trigger) {
      trigger.setAttribute('aria-expanded', String(!!this.open))
      if (this.menu) trigger.setAttribute('aria-haspopup', 'menu')
    }
    if (!this.open) return
    this.surface.showPopover?.()
    openSurfaces.push(this)
    this.place()
    const { signal } = this.listeners = new AbortController()
    const outside = (e: Event) => { if (!e.composedPath().includes(this)) this.hide() }
    document.addEventListener('pointerdown', outside, { capture: true, signal })
    document.addEventListener('focusin', outside, { capture: true, signal })
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented || openSurfaces.at(-1) !== this) return
      e.preventDefault()
      e.stopPropagation()
      this.hide()
      if (!this.tooltip) trigger?.focus({ preventScroll: true })
    }, { capture: true, signal })
    window.addEventListener('resize', this.place, { signal })
    window.addEventListener('scroll', this.place, { signal, capture: true })
    this.observer = new ResizeObserver(this.place)
    this.observer.observe(this)
    this.observer.observe(this.surface)
    if (this.menu) this.querySelector<HTMLElement>('vi-menu')?.focus()
  }

  private choose(e: MouseEvent) {
    if (!this.menu || !e.composedPath().some(el => el instanceof Element &&
      el.matches('button,a,vi-button,[role=menuitem]'))) return
    this.hide()
    this.trigger?.focus({ preventScroll: true })
  }
  render(): TemplateResult {
    return html`
      ${this.tooltip ? html`<slot></slot>` : html`
        <slot name="trigger" @click=${this.toggle} @keydown=${(e: KeyboardEvent) => {
          if (this.menu && e.key === 'ArrowDown') { e.preventDefault(); this.show() }
        }}></slot>`}
      <div part="surface" popover="manual" role=${this.tooltip ? 'tooltip' : 'group'}
        ?hidden=${!this.open} @click=${this.choose}>
        ${this.tooltip ? this.text : html`<slot></slot>`}
      </div>`
  }
}

export class VitraTooltip extends VitraPopover {
  protected tooltip = true
  constructor() {
    super()
    this.placement = 'top'
    this.addEventListener('pointerenter', () => this.show())
    this.addEventListener('pointerleave', () => this.hide())
    this.addEventListener('focusin', () => this.show())
    this.addEventListener('focusout', () => this.hide())
  }
  protected updated() {
    super.updated()
    if (this.text) this.trigger?.setAttribute('aria-description', this.text)
  }
}
export class VitraDropdown extends VitraPopover { protected menu = true }

export class VitraMenu extends LitElement {
  static styles = css`
    :host { display: grid; gap: 2px }
    :host([hidden]) { display: none }
    ::slotted(*) {
      background: transparent; border: 0; border-radius: var(--vi-control-r, 6px);
      font: inherit; color: inherit; padding: 7px 10px; cursor: pointer; text-align: start;
    }
    ::slotted(:hover), ::slotted(:focus-visible) { background: var(--vi-tile, #889abd33) }
  `
  private get items() {
    return Array.from(this.children).filter((el): el is HTMLElement => el instanceof HTMLElement &&
      !el.matches(':disabled,[disabled],[hidden],[aria-disabled=true],[state=loading],[state=disabled],[loading]'))
  }
  private sync() {
    this.items.forEach((item, i) => {
      item.tabIndex = i === 0 ? 0 : -1
      item.setAttribute('role', 'menuitem')
    })
  }
  focus(options?: FocusOptions) { this.sync(); this.items[0]?.focus(options) }
  connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role','menu')
  }
  private navigate(e: KeyboardEvent) {
    const items = this.items
    const i = items.findIndex(item => e.composedPath().includes(item))
    const next = ({ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: -1} as Record<string, number>)[e.key]
    if (typeof next !== 'number' || i < 0) return
    e.preventDefault()
    items[i].tabIndex = -1
    const target = items[(next + items.length) % items.length]
    target.tabIndex = 0
    target.focus()
  }
  render(): TemplateResult {
    return html`<slot @slotchange=${this.sync} @keydown=${this.navigate}></slot>`
  }
}

defineElement('vi-popover', VitraPopover)
defineElement('vi-tooltip', VitraTooltip)
defineElement('vi-dropdown', VitraDropdown)
defineElement('vi-menu', VitraMenu)
declare global {
  interface HTMLElementTagNameMap {
    'vi-popover': VitraPopover
    'vi-tooltip': VitraTooltip
    'vi-dropdown': VitraDropdown
    'vi-menu': VitraMenu
  }
}
