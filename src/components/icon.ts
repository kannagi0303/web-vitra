import { LitElement, css, html, type TemplateResult } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import { defineElement } from '../core/define.js'
import { glyph, type VitraIconName } from './glyph.js'

export type { VitraIconName } from './glyph.js'
export class VitraIcon extends LitElement {
  static properties = { name: {}, label: {} }
  declare name: VitraIconName
  declare label?: string
  static styles = css`
    :host, span { display:inline-flex; vertical-align:middle; }
    :host([hidden]) { display:none; }
    svg { width:var(--vi-icon-size, 1.12em); height:var(--vi-icon-size, 1.12em); }
  `
  render(): TemplateResult {
    return html`<span part="base" role=${ifDefined(this.label ? 'img' : undefined)}
      aria-label=${ifDefined(this.label)} aria-hidden=${String(!this.label)}>
      <slot>${glyph(this.name)}</slot>
    </span>`
  }
}
defineElement('vi-icon', VitraIcon)
declare global {
  interface HTMLElementTagNameMap { 'vi-icon': VitraIcon }
}
