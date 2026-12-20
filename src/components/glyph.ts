import { html, type TemplateResult } from 'lit'

// SVG path data is bound as an attribute, never interpreted as markup.
const paths = {
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  check: 'm4 12 5 5L20 6',
  'chevron-down': 'm5 9 7 7 7-7',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  close: 'M5 5l14 14M19 5 5 19',
  settings: 'M3 6h7m5 0h6M3 18h3m5 0h10M15 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM11 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  'arrow-right': 'M4 12h16m-7-7 7 7-7 7',
  star: 'm12 2 3.1 6.5L22 9.6l-5 5 1.2 7L12 18.2l-6.2 3.4 1.2-7-5-5 6.9-1.1Z',
  play: 'm6 3 14 9-14 9Z',
  pause: 'M8 4v16M16 4v16',
  heart: 'M12 21C7 17 2 13 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2c0 5-5 9-10 13Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon: 'M20.5 14A9 9 0 1 1 10 3.5 8.2 8.2 0 0 0 20.5 14Z',
}

export type VitraIconName = keyof typeof paths

export function glyph(name: VitraIconName): TemplateResult | null {
  if (!Object.hasOwn(paths, name)) return null
  return html`<svg part="icon" viewBox="0 0 24 24" width="1.12em" height="1.12em" fill="none"
    stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d=${paths[name]}></path>
  </svg>`
}
