import { mountLens, VitraButton, type VitraWindow } from '../index'
import { get, clamp, select } from './dom'
import { apps, appTips, makeWindow } from './views'
import { vitraLocale } from './locale'

interface Scene {
  interrupt: () => void
  slow: () => boolean
  requestLight: () => void
  showHint: (msg: string) => void
  changeAura: () => void
  syncAura: () => void
  selectMaterial: (name: string) => void
}

function bounds() {
  const top = get('header').offsetHeight + 10
  return { left: 10, top, width: innerWidth - 20, height: Math.max(90, get('.lab').getBoundingClientRect().top - 12 - top) }
}

function center(w: VitraWindow, index: number) {
  const area = bounds(), n = index % 6
  w.style.maxHeight = area.height + 'px'
  const dx = [0, 1, -1, 0.55, -0.55, 0.16][n] * Math.min(145, innerWidth * 0.15)
  const dy = [0, 1, -1, -0.6, 0.6, -1.35][n] * Math.min(90, area.height * 0.16)
  const x = (innerWidth - w.offsetWidth) / 2
  const start = get('nav').offsetLeft + get('nav button').offsetWidth + 4
  w.style.left = clamp(Math.max(start, x) + dx, 6, innerWidth - w.offsetWidth - 6) + 'px'
  w.style.top = area.top + (area.height - w.offsetHeight) / 2 + dy + 'px'
}

export function createWindows(scene: Scene) {
  const windows = new Map<number, VitraWindow>()
  const buttons = [...document.querySelectorAll('nav button')]
  const elements = () => [...windows.values()].filter(w => !w.hidden)
    .sort((a, b) => Number(a.style.zIndex) - Number(b.style.zIndex))
  const frontWindow = () => elements().at(-1)
  let chart: ReturnType<typeof mountLens> | undefined

  function sync() {
    buttons.forEach((b, i) => {
      const w = windows.get(i)
      b.classList.toggle('on', !!w)
      b.classList.toggle('foreground', !!w?.active)
      b.setAttribute('aria-expanded', String(!!w && !w.hidden))
      w?.classList.toggle('active-window', w.active)
    })
    scene.requestLight()
  }
  function syncAura() {
    const toggle = windows.get(1)?.querySelector('vi-toggle')
    if (toggle) toggle.checked = !document.body.classList.contains('still')
  }
  function motion(w: VitraWindow) {
    scene.interrupt()
    w.effect = select('openFx').selectedIndex === 1 ? 'spring-flip' : 'light-trail'
    w.speed = scene.slow() ? 0.25 : 1
    scene.requestLight()
  }
  async function launch(i: number) {
    scene.interrupt()
    const existing = windows.get(i)
    if (existing?.active && !existing.closing) {
      motion(existing)
      return existing.minimize()
    }
    scene.showHint(apps[i] + ' · ' + appTips[apps[i]])
    const w = existing ?? createWindow(i)
    if (existing && !w.hidden && !w.closing) {
      w.activate()
      w.focus({ preventScroll: true })
      return
    }
    scene.syncAura()
    if (!existing) {
      await w.updateComplete
      if (!w.isConnected || !w.hidden) return
      w.hidden = false
      center(w, elements().length - 1)
    }
    motion(w)
    return w.show(get('b', buttons[i]))
  }

  function createWindow(current: number) {
    const w = makeWindow(current)
    const main = get('main', w)
    const command = (name: string) => get('[data-command="' + name + '"]', w)
    windows.set(current, w)
    w.bounds = bounds
    // Desktop Escape closes the lens or the active picker before minimizing.
    w.shortcuts = {}
    document.body.insertBefore(w, get('.lab'))
    if (current === 5)
      chart = mountLens(w, { localize: vitraLocale.localize, translateLabel: vitraLocale.label })

    w.addEventListener('vi-activate', () => { scene.interrupt(); sync() })
    w.addEventListener('vi-maximize', scene.interrupt)
    w.addEventListener('vi-restore', scene.interrupt)
    w.addEventListener('vi-minimize', sync)
    w.addEventListener('vi-close', (event) => {
      if (event.target !== w) return
      if (current === 5) {
        chart?.destroy()
        chart = undefined
      }
      w.remove()
      windows.delete(current)
      sync()
    })
    let hinted = false
    w.addEventListener('pointerdown', () => {
      hinted = false
      scene.interrupt()
    }, true)
    w.addEventListener('vi-move', () => {
      if (!hinted) scene.showHint(document.body.classList.contains('flat')
        ? 'Switch to Glass to see through the window.'
        : 'Move the window over text or colored bars to see the edges bend the background.')
      hinted = true
    })
    main.addEventListener('scroll', scene.interrupt, { passive: true })
    command('min').onclick = () => { motion(w); void w.minimize() }
    command('close').onclick = () => { motion(w); void w.close() }
    command('max').onclick = () => w.maximized ? w.restore() : w.maximize()
    main.onclick = (e) => {
      const b = e.composedPath().find((node) => node instanceof VitraButton)
      if (!b) {
        const action = e.composedPath().find((node) => node instanceof HTMLButtonElement && node.dataset.act)
        if (action instanceof HTMLButtonElement) get('#' + action.dataset.act).click()
        return
      }
      if (b.slot === 'trigger') return
      const { act, material } = b.dataset
      if (act) return (act === 'max' || act === 'min' ? command(act) : get('#' + act)).click()
      if (material) return scene.selectMaterial(material)
      if (b.dataset.task) {
        const loading = get('vi-button[state=loading]', main)
        loading.hidden = b.dataset.task === 'cancel'
        get('vi-button[state=cancel]', main).toggleAttribute('disabled', loading.hidden)
        return
      }
      b.primary = !b.primary
    }
    if (current === 1) get('vi-toggle', main).onchange = scene.changeAura
    main.oninput = (e) => {
      const el = e.target
      if (!(el instanceof HTMLElement) || el.localName !== 'vi-slider') return
      const value = (el as HTMLElementTagNameMap['vi-slider']).value
      if (el.nextElementSibling instanceof HTMLOutputElement) el.nextElementSibling.value = value + '%'
      const progress = main.querySelector('vi-progress')
      if (progress) progress.value = value
    }
    return w
  }

  return {
    launch, syncAura, elements,
    animating: () => elements().some(w => w.animating),
    dragging: () => elements().some(w => w.dragging),
    finishSoon: () => elements().forEach(w => w.finishSoon()),
    resize: () => elements().forEach(w => w.fit()),
    replay: () => {
      const w = frontWindow()
      if (w) { motion(w); void w.show() }
      else void launch(0)
    },
    minimize: () => {
      const w = frontWindow()
      if (w) { motion(w); void w.minimize() }
    },
    repaint: (language = false) => chart?.repaint(language),
  }
}
