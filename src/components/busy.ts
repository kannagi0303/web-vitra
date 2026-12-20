import { css } from 'lit'

export const busyStyle = css`
  [part='spinner'] {
    display: inline-block;
    flex: none;
    width: var(--vi-spinner-size, 1em);
    height: var(--vi-spinner-size, 1em);
    border-radius: 50%;
    background: repeating-conic-gradient(currentColor 0 13deg, transparent 13deg 30deg);
    mask-image: radial-gradient(circle, transparent 34%, black 39%),
      conic-gradient(transparent 0%, black 88%);
    mask-composite: intersect;
    animation: spin 900ms steps(12) infinite;
    animation-duration: var(--_vi-reduced-duration, 900ms);
  }
  @keyframes spin { to { transform:rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) {
    [part='spinner'] { animation: none; }
  }
`
