import { css, html, type TemplateResult } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import { defineElement } from '../core/define.js'
import { Control, controlSurface } from './control.js'
import { busyStyle } from './busy.js'
import { glyph, type VitraIconName } from './glyph.js'

export type VitraButtonState = 'ready' | 'disabled' | 'loading' | 'cancel'
export type VitraButtonVariant = 'default' | 'compact' | 'surface' | 'solid'

export class VitraButton extends Control {
  static properties = {
    ...Control.properties,
    primary: { type: Boolean, reflect: true },
    variant: { reflect: true },
    icon: {},
    type: {},
    loading: { type: Boolean, reflect: true },
    state: { reflect: true },
  }
  static styles = [
    controlSurface,
    busyStyle,
    css`
      :host([variant='compact']) button {
        min-width: 0;
        padding-inline: calc(5px * var(--vi-scale, 1));
        height: calc(21px * var(--vi-scale, 1));
      }
      :host([variant='surface']) button {
        background: var(--vi-panel, #8090a520);
        box-shadow: none;
      }
      button[aria-busy='true'] { opacity: .85; }
      svg { flex: none; }
    `,
  ]
  declare primary: boolean
  declare variant: VitraButtonVariant
  declare icon?: VitraIconName
  declare type: 'button' | 'submit' | 'reset'
  declare loading: boolean
  declare state: VitraButtonState
  private submitting = false

  constructor() {
    super()
    this.primary = false
    this.loading = false
    this.type = 'button'
    this.value = ''
    this.state = 'ready'
    this.variant = 'default'
  }

  private get busy() {
    return this.loading || this.state === 'loading' || this.state === 'cancel'
  }
  protected get unavailable() {
    return super.unavailable || this.state === 'disabled' || (this.busy && this.state !== 'cancel')
  }
  protected get missing() { return false }
  protected get formValue() { return this.submitting ? this.value : null }
  formResetCallback() {}

  private activate(event: MouseEvent) {
    if (this.unavailable) return
    if (this.state === 'cancel') {
      this.dispatchEvent(new Event('cancel', { bubbles: true, composed: true }))
      return
    }
    const form = this.form
    if (!form || this.type === 'button') return
    queueMicrotask(() => {
      if (event.defaultPrevented || form !== this.form || this.unavailable) return
      if (this.type === 'reset') return form.reset()
      if (this.type !== 'submit') return
      this.submitting = true
      this.syncForm()
      try {
        form.requestSubmit()
      } finally {
        this.submitting = false
        this.syncForm()
      }
    })
  }

  render(): TemplateResult {
    return html`<button type="button" part="button" ?disabled=${this.unavailable}
      aria-label=${ifDefined(this.accessibleLabel)} aria-busy=${String(this.busy)} @click=${this.activate}>
      ${this.busy ? html`<span aria-hidden="true" part="spinner"></span>` : this.icon ? glyph(this.icon) : null}
      <slot></slot>
    </button>`
  }
}

defineElement('vi-button', VitraButton)
declare global {
  interface HTMLElementTagNameMap {
    'vi-button': VitraButton
  }
}
