import { Aura, Transitions, createOptics } from '../index'
import { initArt, icon, appColor, appIcon } from './art'
import { get, input, select, reduce, clamp } from './dom'
import { vitraLocale } from './locale'
import { bindLamp } from './lamp'
import { bindPickers } from './pickers'
import { apps } from './views'
import { createWindows } from './windows'
import { version } from '../../package.json'

const body = document.body
const { localize, label: translateLabel } = vitraLocale
const transitions = new Transitions()
let slow = false,
  organic = true,
  selectedAccent = '#3477eb'
type Target = 'glass' | 'theme' | 'color'
const pending = new Set<Target>()
let pendingFrame = 0
function clearOverlay() {
  transitions.clear()
  cancelAnimationFrame(pendingFrame)
  pendingFrame = 0
  // Layout-changing actions invalidate the snapshot. Commit any queued choice
  // immediately so a later animation frame cannot cover the user's drag.
  pending.forEach(applyChange)
  pending.clear()
}
initArt()
const clock = () => (get('time').textContent = new Date().toTimeString().slice(0, 5))
clock()
setInterval(clock, 10000)
function dismissWelcome() {
  const welcome = document.querySelector('#welcome')
  if (!welcome || welcome.classList.contains('dismissed')) return
  welcome.classList.add('dismissed')
  setTimeout(() => welcome.remove(), 400)
}
const hints = input('hints'),
  hint = get('#hint')
let hintTimer: number
try {
  hints.checked = localStorage.getItem('web-vitra.hints') !== 'off'
} catch {}
function showHint(message: string) {
  clearTimeout(hintTimer)
  hint.classList.remove('visible')
  if (!hints.checked) {
    hint.textContent = ''
    return
  }
  hint.textContent = message
  localize(hint)
  hint.classList.add('visible')
  hintTimer = setTimeout(() => hint.classList.remove('visible'), 4200)
}
hints.onchange = () => {
  try {
    localStorage.setItem('web-vitra.hints', hints.checked ? 'on' : 'off')
  } catch {}
  showHint('Desktop hints are on.')
}
apps.forEach((name, i) => {
  const b = document.createElement('button')
  b.title = name
  b.setAttribute('aria-label', name)
  b.innerHTML =
    '<b style="--c:' + appColor(i) + '">' + appIcon(i) + '</b><span class="caption">' + name + '</span>'
  b.onclick = () => (i === 5 ? optics.open() : windows.launch(i))
  get('nav').append(b)
})

const pickers = bindPickers({
  showHint,
  clearOverlay,
  changeColor(value) {
    selectedAccent = value
    change('color')
  },
  enableGlass() {
    clearOverlay()
    body.classList.remove('flat')
    syncSurface()
  },
})
const interrupt = () => {
  clearOverlay()
  pickers.close()
  dismissWelcome()
}
function requestLight() {
  aura.request()
}
const windows = createWindows({
  interrupt,
  slow: () => slow,
  requestLight,
  showHint,
  changeAura,
  syncAura,
  selectMaterial: pickers.selectMaterial,
})
const aura = new Aura({
  windows: windows.elements,
  animating: () => windows.animating() || transitions.active,
})
bindLamp(aura)
const optics = createOptics({
  openChart: () => windows.launch(5),
  localize,
  requestLight,
  clearOverlay,
  showHint,
  onOpen: interrupt,
})
get('.brand small').textContent = `v${version}`
get('.brand').onclick = () => windows.launch(apps.indexOf('About'))

let auraTimer: number
function syncAura() {
  const on = !body.classList.contains('still')
  const label = 'Aura Light ' + (on ? 'on' : 'off')
  get('#aura').setAttribute('aria-pressed', String(on))
  get('#aura').title = label
  localize(get('#aura'))
  windows.syncAura()
  return label
}
function changeAura() {
  clearOverlay()
  body.classList.toggle('still')
  const status = get('#status')
  status.textContent = syncAura()
  localize(status)
  status.hidden = false
  clearTimeout(auraTimer)
  auraTimer = setTimeout(() => (status.hidden = true), 1150)
}
get('#organic').onclick = () => {
  organic = !organic
  get('#organic').setAttribute('aria-pressed', String(organic))
  get('#organic').classList.toggle('active', organic)
  showHint(
    organic
      ? 'Organic · Each transition varies slightly.'
      : 'Organic off · Transitions follow a fixed pattern.',
  )
}
function syncSurface() {
  const glass = !body.classList.contains('flat')
  get('#glass').setAttribute('aria-pressed', String(glass))
  get('#glass').title = glass ? 'Glass · Switch to Flat' : 'Flat · Switch to Glass'
  get('#glass').innerHTML = icon(glass ? 'layers' : 'square')
  localize(get('#glass'))
}
function applyChange(target: Target) {
  if (target === 'theme') {
    body.classList.toggle('day')
    get('#theme').innerHTML = icon(body.classList.contains('day') ? 'sun' : 'moon')
  } else if (target === 'glass') {
    body.classList.toggle('flat')
    syncSurface()
  } else {
    body.style.setProperty('--a', selectedAccent)
    windows.repaint()
  }
}
let lastTarget: Target = 'theme'
// Coalesce rapid toggles, allowing an existing reveal or a moving window to
// reach its final frame before the next snapshot. Never capture a half-open app.
function change(target: Target = 'theme', preview = false) {
  pickers.close()
  if (target !== 'color') lastTarget = target
  if (!preview && target !== 'color' && pending.has(target)) pending.delete(target)
  else pending.add(target)
  if (!pendingFrame) flushChanges()
}
function flushChanges() {
  pendingFrame = 0
  if (!pending.size) return
  if (windows.dragging()) return clearOverlay()
  if (windows.animating() || transitions.active) {
    windows.finishSoon()
    transitions.finishSoon()
    pendingFrame = requestAnimationFrame(flushChanges)
    return
  }
  const changes = [...pending]
  pending.clear()
  const target = changes[changes.length - 1]
  const mode =
    target === 'theme'
      ? body.classList.contains('day')
        ? 'Dark'
        : 'Light'
      : target === 'glass'
        ? body.classList.contains('flat')
          ? 'Glass'
          : 'Flat'
        : 'Accent'
  const playback = select('playback').value
  const effect = reduce.matches ? 'Reduced motion' : select('modeFx').value + ' · ' + playback
  showHint(
    mode +
      ' · ' +
      effect +
      (playback === 'Cascade' && !reduce.matches
        ? ' — Background, windows and toolbars change in sequence.'
        : ''),
  )
  transitions.run({
    kind: select('modeFx').selectedIndex,
    playback,
    organic,
    slow,
    target,
    windows: windows.elements(),
    apply: () => changes.forEach(applyChange),
  })
  requestLight()
}
syncSurface()
get('#theme').onclick = get('#switcher').onclick = () => change()
get('#glass').onclick = () => change('glass')
get('#surfaceSwitch').onclick = () => change('glass')
get('#aura').onclick = changeAura
get('#replay').onclick = select('openFx').onchange = () => {
  windows.replay()
  showHint('Opening · ' + select('openFx').value)
}
select('modeFx').onchange = select('playback').onchange = () => change(lastTarget, true)
const slowButton = get('#slow')
slowButton.onclick = () => {
  slow = !slow
  slowButton.classList.toggle('active', slow)
  slowButton.setAttribute('aria-pressed', String(slow))
  showHint(slow ? 'Slow motion · Animations play at quarter speed.' : 'Normal speed restored.')
}
function arrangeApps() {
  const nav = get('body > nav'),
    buttons = nav.querySelectorAll('button')
  const height = nav.clientHeight,
    count = buttons.length
  // A cell includes the icon, 6px gap, 15px caption, borders and 12–18px padding.
  const minPitch = 42 + 6 + 15 + 2 + 12
  const column = innerWidth <= 650 ? 72 : 86
  let rows = clamp(Math.floor(height / minPitch), 1, count)
  const compact = height < minPitch || Math.ceil(count / rows) * column > nav.clientWidth
  if (compact)
    rows = Math.min(count, Math.max(rows, Math.ceil(count / Math.max(1, Math.floor(nav.clientWidth / 60)))))
  const width = Math.min(column, Math.floor(nav.clientWidth / Math.ceil(count / rows)))
  const pitch = Math.min(90, Math.floor(height / rows))
  const size = compact ? Math.max(1, Math.min(42, pitch - 6, width - 12)) : clamp(pitch - 35, 42, 49)
  nav.classList.toggle('compact', compact)
  nav.style.setProperty('--column', width + 'px')
  nav.style.setProperty('--pitch', pitch + 'px')
  nav.style.setProperty('--icon', size + 'px')
  for (let i = 0; i < count; i++) {
    buttons[i].style.left = Math.floor(i / rows) * width + 'px'
    buttons[i].style.top = (i % rows) * pitch + 'px'
  }
  body.style.setProperty('--launcher-space', nav.offsetLeft + Math.ceil(count / rows) * width + 'px')
  nav.classList.add('arranged')
  requestLight()
}
function reserveToolbarSpace() {
  const bottom = innerHeight - get('.lab').getBoundingClientRect().top + 10
  body.style.setProperty('--lab-space', bottom + 'px')
  get('nav').style.bottom = bottom + 'px'
  arrangeApps()
  get('#lensDock').style.bottom = bottom + 'px'
  windows.resize()
}
new ResizeObserver(reserveToolbarSpace).observe(get('.lab'))
window.addEventListener('resize', () => {
  clearOverlay()
  reserveToolbarSpace()
})
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
  const key = e.key.toLowerCase()
  if (key === 'escape' && optics.active()) {
    optics.close()
    return
  }
  if (
    e
      .composedPath()
      .some((el) => el instanceof Element && el.matches('input,select,textarea,[contenteditable=true]'))
  )
    return
  if (key === 'l') {
    optics.active() ? optics.close() : optics.open()
    return
  }
  if (e.target instanceof Element && e.target.closest('.picker,#inspector')) return
  if (key === 'escape') windows.minimize()
  if (key === 'r') get('#replay').click()
  if (key === 't') change()
  if (key === 'g') change('glass')
})

const languageMenu = select('language')
const localeStorageKey = 'web-vitra.language'
try {
  const saved = localStorage.getItem(localeStorageKey)
  if (saved && [...languageMenu.options].some((option) => option.value === saved)) languageMenu.value = saved
} catch {}
function applyLanguage() {
  clearOverlay()
  pickers.close()
  vitraLocale.select(languageMenu.value)
  localize(body)
  for (const toggle of body.querySelectorAll('vi-toggle')) toggle.label = translateLabel('Toggle')
  windows.repaint(true)
  reserveToolbarSpace()
}
languageMenu.onchange = () => {
  try {
    localStorage.setItem(localeStorageKey, languageMenu.value)
  } catch {}
  applyLanguage()
}
window.addEventListener('languagechange', () => {
  if (languageMenu.value === 'auto') applyLanguage()
})
applyLanguage()
