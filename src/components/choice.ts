import { css, html, type PropertyValues, type TemplateResult } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import { defineElement } from '../core/define.js'
import { CheckableControl, controlHost } from './control.js'

abstract class Choice extends CheckableControl {
  protected abstract kind: 'checkbox' | 'radio'

  static styles = [
    controlHost,
    css`
      label {
        display: inline-flex;
        align-items: center;
        gap: calc(6px * var(--vi-scale, 1));
        cursor: pointer;
      }
      label:has(:disabled) { cursor: default; color: var(--vi-soft, currentColor); }
      input {
        flex: none;
        appearance: none;
        width: calc(16px * var(--vi-scale, 1));
        aspect-ratio: 1;
        border-radius: calc(4px * var(--vi-scale, 1));
        border: var(--vi-hair, .85px) solid var(--vi-soft, #8090a5);
        background: var(--vi-button-bg, var(--vi-tile, #8090a519));
        box-shadow: var(--vi-button-shadow, inset 0 1px var(--vi-edge, #ffffff45));
        cursor: inherit;
        display: grid;
        grid-template: 1fr / 1fr;
        place-items: center;
      }
      label:hover input:enabled { border-color: var(--vi-accent, #3477eb); filter: brightness(1.12); }
      label:active input:enabled { filter: brightness(.89); }
      input:checked {
        border-color: var(--vi-line, transparent);
        background-color: color-mix(in srgb, var(--vi-accent, #3477eb) 84%, #081830);
      }
      input[type='checkbox']:checked::before {
        content: '';
        width: 50%;
        height: 25%;
        border-left: 1.6px solid white;
        border-bottom: 1.6px solid white;
        transform: translateY(-15%) rotate(-45deg);
      }
      input[type='radio'] { border-radius: 50%; }
      input[type='radio']:checked::before {
        content: '';
        width: 51%;
        aspect-ratio: 1;
        border-radius: 50%;
        background: white;
      }
      @media (forced-colors: active) {
        input { appearance: auto; }
        input:checked::before { display: none; }
      }
    `,
  ]
  protected choose(event: Event) {
    this.checked = (event.currentTarget as HTMLInputElement).checked
    this.forward(event)
  }
  protected navigate(_event: KeyboardEvent) {}

  render(): TemplateResult {
    return html`<label part="label">
      <input part="input" type=${this.kind}
        aria-label=${ifDefined(this.accessibleLabel)}
        ?disabled=${this.unavailable} ?required=${this.required && this.kind === 'checkbox'}
        .checked=${this.checked} .value=${this.value}
        @input=${this.choose} @change=${this.forward} @keydown=${this.navigate}>
      <slot></slot>
    </label>`
  }
}

export class VitraCheckbox extends Choice {
  protected kind = 'checkbox' as const
}

// Native radios in separate shadow roots cannot group each other. Match the
// native boundary (tree, owning form, non-empty name) and expose one tab stop.
export class VitraRadio extends Choice {
  protected kind = 'radio' as const
  private lastPeer?: WeakRef<VitraRadio>
  private needsSelection = false

  private group(): VitraRadio[] {
    if (!this.name || !this.isConnected) return [this]
    const root = this.getRootNode() as Document | ShadowRoot
    return Array.from(root.querySelectorAll('vi-radio')).filter(
      (r) => r instanceof VitraRadio && r.name === this.name && r.form === this.form,
    )
  }
  private refreshGroup(enforce: boolean) {
    const group = this.group()
    const peer = group.find((r) => r !== this)
    this.lastPeer = peer && new WeakRef(peer)
    if (enforce && this.checked) {
      for (const radio of group) {
        if (radio !== this) radio.checked = false
      }
    }
    const enabled = group.filter((r) => !r.unavailable)
    const active = enabled.find((r) => r.checked) ?? enabled[0]
    const missing = group.some((r) => r.required) && !group.some((r) => r.checked)
    for (const radio of group) {
      radio.needsSelection = missing
      const input = radio.field
      if (input instanceof HTMLInputElement) {
        input.checked = radio.checked
        input.tabIndex = radio === active ? 0 : -1
      }
      radio.syncForm()
    }
  }
  protected get missing() { return this.needsSelection }
  protected updated(changes: PropertyValues) {
    const previous = this.lastPeer
    this.refreshGroup(changes.has('checked') || changes.has('name'))
    if (changes.has('name')) previous?.deref()?.requestUpdate()
  }
  connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.requestUpdate()
  }
  disconnectedCallback() {
    super.disconnectedCallback()
    this.lastPeer?.deref()?.requestUpdate()
    this.lastPeer = undefined
  }
  formAssociatedCallback() { this.requestUpdate() }
  protected choose(event: Event) {
    this.checked = true
    this.refreshGroup(true)
    this.forward(event)
  }
  protected navigate(event: KeyboardEvent) {
    const keys = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']
    const i = keys.indexOf(event.key)
    if (i < 0 || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    const enabled = this.group().filter((r) => !r.unavailable)
    if (!enabled.length) return
    const direction = i % 2 === 0 && this.matches(':dir(rtl)') ? -1 : 1
    const step = (i < 2 ? -1 : 1) * direction
    const target = enabled[(enabled.indexOf(this) + step + enabled.length) % enabled.length]
    target.focus()
    target.field?.click()
  }
}

defineElement('vi-checkbox', VitraCheckbox)
defineElement('vi-radio', VitraRadio)
declare global {
  interface HTMLElementTagNameMap {
    'vi-checkbox': VitraCheckbox
    'vi-radio': VitraRadio
  }
}
