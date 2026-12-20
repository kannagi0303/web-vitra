import { css, html, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'
import { CheckableControl, controlSurface } from './control.js'

export class VitraToggle extends CheckableControl {
  static styles = [
    controlSurface,
    css`
      :host {
        flex: none;
        align-items: center;
        gap: var(--vi-gap, 5px);
        border-radius: calc(10px * var(--vi-scale, 1));
      }
      button {
        min-width: 0;
        width: calc(36px * var(--vi-scale, 1));
        height: calc(20px * var(--vi-scale, 1));
        padding: calc(1px * var(--vi-scale, 1));
        justify-content: flex-start;
        background-color: #556276;
      }
      button::before {
        content: '';
        flex: none;
        width: calc(16px * var(--vi-scale, 1));
        height: calc(16px * var(--vi-scale, 1));
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 5px #0005;
        transition: transform calc(var(--vi-duration, 360ms) * 5 / 9) var(--vi-easing, ease);
      }
      :host([checked]) button::before {
        transform: translateX(100%);
      }
      :host([checked]:dir(rtl)) button::before {
        transform: translateX(-100%);
      }
      @media (prefers-reduced-motion: reduce) {
        button::before {
          transition: none;
        }
      }
    `,
  ]

  private toggle() {
    if (this.unavailable) return
    this.checked = !this.checked
    this.syncForm()
    this.emit('input')
    this.emit('change')
  }

  render(): TemplateResult {
    return html`<button
      type="button"
      class="toggle"
      part="button"
      aria-label=${this.accessibleLabel || this.textContent?.trim() || 'Toggle'}
      ?disabled=${this.unavailable}
      aria-pressed=${String(this.checked)}
      @click=${this.toggle}
    ></button><slot></slot>`
  }
}

defineElement('vi-toggle', VitraToggle)
declare global {
  interface HTMLElementTagNameMap {
    'vi-toggle': VitraToggle
  }
}
