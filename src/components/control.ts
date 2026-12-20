import { LitElement, css, type PropertyValues } from 'lit'
import { AuraController } from '../aura/controller.js'

// Shared behavior only. Importing a single control must not register its siblings.
export abstract class Control<T extends string | number = string> extends LitElement {
  static formAssociated = true
  static shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static properties = {
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    name: { reflect: true },
    value: {},
    label: {},
    ariaName: { attribute: 'aria-label' },
    formDisabled: { state: true },
  }
  declare disabled: boolean
  declare required: boolean
  declare name: string
  declare value: T
  declare label: string
  private declare ariaName?: string
  private declare formDisabled: boolean
  private readonly internals = this.attachInternals?.()
  private initialState: string | null = null
  private error = ''

  constructor() {
    super()
    this.disabled = false
    this.required = false
    this.formDisabled = false
    this.label = ''
    new AuraController(this)
    // A click from an external <label for> targets the host, not its native control.
    this.addEventListener('click', (event) => {
      if (event.composedPath()[0] !== this) return
      event.stopImmediatePropagation()
      if (!this.unavailable && !event.defaultPrevented) this.field?.click()
    })
  }

  protected get field() {
    return this.renderRoot?.querySelector<HTMLInputElement>('input:checked:enabled') ??
      this.renderRoot?.querySelector<HTMLInputElement | HTMLButtonElement | HTMLTextAreaElement | HTMLSelectElement>(
        'button, input:enabled, select, textarea',
      )
  }
  protected get accessibleLabel() {
    return this.label || this.ariaName || this.labels?.[0]?.textContent?.trim() || undefined
  }
  protected get unavailable() { return this.disabled || this.formDisabled }
  get form() { return this.internals?.form ?? null }
  get labels() { return this.internals?.labels }
  get validity() { return this.internals?.validity }
  get validationMessage() { return this.internals?.validationMessage ?? '' }
  get willValidate() { return this.internals?.willValidate ?? false }
  checkValidity() { return this.internals?.checkValidity?.() ?? true }
  reportValidity() { return this.internals?.reportValidity?.() ?? true }
  setCustomValidity(message: string) {
    this.error = message
    this.syncForm()
  }
  focus(options?: FocusOptions) { this.field?.focus(options) }

  protected get formValue(): string | null { return String(this.value ?? '') }
  protected get stateValue(): string | null { return this.formValue }
  protected get missing() { return this.required && !this.formValue }
  protected restoreValue(state: string | null) { this.value = (state ?? '') as T }
  formDisabledCallback(disabled: boolean) { this.formDisabled = disabled }
  formResetCallback() {
    this.restoreValue(this.initialState)
    this.syncForm()
  }
  formStateRestoreCallback(state: string | File | FormData) {
    if (typeof state === 'string') this.restoreValue(state)
  }
  protected firstUpdated(_changes: PropertyValues) {
    this.initialState = this.stateValue
  }
  protected updated(_changes: PropertyValues) { this.syncForm() }

  protected syncForm() {
    const api = this.internals
    if (!api?.setFormValue) return
    api.setFormValue(this.unavailable ? null : this.formValue, this.stateValue)
    const el = this.field
    if (!this.unavailable && this.error)
      api.setValidity({ customError: true }, this.error, el ?? undefined)
    else if (!this.unavailable && el?.willValidate && !el.validity.valid)
      api.setValidity(el.validity, el.validationMessage, el)
    else if (!this.unavailable && this.missing)
      api.setValidity({ valueMissing: true }, 'Please select an option.', el ?? undefined)
    else api.setValidity({})
  }

  protected emit(type: 'input' | 'change') {
    this.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
  }
  // Native input is usually composed and carries IME data. Forward only events
  // that would otherwise be stopped at the shadow boundary.
  protected forward(event: Event) {
    this.syncForm()
    if (!event.composed) this.emit(event.type as 'input' | 'change')
  }
}

export abstract class CheckableControl extends Control {
  static properties = {
    ...Control.properties,
    checked: { type: Boolean, reflect: true },
  }
  declare checked: boolean

  constructor() {
    super()
    this.checked = false
    this.value = 'on'
  }

  protected get formValue() { return this.checked ? this.value : null }
  protected get stateValue() { return this.checked ? '1' : '0' }
  protected get missing() { return this.required && !this.checked }
  protected restoreValue(state: string | null) { this.checked = state === '1' }
}

export const controlHost = css`
  :host {
    display: inline-flex;
    vertical-align: middle;
    min-width: 0;
    max-width: 100%;
    border-radius: var(--vi-control-r, calc(6px * var(--vi-scale, 1)));
    color: var(--vi-ink, inherit);
    font: 400 var(--vi-ui-text, calc(13px * var(--vi-scale, 1))) var(--vi-font, 'Segoe UI', sans-serif);
    accent-color: var(--vi-accent, #3477eb);
  }
  :host([hidden]) {
    display: none;
  }
  :is(input,textarea,select,button) {
    margin: 0;
    box-sizing: border-box;
    min-width: 0;
    color: inherit;
    font: inherit;
    transition-property: color, background-color, border-color, box-shadow;
    transition-duration: var(--vi-duration, 360ms);
    transition-timing-function: var(--vi-easing, ease);
  }
  :is(input,textarea,select,button):disabled {
    opacity: 0.45;
    cursor: default;
  }
  :focus-visible {
    outline: 2px solid var(--vi-accent, #50baff);
    outline-offset: 2px;
  }
  :host(:user-invalid) :is(input,textarea,select) {
    border-color: #e54b68;
  }
  @media (prefers-reduced-motion: reduce) {
    :is(input,textarea,select,button) { transition: none; }
  }
`

export const controlSurface = css`
  ${controlHost}
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--vi-gap, calc(5px * var(--vi-scale, 1)));
    width: 100%;
    min-width: calc(64px * var(--vi-scale, 1));
    height: var(--vi-action-h, calc(25px * var(--vi-scale, 1)));
    cursor: pointer;
    border-radius: inherit;
    padding: 0 var(--vi-action-pad, calc(8px * var(--vi-scale, 1)));
    border: var(--vi-hair, 0.85px) solid var(--vi-line, color-mix(in srgb, currentColor 16%, transparent));
    background-color: var(--vi-button-bg, var(--vi-tile, color-mix(in srgb, currentColor 7%, transparent)));
    background-image: var(
      --vi-button-sheen,
      linear-gradient(180deg, #ffffff12, transparent 26%, transparent 79%, #0000000d)
    );
    box-shadow: var(--vi-button-shadow, inset 0 1px var(--vi-edge, #ffffff45), inset 0 -1px #0002);
  }
  button:hover:enabled {
    filter: brightness(1.12);
  }
  button:active:enabled {
    filter: brightness(0.89);
  }
  :host([primary]) button,
  :host([variant='solid']) button,
  :host([checked]) button {
    background-color: color-mix(in srgb, var(--vi-accent, #3477eb) 84%, #081830);
    color: white;
    text-shadow: none;
  }
`

export const fieldSurface = css`
  ${controlHost}
  input, select, textarea {
    width: 100%;
    padding: 0 var(--vi-action-pad, calc(8px * var(--vi-scale, 1)));
    height: var(--vi-action-h, calc(25px * var(--vi-scale, 1)));
    border: var(--vi-hair, .85px) solid var(--vi-line, #7d92ac55);
    border-radius: inherit;
    background-color: var(--vi-button-bg, var(--vi-tile, #8090a519));
    box-shadow: var(--vi-button-shadow, inset 0 1px var(--vi-edge, #ffffff45));
  }
  :is(input, select, textarea):enabled:hover {
    border-color: color-mix(in srgb, var(--vi-accent, #3477eb) 55%, transparent);
  }
`
