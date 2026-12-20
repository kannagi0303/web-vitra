import { LitElement, css, html, type PropertyValues, type TemplateResult } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import { AuraController } from '../aura/controller.js'
import { defineElement } from '../core/define.js'
import { Control, controlHost } from './control.js'

const rangeStyle = css`
  ${controlHost}
  :host { width: calc(129px * var(--vi-scale, 1)); align-items: center; }
  progress, input { width: 100%; }
  input { cursor: pointer; height: var(--vi-action-h, calc(25px * var(--vi-scale, 1))); }
  input:enabled:hover { filter: brightness(1.12); }
  input:enabled:active { filter: brightness(.89); }
`

export class VitraSlider extends Control<number> {
  static properties = {
    ...Control.properties,
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
  }
  declare min: number
  declare max: number
  declare step: number
  static styles = rangeStyle

  constructor() {
    super()
    this.min = 0
    this.max = 100
    this.step = 1
    this.value = 50
  }
  protected restoreValue(state: string | null) { this.value = Number(state) }
  private slide(event: Event) {
    this.value = (event.currentTarget as HTMLInputElement).valueAsNumber
    this.forward(event)
  }
  protected updated(changes: PropertyValues) {
    // The native range owns rounding and clamping, including fractional steps.
    const el = this.field
    if (el instanceof HTMLInputElement) this.value = el.valueAsNumber
    super.updated(changes)
  }

  render(): TemplateResult {
    return html`<input type="range" part="input" aria-label=${this.accessibleLabel || 'Value'}
      ?disabled=${this.unavailable} min=${this.min} max=${this.max} step=${this.step}
      .value=${String(this.value)} @input=${this.slide} @change=${this.slide}>`
  }
}

export class VitraProgress extends LitElement {
  static properties = {
    label: {}, ariaName: { attribute: 'aria-label' }, value: { type: Number }, min: { type: Number }, max: { type: Number },
    indeterminate: { type: Boolean, reflect: true },
  }
  declare label: string
  private declare ariaName?: string
  declare value: number
  declare min: number
  declare max: number
  declare indeterminate: boolean
  static styles = rangeStyle

  constructor() {
    super()
    new AuraController(this)
    this.min = 0
    this.max = 100
    this.value = 0
    this.indeterminate = false
  }
  render(): TemplateResult {
    const max = this.max > this.min ? this.max : this.min + 1
    const value = Math.min(max, Math.max(this.min, this.value))
    return html`<progress part="progress" aria-label=${this.label || this.ariaName || 'Progress'}
      aria-valuemin=${this.min} aria-valuemax=${max}
      aria-valuenow=${ifDefined(this.indeterminate ? undefined : value)}
      max=${max - this.min} value=${ifDefined(this.indeterminate ? undefined : value - this.min)}></progress>`
  }
}

export class VitraColorPicker extends Control {
  static styles = [
    rangeStyle,
    css`
      :host { width: calc(34px * var(--vi-scale, 1)); }
      input {
        padding: 2px;
        background: var(--vi-button-bg, var(--vi-tile, #8090a519));
        border: var(--vi-hair, .85px) solid var(--vi-line, #7d92ac55);
        border-radius: inherit;
        box-shadow: var(--vi-button-shadow, inset 0 1px var(--vi-edge, #ffffff45));
      }
      input::-webkit-color-swatch-wrapper { padding: 0; }
      input::-webkit-color-swatch { border: none; border-radius: calc(4px * var(--vi-scale, 1)); }
      input::-moz-color-swatch { border: none; border-radius: calc(4px * var(--vi-scale, 1)); }
    `,
  ]

  constructor() {
    super()
    this.value = '#3477eb'
  }
  protected willUpdate() {
    this.value = /^#[a-f\d]{6}$/i.test(this.value) ? this.value.toLowerCase() : '#3477eb'
  }
  private pick(event: Event) {
    this.value = (event.currentTarget as HTMLInputElement).value
    this.forward(event)
  }
  render(): TemplateResult {
    return html`<input type="color" part="input" aria-label=${this.accessibleLabel || 'Color'}
      ?disabled=${this.unavailable} .value=${this.value} @input=${this.pick} @change=${this.pick}>`
  }
}

defineElement('vi-slider', VitraSlider)
defineElement('vi-progress', VitraProgress)
defineElement('vi-color-picker', VitraColorPicker)
declare global {
  interface HTMLElementTagNameMap {
    'vi-slider': VitraSlider
    'vi-progress': VitraProgress
    'vi-color-picker': VitraColorPicker
  }
}
