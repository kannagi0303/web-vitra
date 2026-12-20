import { slider } from '../core/slider.js'
import './lens.js'
import type { VitraLens } from './lens.js'
import { clamp, defaults, opticParams, updateKnob } from './parameters.js'

interface OpticsOptions {
  openChart: () => void
  localize: (el: HTMLElement) => void
  requestLight: () => void
  clearOverlay?: () => void
  showHint?: (message: string) => void
  onOpen?: () => void
}

function initial() {
  return {
    ...defaults(opticParams),
    width: 284,
    height: 178,
    radius: 44,
    bezel: 34,
    thickness: 13,
    border: 2,
    shape: 'Rounded',
    magnifier: false,
  }
}

interface Optic {
  id: string
  el: VitraLens
  p: ReturnType<typeof initial>
  locked: boolean
  pending: number
  controller: AbortController
}

const sections = [
  ['Optics', ['bend', 'zoom', 'bezel', 'thickness']],
  ['Geometry', ['width', 'height', 'radius', 'border']],
  ['Material', ['blur', 'tint', 'alpha', 'sat']],
  ['Lighting', ['shine', 'angle', 'shadow', 'ambient']],
] as const

function position(el: HTMLElement, x: number, y: number) {
  el.style.left = clamp(x, 0, Math.max(0, innerWidth - el.offsetWidth)) + 'px'
  el.style.top = clamp(y, 0, Math.max(0, innerHeight - el.offsetHeight)) + 'px'
  el.style.right = 'auto'
}

// The desktop inspector only translates the original percentage-based controls.
// Pointer capture, bounds, texture reuse and filter lifetime belong to vi-lens.
function render({ el, p }: Optic) {
  const size = Math.min(p.width, innerWidth, innerHeight)
  const width = p.shape === 'Circle' ? size : Math.min(innerWidth, p.width)
  const height = p.shape === 'Circle' ? size : Math.min(innerHeight, p.height)
  el.style.width = width + 'px'
  el.style.height = height + 'px'
  el.radius = Math.min(width / 2, height / 2, p.shape === 'Rounded' ? p.radius : Infinity)
  el.zoom = p.magnifier ? Math.max(1.65, p.zoom / 100) : p.zoom / 100
  el.bezel = p.bezel
  el.refraction = p.bend / 100
  el.thickness = p.thickness
  el.frost = p.blur
  el.saturation = p.sat
  el.tint = p.tint / 100
  el.ambient = p.ambient / 100
  el.angle = p.angle
  el.density = p.alpha
  el.stroke = p.border
  el.shine = Math.min(1, p.shine / 130)
  el.shadow = p.shadow
}

export function createOptics(options: OpticsOptions) {
  const controller = new AbortController()
  const { signal } = controller
  const inspector = document.querySelector<HTMLElement>('#inspector')!
  const dock = document.querySelector<HTMLElement>('#lensDock')!
  const toolbar = document.querySelector<HTMLElement>('.lab')!
  const anchor = document.querySelector<HTMLElement>('#rimLight')!
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => inspector.querySelector<T>(selector)!
  const list = get<HTMLSelectElement>('#opticList')
  const shape = get<HTMLSelectElement>('#shape')
  const knobs = get('#opticKnobs')
  const pin = get('#pinOptic')
  const magnify = get('#magnify')
  const items = new Map<string, Optic>()
  let chosen: Optic | undefined
  let serial = 0

  function draggable(handle: HTMLElement, el: HTMLElement, lifetime: AbortSignal, start?: () => void) {
    let grab: { id: number; x: number; y: number } | undefined
    handle.addEventListener(
      'pointerdown',
      (e) => {
        if (
          grab ||
          e.button !== 0 ||
          (e.target instanceof Element && e.target.closest('button,input,select'))
        )
          return
        options.clearOverlay?.()
        start?.()
        const box = el.getBoundingClientRect()
        grab = { id: e.pointerId, x: e.clientX - box.left, y: e.clientY - box.top }
        handle.setPointerCapture(e.pointerId)
      },
      { signal: lifetime },
    )
    handle.addEventListener(
      'pointermove',
      (e) => {
        if (grab?.id === e.pointerId && handle.hasPointerCapture(e.pointerId)) {
          position(el, e.clientX - grab.x, e.clientY - grab.y)
        }
      },
      { signal: lifetime },
    )
    handle.addEventListener(
      'lostpointercapture',
      (e) => {
        if (grab?.id === e.pointerId) grab = undefined
      },
      { signal: lifetime },
    )
  }

  function refresh() {
    if (!chosen) return
    const { p, locked, id } = chosen
    list.value = id
    shape.value = p.shape
    pin.textContent = locked ? 'Unfreeze' : 'Freeze'
    pin.setAttribute('aria-pressed', String(locked))
    magnify.setAttribute('aria-pressed', String(p.magnifier))
    get('#opticHint').textContent = locked
      ? 'Frozen · Click or drag through this lens.'
      : 'Drag on the desktop or use arrow keys.'
    const previous = Array.from(knobs.querySelectorAll('details'), (d) => d.open)
    knobs.innerHTML = sections
      .map(([title, keys], i) => {
        const controls = keys
          .map((key) =>
            slider(
              opticParams.find((s) => s[0] === key)!,
              p[key],
            ),
          )
          .join('')
        return (
          '<details' +
          ((previous[i] ?? i === 0) ? ' open' : '') +
          '><summary>' +
          title +
          '</summary><div class="knobs">' +
          controls +
          '</div></details>'
        )
      })
      .join('')
    options.localize(inspector)
    get<HTMLInputElement>('[data-key="height"]').disabled = p.shape === 'Circle'
    get<HTMLInputElement>('[data-key="radius"]').disabled = p.shape !== 'Rounded'
  }

  function show(visible: boolean) {
    inspector.hidden = !visible
    dock.hidden = visible || !chosen
    if (visible) position(inspector, inspector.offsetLeft, inspector.offsetTop)
    else if (chosen) dock.style.bottom = innerHeight - toolbar.getBoundingClientRect().top + 9 + 'px'
    options.requestLight()
  }

  function select(item: Optic) {
    chosen = item
    if (!item.locked && item.el.nextElementSibling !== anchor) document.body.insertBefore(item.el, anchor)
    refresh()
  }

  function add() {
    const id = String(++serial)
    const el = document.createElement('vi-lens')
    el.className = 'optic'
    el.tabIndex = 0
    el.setAttribute('role', 'group')
    el.setAttribute('aria-label', 'Lens ' + id)
    document.body.insertBefore(el, anchor)
    const item: Optic = {
      id,
      el,
      p: initial(),
      locked: false,
      pending: 0,
      controller: new AbortController(),
    }
    const { signal } = item.controller
    items.set(id, item)
    list.add(new Option('Lens ' + id, id))
    options.localize(el)
    select(item)
    render(item)
    const offset = ((serial - 1) % 5) * 30
    position(
      el,
      Math.max(10, Math.min(innerWidth * 0.36, innerWidth - 660)) + offset,
      innerHeight * 0.34 + offset,
    )
    el.addEventListener('pointerdown', () => {
      options.clearOverlay?.()
      if (chosen !== item) select(item)
    }, { capture: true, signal })
    el.addEventListener('vi-move', options.requestLight, { signal })
    el.addEventListener(
      'dblclick',
      () => {
        select(item)
        show(true)
      },
      { signal },
    )
    show(true)
  }

  function remove(item: Optic) {
    item.controller.abort()
    cancelAnimationFrame(item.pending)
    item.el.remove()
    items.delete(item.id)
  }

  function open() {
    if (signal.aborted) return
    options.onOpen?.()
    options.showHint?.('Lens · Drag over icons or text. Double-click the lens to edit it.')
    options.clearOverlay?.()
    if (chosen) show(true)
    else add()
  }

  function close() {
    show(false)
  }

  draggable(get('.handle'), inspector, signal)
  dock.addEventListener('click', open, { signal })
  inspector.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      }
    },
    { signal },
  )
  get('#addOptic').addEventListener('click', add, { signal })
  get('#hideOptics').addEventListener('click', close, { signal })
  list.addEventListener(
    'change',
    () => {
      const item = items.get(list.value)
      if (item) select(item)
    },
    { signal },
  )
  get('#removeOptic').addEventListener(
    'click',
    () => {
      if (!chosen) return
      remove(chosen)
      list.remove(list.selectedIndex)
      chosen = [...items.values()].at(-1)
      if (chosen) select(chosen)
      else close()
    },
    { signal },
  )
  pin.addEventListener(
    'click',
    () => {
      if (!chosen) return
      chosen.locked = !chosen.locked
      options.showHint?.(
        chosen.locked
          ? 'Frozen · Click through the lens to use controls underneath.'
          : 'Lens unlocked · Drag to move it.',
      )
      chosen.el.locked = chosen.locked
      refresh()
    },
    { signal },
  )
  get('#chart').addEventListener(
    'click',
    () => {
      close()
      options.openChart()
    },
    { signal },
  )
  shape.addEventListener(
    'change',
    () => {
      if (!chosen) return
      chosen.p.shape = shape.value
      refresh()
      render(chosen)
    },
    { signal },
  )
  magnify.addEventListener(
    'click',
    () => {
      if (!chosen) return
      chosen.p.magnifier = !chosen.p.magnifier
      refresh()
      render(chosen)
    },
    { signal },
  )
  get('#restoreOptic').addEventListener(
    'click',
    () => {
      if (!chosen) return
      chosen.p = initial()
      refresh()
      render(chosen)
    },
    { signal },
  )
  knobs.addEventListener(
    'input',
    (e) => {
      const item = chosen
      if (!item || !updateKnob(e.target, opticParams, item.p) || item.pending) return
      item.pending = requestAnimationFrame(() => {
        item.pending = 0
        if (item.el.isConnected) render(item)
      })
    },
    { signal },
  )
  window.addEventListener(
    'resize',
    () => {
      for (const item of items.values()) render(item)
      if (!inspector.hidden) show(true)
    },
    { signal },
  )
  const observer = new ResizeObserver(() => {
    if (!inspector.hidden) position(inspector, inspector.offsetLeft, inspector.offsetTop)
    options.requestLight()
  })
  observer.observe(inspector)

  return {
    open,
    close,
    active: () => !inspector.hidden,
    destroy() {
      controller.abort()
      observer.disconnect()
      for (const item of items.values()) remove(item)
      list.replaceChildren()
      knobs.replaceChildren()
      chosen = undefined
      inspector.hidden = true
      dock.hidden = true
    },
  }
}
