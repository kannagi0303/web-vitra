import { css, html, LitElement, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'
import { floating } from './floating.js'

export class VitraDialog extends LitElement {
  static properties = { open: { type: Boolean, reflect: true }, label: {}, closeLabel: { attribute: 'close-label' } }
  declare open: boolean
  declare label: string
  declare closeLabel: string
  static styles = [floating, css`
    dialog[part=surface] { inset: 0; margin: auto; border-radius: var(--vi-frame-r, 13px); padding: 18px }
    dialog::backdrop { background: #040c2155; backdrop-filter: blur(3px) }
    header, footer { display: flex; align-items: center; gap: 12px }
    header { margin-bottom: 16px }
    header strong { flex: 1; font-size: 1.1em }
    footer { justify-content: flex-end }
    ::slotted([slot=actions]) { margin-top: 18px }
    button { font-size: 18px; border: 0; color: inherit; background: transparent; cursor: pointer }
  `]
  private get dialog() { return this.renderRoot.querySelector('dialog')! }
  show() { this.open = true }
  close(value = '') {
    this.open = false
    if (this.dialog?.open) this.dialog.close(value)
  }
  connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  disconnectedCallback() {
    if (this.dialog?.open) this.dialog.close()
    super.disconnectedCallback()
  }
  protected updated() {
    if (!this.isConnected) return
    if (this.open && !this.dialog.open) {
      this.dialog.returnValue = ''
      this.dialog.showModal()
    } else if (!this.open && this.dialog.open) this.dialog.close()
  }
  private closed() {
    if (this.dialog.open) return
    this.open = false
    this.dispatchEvent(new CustomEvent('vi-close', { detail: this.dialog.returnValue, bubbles: true, composed: true }))
  }
  render(): TemplateResult {
    return html`
      <dialog part="surface" aria-labelledby="name" @close=${this.closed}
        @keydown=${(e: KeyboardEvent) => { if (e.key === 'Escape') e.stopPropagation() }}>
        <header part="header"><strong id="name"><slot name="title">${this.label}</slot></strong>
          <button aria-label=${this.closeLabel || 'Close'} @click=${() => this.close()}>×</button></header>
        <slot></slot>
        <footer part="actions"><slot name="actions"></slot></footer>
      </dialog>`
  }
}

export class VitraToast extends LitElement {
  static properties = { open: { type: Boolean, reflect: true }, duration: { type: Number }, message: {} }
  declare open: boolean
  declare duration: number
  declare message: string
  private timer?: number
  static styles = [floating, css`
    [part=surface] {
      inset: auto 0 var(--vi-toast-bottom, 24px);
      margin-inline: auto;
      padding: 10px 16px;
      pointer-events: none;
    }
  `]
  constructor() { super(); this.duration = 3000 }
  show(message = '') {
    this.message = message
    this.open = true
    this.requestUpdate()
  }
  hide() { this.open = false }
  connectedCallback() { super.connectedCallback(); this.requestUpdate() }
  disconnectedCallback() { clearTimeout(this.timer); super.disconnectedCallback() }
  protected updated() {
    clearTimeout(this.timer)
    if (!this.isConnected) return
    const el = this.renderRoot.querySelector<HTMLElement>('[part=surface]')!
    if (this.open) {
      el.showPopover?.()
      if (this.duration > 0) this.timer = window.setTimeout(() => this.hide(), this.duration)
    } else el.hidePopover?.()
  }
  render(): TemplateResult {
    return html`<div part="surface" role="status" popover="manual" ?hidden=${!this.open}>
      ${this.message || html`<slot></slot>`}
    </div>`
  }
}

defineElement('vi-dialog', VitraDialog)
defineElement('vi-toast', VitraToast)
declare global {
  interface HTMLElementTagNameMap { 'vi-dialog': VitraDialog; 'vi-toast': VitraToast }
}
