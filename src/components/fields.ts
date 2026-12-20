import { css, html, type TemplateResult } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import { defineElement } from '../core/define.js'
import { Control, fieldSurface } from './control.js'

abstract class TextControl extends Control {
  static properties = {
    ...Control.properties,
    readOnly: { type: Boolean, attribute: 'readonly', reflect: true },
    placeholder: {},
    autocomplete: {},
    minLength: { type: Number, attribute: 'minlength' },
    maxLength: { type: Number, attribute: 'maxlength' },
  }
  declare readOnly: boolean
  declare placeholder: string
  declare autocomplete?: string
  declare minLength?: number
  declare maxLength?: number

  constructor() {
    super()
    this.readOnly = false
    this.placeholder = ''
    this.value = ''
  }
  protected get missing() { return !this.readOnly && super.missing }
  protected edit(event: Event) {
    this.value = (event.currentTarget as HTMLInputElement | HTMLTextAreaElement).value
    this.forward(event)
  }
}

const inputTypes = [
  'text', 'search', 'email', 'tel', 'url', 'password', 'number', 'date', 'time', 'month', 'week', 'datetime-local',
] as const
export type VitraInputType = typeof inputTypes[number]

export class VitraInput extends TextControl {
  static properties = {
    ...TextControl.properties,
    type: {}, pattern: {}, min: {}, max: {}, step: {},
  }
  declare type: VitraInputType
  declare pattern?: string
  declare min?: string
  declare max?: string
  declare step?: string

  static styles = [
    fieldSurface,
    css`
      input {
        height: var(--vi-input-h, calc(18px * var(--vi-scale, 1)));
        padding-inline: calc(6px * var(--vi-scale, 1));
        border-radius: var(--vi-input-r, calc(2px * var(--vi-scale, 1)));
      }
    `,
  ]

  constructor() {
    super()
    this.type = 'text'
  }
  private submitOnEnter(event: KeyboardEvent) {
    const form = this.form
    if (event.isComposing || event.repeat || event.key !== 'Enter' || !form ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    queueMicrotask(() => {
      if (event.defaultPrevented || form !== this.form || this.unavailable) return
      const submitter = Array.from(form.elements).find(
        (el) => el.matches('button, input, vi-button, vi-icon-button, vi-round-button') &&
          (el as HTMLButtonElement).type === 'submit',
      )
      if (submitter instanceof HTMLElement) submitter.click()
      else form.requestSubmit()
    })
  }

  render(): TemplateResult {
    return html`<input part="input" type=${inputTypes.includes(this.type) ? this.type : 'text'}
      ?readonly=${this.readOnly} ?disabled=${this.unavailable} ?required=${this.required}
      aria-label=${this.accessibleLabel || this.placeholder || 'Input'}
      placeholder=${this.placeholder} autocomplete=${ifDefined(this.autocomplete)}
      pattern=${ifDefined(this.pattern)} minlength=${ifDefined(this.minLength)} maxlength=${ifDefined(this.maxLength)}
      min=${ifDefined(this.min)} max=${ifDefined(this.max)} step=${ifDefined(this.step)}
      .value=${this.value} @input=${this.edit} @change=${this.edit} @keydown=${this.submitOnEnter}>`
  }
}

export class VitraTextarea extends TextControl {
  static properties = { ...TextControl.properties, rows: { type: Number } }
  declare rows: number
  static styles = [
    fieldSurface,
    css`
      textarea {
        height: auto;
        resize: vertical;
        padding-block: var(--vi-gap, calc(5px * var(--vi-scale, 1)));
        line-height: 1.4;
      }
    `,
  ]

  constructor() {
    super()
    this.rows = 3
  }
  render(): TemplateResult {
    return html`<textarea part="textarea" rows=${this.rows}
      ?readonly=${this.readOnly} ?disabled=${this.unavailable} ?required=${this.required}
      aria-label=${this.accessibleLabel || this.placeholder || 'Text'}
      placeholder=${this.placeholder} autocomplete=${ifDefined(this.autocomplete)}
      minlength=${ifDefined(this.minLength)} maxlength=${ifDefined(this.maxLength)}
      .value=${this.value} @input=${this.edit} @change=${this.edit}></textarea>`
  }
}

defineElement('vi-input', VitraInput)
defineElement('vi-textarea', VitraTextarea)
declare global {
  interface HTMLElementTagNameMap {
    'vi-input': VitraInput
    'vi-textarea': VitraTextarea
  }
}
