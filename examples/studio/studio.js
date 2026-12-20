import { animateOpening, transition } from '../../dist/lib/index.js'
import { inspector, material, tools } from './settings.js'
import { updateExport } from './export.js'

const $ = selector => document.querySelector(selector)
const scene = $('#scene')
const sample = $('#sample')
const aura = $('vi-aura')
const state = Object.fromEntries(Object.entries(tools).map(([key, tool]) => [key, { ...tool.defaults }]))
const art = [
  ['Tidal', 'M-120 445 C150 465 205 -90 457 221 S730 541 1000 -110'],
  ['Slipstream', 'M-120 50 C215 340 310 514 510 244 S738 35 1040 410'],
  ['Horizon', 'M-120 460 Q280 320 402 221 T980 190'],
  ['Undertow', 'M-120 160 C85 710 277 -35 575 202 S888 400 990 0'],
]
const spectrum = ['#47d7c2', '#57aefc', '#a38cff', '#f07eb9', '#ffac62']
let artwork = 0

function paint() {
  const [name, path] = art[artwork]
  $('#name').textContent = name
  $('#number').textContent = 'Wallpaper 0' + (artwork + 1)
  $('#palette').innerHTML = spectrum.map(c => `<i style="background:${c}"></i>`).join('')
  // Each curve has a tinted body, a hairline rim and a fine inner reflection.
  $('#art').innerHTML = spectrum.map((color, i) => `
    <linearGradient id="r${i}" x1="0%" x2="95%" y1="70%" y2="20%">
      <stop stop-color="${color}" stop-opacity=".35"/>
      <stop offset=".28" stop-color="${color}" stop-opacity=".95"/>
      <stop offset=".58" stop-color="${color}" stop-opacity=".35"/>
      <stop offset=".82" stop-color="${color}"/>
      <stop offset="1" stop-color="${color}" stop-opacity=".5"/>
    </linearGradient>
    <g fill="none" transform="translate(${(i - 2) * 25} ${(i - 2) * 66})">
      <path d="${path}" stroke="url(#r${i})" stroke-width="48"/>
      <path d="${path}" stroke="#fff8" stroke-width="1.5" transform="translate(0 -23)"/>
      <path d="${path}" stroke="#fff4" stroke-width="5" transform="translate(0 -18)"/>
    </g>`).join('')
}
$('#next').onclick = () => {
  artwork = (artwork + 1) % art.length
  paint()
}
$('#showGrid').onchange = event => $('#grid').hidden = !event.target.checked
$('#hue').oninput = event => {
  $('#palette').style.filter = $('#art').style.filter = `hue-rotate(${event.target.value}deg)`
}
paint()

// Keep the title reachable, even when the preview is narrower than the card.
const grip = $('.move')
const position = { x: 0, y: 0 }
let pointer
function place(x, y) {
  const dx = Math.max(0, (scene.clientWidth - sample.offsetWidth) / 2 - 8)
  const dy = Math.max(0, (scene.clientHeight - sample.offsetHeight) / 2 - 8)
  position.x = Math.min(dx, Math.max(-dx, x))
  position.y = Math.min(dy, Math.max(y, Math.min(0, 46 - dy)))
  sample.style.left = position.x + 'px'
  sample.style.top = position.y + 'px'
}
grip.onpointerdown = event => {
  if (event.button !== 0 || pointer) return
  stop()
  grip.setPointerCapture(event.pointerId)
  pointer = { id: event.pointerId, dx: event.clientX - position.x, dy: event.clientY - position.y }
}
grip.onpointermove = event => {
  if (event.pointerId === pointer?.id) place(event.clientX - pointer.dx, event.clientY - pointer.dy)
}
grip.onlostpointercapture = () => { pointer = undefined }
grip.onkeydown = event => {
  const delta = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[event.key]
  if (!delta) return
  event.preventDefault()
  stop()
  place(position.x + delta[0], position.y + delta[1])
}
const resize = new ResizeObserver(() => place(position.x, position.y))
resize.observe(scene)
resize.observe(sample)

let current
let sync
let playing
const scheme = matchMedia('(prefers-color-scheme: dark)')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const dark = () => state.theme.mode === 'dark' || (state.theme.mode === 'auto' && scheme.matches)

function render() {
  for (const [key, el] of [['theme', scene], ['aura', aura], ['glass', sample]]) {
    for (const [name, value] of Object.entries(state[key])) {
      if (typeof value === 'boolean') el.toggleAttribute(name, value)
      else if (el.getAttribute(name) !== String(value)) el.setAttribute(name, value)
    }
  }
  $('#switch span').textContent = dark() ? 'Light' : 'Dark'
  $('#switch vi-icon').name = dark() ? 'sun' : 'moon'
  const quiet = reduced.matches || state.theme.motion === 'reduce'
  $('#tip').textContent = current === 'motion' && quiet
    ? 'Reduced motion is on. Changes apply immediately.'
    : current === 'glass' && state.theme.surface === 'flat'
      ? 'The Theme surface is flat. Switch to Glass there to see refraction.'
      : tools[current].tip
  sync()
  updateExport(state)
}
scheme.onchange = reduced.onchange = render

function stop() {
  playing?.cancel()
}
function play() {
  stop()
  const { opening, ...motion } = state.motion
  playing = transition(scene, {
    ...motion,
    origin: $('#switch'),
    update() {
      state.theme.mode = dark() ? 'light' : 'dark'
      render()
    },
  })
}
$('#switch').onclick = play
function change(key, value) {
  if (key === 'play') return play()
  stop()
  if (key === 'open') {
    playing = animateOpening(sample, {
      effect: state.motion.opening, speed: state.motion.speed, source: $('#switch'),
    })
    return
  }
  if (key === 'material') Object.assign(state.glass, material(value))
  else state[current][key] = value
  render()
}
$('#reset').onclick = () => {
  stop()
  Object.assign(state[current], tools[current].defaults)
  if (current === 'glass') place(0, 0)
  render()
}
function selectTool() {
  stop()
  const key = location.hash.slice(1)
  current = Object.hasOwn(tools, key) ? key : 'glass'
  const tool = tools[current]
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + current) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  $('#title').textContent = tool.title
  document.title = tool.title + ' · Vitra Studio'
  sync = inspector($('#settings'), tool, state[current], change)
  render()
}
window.addEventListener('hashchange', selectTool)
selectTool()
