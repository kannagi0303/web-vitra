import { css, html, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'
import { Control, controlHost, fieldSurface } from './control.js'

// Keep plain <option> children as the data source. Native <select> cannot read
// options through a slot, so mirror their text and safe attributes on change.
abstract class OptionsControl extends Control {
  private readonly observeOptions = new MutationObserver(() => this.requestUpdate())
  protected choices: HTMLOptionElement[] = []
  private selectedOption?: HTMLOptionElement
  private previousValue?: string

  connectedCallback() {
    super.connectedCallback()
    this.observeOptions.observe(this, {
      childList: true, characterData: true, subtree: true,
      attributeFilter: ['disabled', 'hidden', 'selected', 'label', 'value'],
    })
    if (this.hasUpdated) this.requestUpdate()
  }
  disconnectedCallback() {
    this.observeOptions.disconnect()
    super.disconnectedCallback()
  }
  protected willUpdate() {
    this.choices = Array.from(this.querySelectorAll('option'))
    if (!this.choices.length) return
    // A translation can change an option's implicit value. Keep its identity.
    const retained = this.value === this.previousValue && this.selectedOption &&
      this.choices.includes(this.selectedOption) ? this.selectedOption : undefined
    this.selectedOption = this.choices.find((o) => o.value === this.value) ?? retained ??
      this.choices.find((o) => o.defaultSelected) ?? this.choices.find((o) => !o.disabled)
    this.value = this.selectedOption?.value ?? ''
    this.previousValue = this.value
  }
  protected choose(event: Event) {
    this.value = (event.currentTarget as HTMLInputElement | HTMLSelectElement).value
    this.forward(event)
  }
  protected get formValue() {
    return this.choices.some((o) => !o.disabled && o.value === this.value) ? this.value : null
  }
}

export class VitraSelect extends OptionsControl {
  static styles = [
    fieldSurface,
    css`
      :host { min-width: min(100%, calc(100px * var(--vi-scale, 1))); }
      select {
        cursor: pointer;
        background-image: var(--vi-button-sheen, linear-gradient(#ffffff12, transparent 30%, #0000000d));
      }
      option { color: CanvasText; background: Canvas; }
      option:disabled { color: GrayText; }
    `,
  ]

  render(): TemplateResult {
    return html`<select part="select" ?disabled=${this.unavailable} ?required=${this.required}
      aria-label=${this.accessibleLabel || 'Select'} @input=${this.choose} @change=${this.choose}>
      ${this.choices.map((o) =>
        html`<option value=${o.value} .selected=${o.value === this.value}
          ?hidden=${o.hidden} ?disabled=${o.disabled}>${o.label}</option>`,
      )}
    </select>`
  }
}

export class VitraSegmented extends OptionsControl {
  static styles = [
    controlHost,
    css`
      [role='radiogroup'] {
        display: flex;
        width: 100%;
        flex-wrap: wrap;
        padding: calc(3px * var(--vi-scale, 1));
        background: var(--vi-button-bg, var(--vi-tile, #8090a519));
        border: var(--vi-hair, .85px) solid var(--vi-line, #7d92ac33);
        border-radius: inherit;
        gap: calc(2px * var(--vi-scale, 1));
      }
      label:not([hidden]) {
        display: grid;
        position: relative;
        flex: 1 1 auto;
        place-items: center;
        border-radius: inherit;
        padding-inline: var(--vi-action-pad, calc(8px * var(--vi-scale, 1)));
        min-height: var(--vi-action-h, calc(25px * var(--vi-scale, 1)));
      }
      input {
        appearance: none;
        cursor: pointer;
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
      }
      input:enabled:hover { background-color: #94a3b828; }
      input:checked, input:enabled:checked:hover {
        background-color: color-mix(in srgb, var(--vi-accent, #3477eb) 84%, #081830);
        box-shadow: var(--vi-button-shadow, inset 0 1px var(--vi-edge, #ffffff45));
      }
      span { position: relative; pointer-events: none; }
      input:disabled + span { opacity: .55; }
      input:checked + span { color: white; }
      @media (forced-colors: active) {
        input:checked { border: 2px solid Highlight; }
        input:checked + span { color: ButtonText; }
      }
    `,
  ]

  render(): TemplateResult {
    return html`<div role="radiogroup" part="group" aria-label=${this.accessibleLabel || 'Options'}
      aria-required=${String(this.required)}>
      ${this.choices.map((o) => html`<label part="segment" ?hidden=${o.hidden}>
        <input type="radio" name="segment" part="input" .value=${o.value} .checked=${o.value === this.value}
          ?disabled=${this.unavailable || o.disabled} @input=${this.choose} @change=${this.choose}>
        <span>${o.label}</span>
      </label>`)}
    </div>`
  }
}

defineElement('vi-select', VitraSelect)
defineElement('vi-segmented', VitraSegmented)
declare global {
  interface HTMLElementTagNameMap {
    'vi-select': VitraSelect
    'vi-segmented': VitraSegmented
  }
}
