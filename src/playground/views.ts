import { html, render, type TemplateResult } from 'lit'
import { unsafeHTML } from 'lit/directives/unsafe-html.js'
import { appColor, appIcon, icon, logo } from './art'
import { colors } from '../core/palette'
import { vitraLocale } from './locale'
import { homepage, version } from '../../package.json'

export const apps = ['Buttons', 'Selection', 'Fields', 'Materials', 'Windows', 'Lens', 'About'] as const
export const appTips = {
  Buttons: 'Try a button, then switch between Glass and Flat.',
  Selection: 'Toggle Aura Light to see the desktop glow change.',
  Fields: 'Drag the slider to update the progress bar.',
  Materials: 'Choose a material to change all open windows.',
  Windows: 'Open another app and drag the title bars to overlap the windows.',
  Lens: 'Drag the lens across the chart or use the arrow keys.',
  About: 'Open the project on GitHub or read the MIT License.',
}
const licenseUrl = import.meta.env.DEV ? './LICENSE-MIT' : './lib/LICENSE.txt'

const row = (label: string, content: TemplateResult) =>
  html`<div class="row"><span>${label}</span>${content}</div>`
const toggle = html`<vi-toggle checked label="Toggle"></vi-toggle>`
const checkbox = html`<vi-checkbox checked>Enabled</vi-checkbox>`
const range = (n: number) =>
  html`<vi-slider value=${n} aria-label="Intensity"></vi-slider><output>${n}%</output>`
const preview = (name: string, i: number) =>
  row(
    name,
    html`<vi-button data-material=${name}
  style=${'width:60%;--vi-button-sheen:linear-gradient(125deg,' + colors[i] + '66,' + colors[(i + 2) % colors.length] + '33)'}>Preview</vi-button>`,
  )

function content(name: (typeof apps)[number]) {
  switch (name) {
    case 'Buttons':
      return [
        row('Appearance', html`
          <vi-button icon="search" primary>Primary</vi-button><vi-button>Secondary</vi-button>
          <vi-button variant="compact">Compact</vi-button><vi-button variant="surface">Surface</vi-button>
          <vi-button variant="solid">Solid</vi-button>`),
        row('Task state', html`
          <vi-button state="ready" data-task="start">Ready</vi-button>
          <vi-button state="disabled">Disabled</vi-button>
          <vi-button state="loading">Loading</vi-button>
          <vi-button state="cancel" data-task="cancel">Cancel</vi-button>`),
        row('Icon & round', html`
          <vi-tooltip text="Apply"><vi-icon-button icon="check" primary aria-label="Apply"></vi-icon-button></vi-tooltip>
          <vi-round-button>A</vi-round-button><vi-round-button primary>B</vi-round-button>
          <vi-round-button variant="surface">C</vi-round-button>
          <vi-dropdown><vi-button slot="trigger">Menu <vi-icon name="chevron-down"></vi-icon></vi-button>
            <vi-menu><button data-act="replay">Replay</button><button data-act="glass">Glass / Flat</button></vi-menu>
          </vi-dropdown>`),
        row('Scale', html`${[0.85, 1, 1.25].map(scale => html`<vi-button
          style=${'--vi-scale:'+scale+';--vi-action-h:'+25*scale+'px;--vi-action-pad:'+8*scale+'px;--vi-ui-text:'+13*scale+'px'}>${scale * 100}%</vi-button>`)}`),
        row('Selection', html`${toggle}${checkbox}`),
        row('Intensity', range(64)),
        row('Actions', html`<vi-button>Cancel</vi-button><vi-button primary>Apply</vi-button>`),
      ]
    case 'Selection':
      return [
        row('Aura Light', toggle),
        row('Notifications', html`<vi-checkbox>Disabled</vi-checkbox>${checkbox}`),
        row('Options', html`<vi-radio name="size" checked value="small">Small</vi-radio>
          <vi-radio name="size" value="medium">Medium</vi-radio><vi-radio name="size" value="large">Large</vi-radio>`),
        row('Alignment', html`<vi-segmented value="center" aria-label="Alignment">
          <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
        </vi-segmented>`),
        row(
          'Size',
          html`<vi-select aria-label="Size" value="medium"><option value="medium">Medium</option><option value="small">Small</option><option value="large">Large</option></vi-select>`,
        ),
      ]
    case 'Fields':
      return [
        row('Name', html`<vi-input aria-label="Name" value="Vitra"></vi-input>`),
        row('Notes', html`<vi-textarea aria-label="Notes" rows="2"></vi-textarea>`),
        row('Color', html`<vi-color-picker aria-label="Color" value="#558dfd"></vi-color-picker>`),
        row('Opacity', range(72)),
        row('Progress', html`<vi-spinner aria-label="Loading"></vi-spinner><vi-progress aria-label="Progress" max="100" value="72"></vi-progress>`),
      ]
    case 'Materials':
      return ['Panel', 'Crystal', 'Frost', 'Dusk'].map(preview)
    case 'Windows':
      return [
        row(
          'Window',
          html`<vi-button data-act="max">Maximize</vi-button><vi-button data-act="min">Minimize</vi-button>`,
        ),
        row('Surface', html`<vi-button data-act="glass">Glass / Flat</vi-button>`),
        row('Animation', html`<vi-button data-act="replay">Replay</vi-button>`),
      ]
    case 'Lens':
      return html`<canvas id="lens" width="960" height="480" tabindex="0" aria-label="Move the lens by dragging or using arrow keys"></canvas><div class="lens-controls"></div><button id="resetLens">Reset lens</button>`
    case 'About':
      return html`<div class="about">
 <h2>${unsafeHTML(logo())}Web Vitra</h2>
 <small>v${version} · Web Components</small>
 <p>Glass, light and motion for the web.</p>
 <p>Reusable web components built with TypeScript and Lit.</p>
 <a href=${homepage} target="_blank" rel="noopener">View on GitHub</a>
 <a href=${licenseUrl} target="_blank" rel="noopener">MIT License</a>
 <p><a href="./examples/">Examples</a> <a href="./examples/studio/">Vitra Studio</a></p>
 <p>© 2026 Kannagi</p>
</div>`
  }
}

export function makeWindow(id: number) {
  const name = apps[id]
  const el = document.createElement('vi-window')
  el.className = 'glass app-window'
  el.hidden = true
  el.setAttribute('draggable', 'true')
  el.resizable = el.minimizable = el.maximizable = true
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-label', name)
  // Only the local, constant SVG icon paths are inserted as raw markup.
  render(
    html`
    <div class="bar" slot="titlebar">
      <div class="appicon" style=${'--c:' + appColor(id)}>${unsafeHTML(appIcon(id))}</div>
      <strong>${name}</strong>
      <button title="Minimize" data-command="min">${unsafeHTML(icon('minus'))}</button>
      <button title="Maximize / Restore" data-command="max">${unsafeHTML(icon('square'))}</button>
      <button title="Close" data-command="close">${unsafeHTML(icon('close'))}</button>
    </div>
    <main>
      ${name === 'About' ? null : html`<h2>${name}</h2><div class="sub">${name === 'Lens' ? 'Drag the glass frame or use the arrow keys.' : 'Vitra  /  Interactive preview'}</div>`}
      ${content(name)}
    </main>
  `,
    el,
  )
  vitraLocale.localize(el)
  for (const toggle of el.querySelectorAll('vi-toggle')) toggle.label = vitraLocale.label('Toggle')
  return el
}
