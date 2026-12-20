import { css, unsafeCSS } from 'lit'

/** The same four recipes drive the desktop picker and standalone surfaces. */
export const glassMaterials = {
  panel: { frost: 3, density: 65, sat: 125, mix: 0, hue: '#739ad0' },
  crystal: { frost: 0, density: 47, sat: 115, mix: 8, hue: '#78dfef' },
  frost: { frost: 10, density: 69, sat: 98, mix: 12, hue: '#bfdbff' },
  dusk: { frost: 6, density: 71, sat: 110, mix: 30, hue: '#79499f' },
} as const

export type GlassMaterial = keyof typeof glassMaterials

const presets = Object.entries(glassMaterials).map(([name, recipe]) => `
  :host([material="${name}" i]) {
    --vi-frost: ${recipe.frost}px;
    --vi-density: ${recipe.density}%;
    --vi-sat: ${recipe.sat}%;
    --vi-pane: color-mix(in srgb, ${recipe.hue} ${recipe.mix}%, var(--vi-base, light-dark(#deebff, #070f20)));
    --vi-soft: light-dark(#344761, #dce5f4);
    --vi-tile: light-dark(#ffffff70, #111c3445);
  }
`).join('')

// Only the static preset table is interpolated into this stylesheet.
export const glassStyles = css`
  ${unsafeCSS(presets)}
  :host([material="crystal" i]) {
    --vi-soft: light-dark(#172e47, #edf6ff);
    border-color: light-dark(#23385359, #effaff6b);
    box-shadow: var(--vi-window-shadow, 0 8px 24px #05173340, 0 1px 4px #07152938);
    text-shadow: 0 1px 3px light-dark(#fff9, #031026aa);
  }
  :host([material="dusk" i]) {
    --vi-ink: light-dark(#241935, #fffaff);
    --vi-soft: light-dark(#402953, #ebddff);
    --vi-tile: light-dark(#fff9, #21153961);
    --vi-line: light-dark(#3c22503d, #f1ddff47);
  }
`
