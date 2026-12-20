import { css } from 'lit'

export const chromeStyles = css`
  :host([data-framed]) {
    position: absolute;
    width: min(420px, 100%);
    max-width: 100%;
    max-height: 100%;
    margin: 0;
  }
  :host([data-framed]:focus-visible) { outline: 2px solid var(--vi-accent, #3477eb) }
  header {
    display: flex;
    align-items: center;
    height: var(--vi-caption-h, 36px);
    background: var(--vi-tile, #ffffff10);
    border-bottom: 1px solid var(--vi-line, #ffffff29);
    padding-left: 14px;
    font-weight: 600;
    flex: none;
    touch-action: none;
    user-select: none;
  }
  :host([draggable]:not([data-maximized])) header { cursor: move }
  strong { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
  button {
    border: 0;
    background: none;
    width: 40px;
    height: 100%;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  button:hover { background: var(--vi-line, #fff2) }
  button.close:hover { background: #d73850; color: white }
  section { padding: var(--vi-window-padding, 16px); min-height: 0; overflow: auto; flex: 1 1 auto }
  i { position: absolute; touch-action: none; z-index: 2 }
  i[data-edge=n], i[data-edge=s] { inset-inline: 10px; height: 5px }
  i[data-edge=w], i[data-edge=e] { inset-block: 10px; width: 5px }
  i[data-edge^=n] { top: 0 }
  i[data-edge^=s] { bottom: 0 }
  i[data-edge$=e] { right: 0 }
  i[data-edge$=w] { left: 0 }
  i.corner { width: 11px; height: 11px }
  @media (pointer: coarse) {
    i.corner { width: 18px; height: 18px }
    i[data-edge=n], i[data-edge=s] { height: 8px }
    i[data-edge=w], i[data-edge=e] { width: 8px }
  }
`
