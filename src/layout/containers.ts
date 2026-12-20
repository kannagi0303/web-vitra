import { css, html, LitElement, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'
import { AuraController } from '../aura/controller.js'

const base = css`
  :host {
    display: block;
    box-sizing: border-box;
    min-width: 0;
    font: var(--vi-ui-text, 14px) var(--vi-font, system-ui);
    color: var(--vi-ink, inherit);
  }
  :host([hidden]) { display: none }
`

class Container extends LitElement {
  constructor() {
    super()
    new AuraController(this)
  }
  render(): TemplateResult { return html`<slot></slot>` }
}

export class VitraPanel extends Container {
  static styles = [base, css`
    :host {
      border: 1px solid var(--vi-line, #889abd44);
      border-radius: var(--vi-frame-r, 13px);
      background: var(--vi-window-bg, var(--vi-panel, #889abd15));
      padding: var(--vi-panel-padding, 16px);
      transition: background var(--vi-duration, 360ms);
    }
    ::slotted([slot=header]) { display: block; margin: 0 0 12px; font-weight: 600 }
    ::slotted([slot=footer]) { display: block; margin: 12px 0 0; color: var(--vi-soft, inherit) }
  `]
  render(): TemplateResult {
    return html`<slot name="header"></slot><slot></slot><slot name="footer"></slot>`
  }
}

export class VitraCard extends VitraPanel {
  static styles = [...VitraPanel.styles, css`
    :host {
      background: var(--vi-tile, #889abd12);
      box-shadow: var(--vi-button-shadow, inset 0 1px var(--vi-edge, #ffffff38), 0 4px 18px #0411270b);
    }
  `]
}

export class VitraToolbar extends Container {
  static properties = { vertical: { type: Boolean, reflect: true } }
  declare vertical: boolean
  protected updated() {
    this.setAttribute('aria-orientation', this.vertical ? 'vertical' : 'horizontal')
  }
  static styles = [base, css`
    :host {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--vi-gap, 6px);
      padding: var(--vi-toolbar-padding, 8px);
      background: var(--vi-panel, #889abd15);
      border: 1px solid var(--vi-line, #889abd44);
      border-radius: var(--vi-frame-r, 13px);
    }
    :host([vertical]) { flex-direction: column; align-items: stretch }
  `]
  connectedCallback() {
    super.connectedCallback()
    if (!this.hasAttribute('role')) this.setAttribute('role', 'toolbar')
    this.addEventListener('keydown', this.navigate)
  }
  disconnectedCallback() {
    this.removeEventListener('keydown', this.navigate)
    super.disconnectedCallback()
  }
  private navigate = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
    const keys = this.hasAttribute('vertical') ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
    if (!keys.includes(e.key)) return
    const items = Array.from(this.children).filter((el): el is HTMLElement =>
      el instanceof HTMLElement && el.matches('button,vi-button,vi-round-button,vi-icon-button,a[href]') &&
      !el.matches('[disabled],:disabled,[hidden],[aria-disabled=true],[state=loading],[state=disabled],[loading]'))
    const index = items.findIndex(el => e.composedPath().includes(el))
    if (index === -1) return
    e.preventDefault()
    items[(index + (e.key === keys[0] ? -1 : 1) + items.length) % items.length].focus()
  }
}

export class VitraSidebar extends Container {
  static styles = [base, css`
    :host { display: flex; flex-direction: column; gap: var(--vi-gap, 6px); overflow: auto }
  `]
  connectedCallback() {
    super.connectedCallback()
    if (!this.hasAttribute('role')) this.setAttribute('role', 'navigation')
  }
}

export class VitraDivider extends Container {
  static styles = [base, css`
    :host { flex: none; height: 1px; margin: 8px 0; background: var(--vi-line, #889abd55) }
    :host([vertical]) { align-self: stretch; width: 1px; height: auto; margin: 0 8px }
  `]
  static properties = { vertical: { type: Boolean, reflect: true } }
  declare vertical: boolean
  protected updated() {
    this.setAttribute('role', 'separator')
    this.setAttribute('aria-orientation', this.vertical ? 'vertical' : 'horizontal')
  }
}
export class VitraScrollArea extends Container {
  static styles = [base, css`
    :host { min-height: 0; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin;
            scrollbar-color: var(--vi-soft, #889abd) transparent }
  `]
  connectedCallback() {
    super.connectedCallback()
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0
    this.setAttribute('data-aura-clip', '')
  }
}

defineElement('vi-panel', VitraPanel)
defineElement('vi-card', VitraCard)
defineElement('vi-toolbar', VitraToolbar)
defineElement('vi-sidebar', VitraSidebar)
defineElement('vi-divider', VitraDivider)
defineElement('vi-scroll-area', VitraScrollArea)
declare global {
  interface HTMLElementTagNameMap {
    'vi-panel': VitraPanel
    'vi-card': VitraCard
    'vi-toolbar': VitraToolbar
    'vi-sidebar': VitraSidebar
    'vi-divider': VitraDivider
    'vi-scroll-area': VitraScrollArea
  }
}
