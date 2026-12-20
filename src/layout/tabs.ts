import { css, html, LitElement, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'
import { AuraController } from '../aura/controller.js'

/** Each direct child supplies a label and an optional stable value. */
export class VitraTabs extends LitElement {
  static properties = { value: { reflect: true }, label: {} }
  declare value: string
  declare label: string
  private observer = new MutationObserver(records => {
    if (records.some(r => r.type === 'childList' ? r.target === this : r.target.parentNode === this))
      this.requestUpdate()
  })
  static styles = css`
    :host { display: block; min-width: 0 }
    :host([hidden]), [hidden] { display: none }
    nav { display: flex; overflow: auto; border-bottom: 1px solid var(--vi-line, #889abd55) }
    button {
      border: 0;
      background: transparent;
      padding: 8px 12px;
      cursor: pointer;
      white-space: nowrap;
      font: inherit;
      color: var(--vi-soft, inherit);
      border-bottom: 2px solid transparent;
    }
    button:disabled { opacity: .45; cursor: default }
    button:hover:enabled { background: var(--vi-tile, #8495ae19) }
    button[aria-selected=true] { color: inherit; border-bottom-color: var(--vi-accent, #3477eb) }
    section { padding-top: 12px }
    :focus-visible { outline: 2px solid var(--vi-accent, #3477eb); outline-offset: -2px }
  `
  constructor() {
    super()
    new AuraController(this)
  }
  connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled','label','value'] })
    this.requestUpdate()
  }
  disconnectedCallback() {
    this.observer.disconnect()
    super.disconnectedCallback()
  }
  private get tabs() {
    return Array.from(this.children, (el, i) => ({
      el, key: el.getAttribute('value') ?? String(i), disabled: el.hasAttribute('disabled'),
      label: el.getAttribute('label') || String(i + 1),
    }))
  }
  protected willUpdate() {
    const tabs = this.tabs
    if (!tabs.some(tab => tab.key === this.value && !tab.disabled))
      this.value = tabs.find(t => !t.disabled)?.key ?? ''
    tabs.forEach(({el}, i) => { if (el.slot !== 'p' + i) el.slot = 'p' + i })
  }
  private select(key: string) {
    if (key === this.value) return
    this.value = key
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }))
  }
  private navigate(event: KeyboardEvent) {
    const buttons = Array.from(this.renderRoot.querySelectorAll<HTMLButtonElement>('button:enabled'))
    const i = buttons.indexOf(event.target as HTMLButtonElement)
    const index = ({ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: -1} as Record<string,number>)[event.key]
    if (i < 0 || typeof index !== 'number') return
    event.preventDefault()
    const button = buttons[(index + buttons.length) % buttons.length]
    button.focus()
    button.click()
  }
  render(): TemplateResult {
    const tabs = this.tabs
    return html`
      <nav role="tablist" part="tabs" aria-label=${this.label || 'Tabs'} @keydown=${this.navigate}>
        ${tabs.map(({ key, disabled, label }, i) => html`
          <button part="tab" role="tab" id="tab${i}" aria-controls="panel${i}" aria-selected=${key === this.value}
            tabindex=${key === this.value ? 0 : -1} ?disabled=${disabled} @click=${() => this.select(key)}>${label}</button>`)}
      </nav>
      ${tabs.map(({key},i) => html`
        <section role="tabpanel" part="panel" id="panel${i}" aria-labelledby="tab${i}" tabindex="0" ?hidden=${key !== this.value}>
          <slot name="p${i}"></slot>
        </section>`)}`
  }
}
defineElement('vi-tabs', VitraTabs)
declare global {
  interface HTMLElementTagNameMap { 'vi-tabs': VitraTabs }
}
