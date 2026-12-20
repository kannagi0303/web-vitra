import { get } from './dom'
import { colors } from '../core/palette'
const paths: Record<string, string> = {
  lens: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M8 12q0-4 4-4M2 12h3m14 0h3',
  moon: 'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  layers: 'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  star: 'M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4ZM19 2v6m-3-3h6',
  minus: 'M5 12h14',
  square: 'M5 5h14v14H5Z',
  close: 'M6 6l12 12M6 18 18 6',
  replay: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  buttons: 'M10 13 7 6l14 6-6 2-2 6ZM4 3l1 1M2 9h2M11 2v2',
  selection: 'M8 6h8a6 6 0 1 1 0 12H8A6 6 0 1 1 8 6M16 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6',
  fields: 'M3 5h18v14H3ZM8 8v8m-2-8h4m-4 8h4m3-4h5',
  windows: 'M3 4h14v12H3ZM3 8h14M7 20h14V9',
}
export const icon = (k: string) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[k] + '"/></svg>'
export function initArt() {
  get('.mark').innerHTML = colors
    .map((c, i) => '<i style="background:' + c + ';height:' + [12, 19, 24, 19, 12][i] + 'px"></i>')
    .join('')
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach((b) => (b.innerHTML = icon(b.dataset.icon!)))
  get('#theme').innerHTML = icon('moon')
  get('#art').innerHTML = colors
    .map((c, i) => {
      const x = 40 + i * 148,
        h = [350, 530, 705, 530, 350][i],
        y = (740 - h) / 2
      return (
        '<defs><linearGradient id="c' +
        i +
        '" x2="1" y2=".25"><stop stop-color="white" stop-opacity=".8"/><stop offset=".025" stop-color="' +
        c +
        '" stop-opacity=".9"/><stop offset=".19" stop-color="' +
        c +
        '" stop-opacity=".35"/><stop offset=".54" stop-color="' +
        c +
        '" stop-opacity=".07"/><stop offset=".9" stop-color="' +
        c +
        '" stop-opacity=".52"/><stop offset="1" stop-color="white" stop-opacity=".65"/></linearGradient></defs><g style="--i:' +
        i +
        '"><rect x="' +
        x +
        '" y="' +
        y +
        '" width="124" height="' +
        h +
        '" rx="62" fill="' +
        c +
        '" opacity=".34" style="filter:blur(38px)"/><rect x="' +
        x +
        '" y="' +
        y +
        '" width="124" height="' +
        h +
        '" rx="62" fill="url(#c' +
        i +
        ')" stroke="#ffffff55"/><path d="M' +
        (x + 5) +
        ' ' +
        (y + 100) +
        'v-34q0-56 56-60" stroke="white" stroke-width="3" opacity=".65"/></g>'
      )
    })
    .join('')
  get('#welcome h1').prepend(get('.brand .mark').cloneNode(true))
}
export const logo = () => get('.brand .mark').outerHTML
export const appIcon = (i: number) =>
  i === 6 ? logo() : icon(['buttons', 'selection', 'fields', 'layers', 'windows', 'lens'][i])
export const appColor = (i: number) => (i === 6 ? '#142136' : colors[(i + 1) % 5])
