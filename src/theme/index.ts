import { LitElement, css, html, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'
import tokens from './tokens.css?inline'

export type ThemeMode = 'auto' | 'dark' | 'light'
export type ThemeSurface = 'glass' | 'flat'
export type ThemeMotion = 'auto' | 'reduce'

/** A local theme boundary. Native controls and slotted content inherit the same palette. */
export class VitraTheme extends LitElement {
  static properties = {
    mode: { reflect: true, useDefault: true },
    surface: { reflect: true, useDefault: true },
    motion: { reflect: true, useDefault: true },
    accent: { reflect: true, useDefault: true },
    scale: { type: Number, reflect: true, useDefault: true },
  }

  declare mode: ThemeMode
  declare surface: ThemeSurface
  declare motion: ThemeMotion
  declare accent: string
  declare scale: number

  static styles = [
    unsafeCSS(tokens),
    css`
      :host {
        display: block;
        color: var(--vi-ink);
        accent-color: var(--vi-accent);
        font-family: var(--vi-font);
        font-size: var(--vi-ui-text);
      }
      :host([hidden]) { display: none }
    `,
  ]

  constructor() {
    super()
    this.mode = 'auto'
    this.surface = 'glass'
    this.motion = 'auto'
    this.accent = ''
    this.scale = 1
  }

  // Attribute defaults stay below author-provided --vi-* properties in the cascade.
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('accent')) {
      const color = this.accent?.trim()
      if (color && CSS.supports('color', color)) this.style.setProperty('--_vi-accent', color)
      else this.style.removeProperty('--_vi-accent')
    }
    if (changed.has('scale')) {
      if (Number.isFinite(this.scale) && this.scale > 0 && this.scale !== 1)
        this.style.setProperty('--_vi-scale', String(this.scale))
      else this.style.removeProperty('--_vi-scale')
    }
  }

  render(): TemplateResult {
    return html`<slot></slot>`
  }
}

defineElement('vi-theme', VitraTheme)

declare global {
  interface HTMLElementTagNameMap {
    'vi-theme': VitraTheme
  }
}
