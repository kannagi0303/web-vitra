import { LitElement, css, html, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'
import { busyStyle } from './busy.js'

export class VitraSpinner extends LitElement {
  static properties = { label: {}, ariaName: { attribute: 'aria-label' } }
  declare label?: string
  private declare ariaName?: string
  static styles = [
    busyStyle,
    css`
      :host { display:inline-flex; vertical-align:middle; color:var(--vi-accent, currentColor); }
      :host([hidden]) { display:none; }
    `,
  ]
  render(): TemplateResult {
    return html`<span part="spinner" role="status" aria-label=${this.label || this.ariaName || 'Loading'}></span>`
  }
}
defineElement('vi-spinner', VitraSpinner)
declare global {
  interface HTMLElementTagNameMap { 'vi-spinner': VitraSpinner }
}
