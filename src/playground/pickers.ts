import { glassMaterials } from '../index'
import { slider, type SliderSpec } from '../core/slider'
import { get, input, select } from './dom'
import { vitraLocale } from './locale'

interface PickerOptions {
  changeColor: (value: string) => void
  showHint: (text: string) => void
  enableGlass: () => void
  clearOverlay: () => void
}

const accents = {
  Blue: '#3477eb',
  Violet: '#804edc',
  Rose: '#b83979',
  Orange: '#b04d1b',
  Teal: '#08786d',
  Sky: '#0085b5',
  Indigo: '#5154c4',
  Red: '#c03140',
  Green: '#32814b',
  Slate: '#596b84',
}

const paneSliders = [
  ['frost', 'Backdrop blur', 0, 60, 0, 'px'],
  ['density', 'Fill opacity', 0, 100, 0, '%'],
  ['sat', 'Saturation', 0, 240, 0, '%'],
  ['mix', 'Tint strength', 0, 80, 0, '%'],
] as const satisfies readonly SliderSpec[]

const recipes = Object.fromEntries(Object.entries(glassMaterials).map(([key, value]) =>
  [key[0].toUpperCase() + key.slice(1), value],
))

export function bindPickers(opts: PickerOptions) {
  const pickers = [
    { trigger: get('#color'), panel: get('#palettePanel') },
    { trigger: get('#finish'), panel: get('#materialsPanel') },
  ]

  function close() {
    for (const { trigger, panel } of pickers) {
      trigger.setAttribute('aria-expanded', 'false')
      panel.hidden = true
    }
  }

  for (const { trigger, panel } of pickers) {
    trigger.onclick = () => {
      const open = panel.hidden
      opts.clearOverlay()
      close()
      if (open) {
        panel.hidden = false
        trigger.setAttribute('aria-expanded', 'true')
      }
    }
  }
  document.addEventListener('pointerdown', (event) => {
    const path = event.composedPath()
    if (!pickers.some(({ trigger, panel }) => path.includes(trigger) || path.includes(panel))) close()
  })
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape') return
      const open = pickers.find(({ panel }) => !panel.hidden)
      if (!open) return
      close()
      open.trigger.focus()
      event.stopImmediatePropagation()
    },
    true,
  )

  const swatches = get('.swatches')
  const custom = input('customColor')
  function syncColor(value: string) {
    custom.value = value
    for (const button of swatches.querySelectorAll('button')) {
      const active = button.dataset.hex === value
      button.setAttribute('aria-pressed', String(active))
      button.textContent = active ? '✓' : ''
    }
  }
  function chooseColor(value: string) {
    close()
    syncColor(value)
    opts.changeColor(value)
  }
  for (const [name, hex] of Object.entries(accents)) {
    const button = document.createElement('button')
    button.title = name
    button.setAttribute('aria-label', name)
    button.dataset.hex = hex
    button.style.setProperty('--swatch', hex)
    button.onclick = () => chooseColor(hex)
    swatches.append(button)
  }
  syncColor(accents.Blue)
  get('#applyColor').onclick = () => chooseColor(custom.value)

  const list = select('materialList')
  const adjustments = get('#adjustments')
  for (const name of Object.keys(recipes)) list.add(new Option(name, name))

  function updatePane() {
    const { body } = document
    const { hue } = recipes[list.value]
    body.dataset.materialName = list.value
    for (const control of adjustments.querySelectorAll('input')) {
      const spec = paneSliders.find(([key]) => key === control.dataset.key)
      if (!spec) continue
      const value = control.value + spec[5]
      const output = control.previousElementSibling
      if (output instanceof HTMLOutputElement) output.value = value
      if (spec[0] === 'mix') {
        body.style.setProperty('--pane', 'color-mix(in srgb,' + hue + ' ' + value + ',var(--base))')
      } else {
        body.style.setProperty('--' + spec[0], value)
      }
    }
  }
  function selectMaterial(name: string, announce = true) {
    if (!Object.hasOwn(recipes, name)) return
    const recipe = recipes[name]
    if (announce) opts.showHint(name + ' · Applied to all windows. Drag one over the colored bars.')
    opts.enableGlass()
    list.value = name
    adjustments.innerHTML = paneSliders.map((spec) => slider(spec, recipe[spec[0]])).join('')
    vitraLocale.localize(adjustments)
    updatePane()
  }
  list.onchange = () => selectMaterial(list.value)
  adjustments.oninput = () => {
    opts.enableGlass()
    updatePane()
  }
  get('#resetMaterial').onclick = () => selectMaterial('Panel')
  selectMaterial('Panel', false)
  return { close, selectMaterial }
}
