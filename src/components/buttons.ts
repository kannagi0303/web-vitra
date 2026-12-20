import { css } from 'lit'
import { defineElement } from '../core/define.js'
import { VitraButton } from './button.js'

const square = css`
  :host { flex: none; }
  button, :host([variant='compact']) button {
    aspect-ratio: 1;
    width: auto;
    min-width: 0;
    padding: 0;
  }
`

export class VitraIconButton extends VitraButton {
  static styles = [...VitraButton.styles, square]
}

export class VitraRoundButton extends VitraButton {
  static styles = [...VitraButton.styles, square, css`:host { border-radius: 50%; }`]
}

defineElement('vi-icon-button', VitraIconButton)
defineElement('vi-round-button', VitraRoundButton)
declare global {
  interface HTMLElementTagNameMap {
    'vi-icon-button': VitraIconButton
    'vi-round-button': VitraRoundButton
  }
}
