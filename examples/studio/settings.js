import { effects, glassMaterials } from '../../dist/lib/index.js'

const choice = (key, label, values, type = 'select') => ({ key, label, values, type })
const range = (key, label, min, max, step = 1, unit = '') => ({ key, label, min, max, step, unit, type: 'slider' })
const toggle = (key, label) => ({ key, label, type: 'toggle' })
const color = (key, label) => ({ key, label, type: 'color-picker' })

export function material(name) {
  const { frost, density, sat } = glassMaterials[name]
  return { material: name, blur: frost, density, saturation: sat }
}

export const tools = {
  glass: {
    title: 'Glass',
    tip: 'Drag the title bar. Watch the ribbons bend at the edges of the card.',
    defaults: {
      ...material('panel'), refraction: .8, thickness: 12, radius: 24, zoom: 1,
      bezel: 12, shine: .45, stroke: 1, shadow: 6, angle: 225, tint: 0, ambient: .1,
    },
    fields: [
      choice('material', 'Material', Object.keys(glassMaterials), 'segmented'),
      range('blur', 'Blur', 0, 25, .5, 'px'),
      range('density', 'Fill opacity', 0, 100, 1, '%'),
      range('refraction', 'Refraction', 0, 1, .01),
      range('thickness', 'Edge thickness', 0, 40, 1, 'px'),
      range('radius', 'Corner radius', 0, 72, 1, 'px'),
      range('zoom', 'Zoom', 1, 2.5, .01, '×'),
    ],
    extra: [
      range('bezel', 'Bevel width', 1, 60, 1, 'px'),
      range('saturation', 'Saturation', 0, 250, 1, '%'),
      range('tint', 'Accent tint', 0, 1, .01),
      range('ambient', 'Ambient light', 0, 2, .05),
      range('angle', 'Lighting angle', 0, 360, 1, '°'),
      range('shine', 'Highlight', 0, 1, .01),
      range('stroke', 'Highlight width', 0, 5, .1, 'px'),
      range('shadow', 'Inner shadow', 0, 30, 1, 'px'),
    ],
  },
  aura: {
    title: 'Aura',
    tip: 'Move the pointer near the card, switch, or buttons to light up their edges.',
    defaults: { disabled: false, color: '#85e8f8', intensity: 1, reach: 120, falloff: .5, smoothing: 18, response: 90 },
    fields: [
      toggle('disabled', 'Disable light'),
      color('color', 'Light color'),
      range('intensity', 'Intensity', 0, 1.8, .01),
      range('reach', 'Reach', 1, 300, 1, 'px'),
      range('falloff', 'Falloff', .1, 1, .01),
      range('smoothing', 'Pointer smoothing', 0, 100, 1, 'ms'),
      range('response', 'Fade time', 0, 450, 5, 'ms'),
    ],
  },
  motion: {
    title: 'Motion',
    tip: 'Switch themes with an effect, or replay the animation that brings the card into view.',
    defaults: { effect: 'glass-wave', playback: 'cascade', direction: 'left', speed: 1,
      organic: true, layerInterval: 145, opening: 'light-trail' },
    fields: [
      choice('effect', 'Effect', effects.map(effect => effect.id)),
      choice('playback', 'Playback', ['full-screen', 'cascade', 'simultaneous', 'ripple']),
      choice('direction', 'Direction', ['left', 'right', 'up', 'down']),
      range('layerInterval', 'Layer interval', 0, 500, 5, 'ms'),
      range('speed', 'Speed', .25, 2, .05, '×'),
      toggle('organic', 'Organic variation'),
      { type: 'action', label: 'Play transition', key: 'play' },
      choice('opening', 'Entrance', ['light-trail', 'spring-flip', 'scale', 'translate', 'fade']),
      { type: 'action', label: 'Replay entrance', key: 'open' },
    ],
  },
  theme: {
    title: 'Theme',
    tip: 'Change the scale to resize the controls. Only the preview changes.',
    defaults: { mode: 'dark', surface: 'glass', accent: '#496bea', scale: 1.1, motion: 'auto' },
    fields: [
      choice('mode', 'Color scheme', ['auto', 'light', 'dark'], 'segmented'),
      choice('surface', 'Surface', ['glass', 'flat'], 'segmented'),
      color('accent', 'Accent'),
      range('scale', 'Interface scale', .85, 1.4, .05, '×'),
      choice('motion', 'Motion', ['auto', 'reduce'], 'segmented'),
    ],
  },
}

const swatches = ['#337be9', '#745bc6', '#c74679', '#c15627', '#138273']
const title = value => value.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase())

function node(tag, parent, className = '', label = '') {
  const el = document.createElement(tag)
  if (className) el.className = className
  el.textContent = label
  parent.append(el)
  return el
}

export function inspector(parent, tool, values, change) {
  const refresh = []
  parent.replaceChildren()

  function add(host, field) {
    const { key, label, type, unit } = field
    if (type === 'action') {
      const action = node('vi-button', host, '', label)
      action.primary = key === 'play'
      action.icon = 'play'
      action.onclick = () => change(key, action)
      return
    }
    const wide = ['slider', 'segmented', 'color-picker'].includes(type)
    const row = node('div', host, 'setting' + (type === 'segmented' ? ' wide' : ''))
    const line = node('div', row, 'line')
    node('span', line, '', label)
    const readout = type === 'slider' || type === 'color-picker' ? node('output', line) : null
    const palette = type === 'color-picker' ? node('div', row, 'line') : null
    const marks = []
    if (palette) {
      const group = node('div', palette, 'swatches')
      for (const color of swatches) {
        const mark = node('button', group)
        mark.style.setProperty('--swatch', color)
        mark.setAttribute('aria-label', label + ' ' + color)
        mark.onclick = () => change(key, color)
        marks.push({ color, mark })
      }
    }
    const input = node('vi-' + type, palette ?? (wide ? row : line))
    input.label = label
    if (field.values) {
      for (const value of field.values) input.append(new Option(title(value), value))
    }
    if (type === 'slider') Object.assign(input, { min: field.min, max: field.max, step: field.step })
    const property = type === 'toggle' ? 'checked' : 'value'
    input.addEventListener(type === 'slider' || palette ? 'input' : 'change', () => change(key, input[property]))
    refresh.push(() => {
      const value = values[key]
      if (input[property] !== value) input[property] = value
      if (readout) readout.textContent = typeof value === 'number' ? value + unit : value.toUpperCase()
      for (const { mark, color } of marks) mark.setAttribute('aria-pressed', String(color === value))
      if (key === 'layerInterval') input.disabled = values.playback !== 'cascade'
      if (key === 'direction') input.disabled = ['radial-reveal', 'ink-spread', 'soft-fade'].includes(values.effect)
    })
  }
  for (const field of tool.fields) add(parent, field)
  if (tool.extra) {
    const details = node('details', parent, 'wide')
    node('summary', details, '', 'Light and color')
    const group = node('div', details)
    for (const field of tool.extra) add(group, field)
  }
  return () => refresh.forEach(sync => sync())
}
