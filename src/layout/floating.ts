import { css } from 'lit'

export const floating = css`
  :host { font: var(--vi-ui-text, 14px) var(--vi-font, system-ui); color: var(--vi-ink, inherit) }
  :host([hidden]), [hidden] { display: none !important }
  [part=surface] {
    position: fixed;
    z-index: 1000;
    inset: auto;
    box-sizing: border-box;
    width: max-content;
    max-width: min(420px, 100vw - 16px);
    max-height: calc(100dvh - 16px);
    margin: 0;
    padding: 12px;
    overflow: auto;
    overscroll-behavior: contain;
    background: var(--vi-window-bg, var(--vi-panel, light-dark(#f7fbff, #101929)));
    backdrop-filter: var(--vi-window-filter, blur(16px) saturate(125%));
    color: inherit;
    font: inherit;
    border: 1px solid var(--vi-line, #889abd55);
    border-radius: var(--vi-control-r, 8px);
    box-shadow: 0 8px 32px #06133730, inset 0 1px var(--vi-edge, #ffffff28);
  }
`
