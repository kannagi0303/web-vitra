import { copyElement } from './snapshot.js'
import type { Playback, Region } from './renderer.js'

const layers = '[data-vi-layer], vi-window, vi-toolbar, [role="toolbar"]'
const controls = 'button, input, select, textarea, [role="button"], [data-vi-control]'
const ignored = 'script,template,[hidden],[data-vi-motion],[data-vi-aura],[data-vi-defs]'

/** Visit each rendered control once, including slotted children in open roots. */
function visit(parent: Element | ShadowRoot, add: (child: Element) => boolean) {
  const children = parent instanceof HTMLSlotElement
    ? parent.assignedElements({ flatten: true })
    : (parent instanceof Element ? parent.shadowRoot ?? parent : parent).children
  for (const child of children) {
    if (!child.matches(ignored) && add(child)) visit(child, add)
  }
}

function order(layer: Element) {
  if (layer.matches('vi-toolbar,[role="toolbar"],[data-vi-layer="toolbar"]')) return Infinity
  return parseInt(getComputedStyle(layer).zIndex) || 0
}

export function visualParent(el: Element): Element | null {
  if (el.assignedSlot) return el.assignedSlot
  if (el.parentElement) return el.parentElement
  const tree = el.getRootNode()
  return tree instanceof ShadowRoot ? tree.host : null
}

// Slotted controls can be clipped by a scroll area inside a window's shadow
// root. Measure each ancestor once while the scene is still at rest.
function visibleBox(root: Element) {
  const cache = new Map<Element, DOMRect | null>()
  return (el: Element) => {
    let { left, top, right, bottom } = el.getBoundingClientRect()
    for (let node = visualParent(el); node && node !== root; node = visualParent(node)) {
      if (!cache.has(node)) {
        const style = getComputedStyle(node)
        const clips = style.display !== 'contents' && (style.overflowX !== 'visible' || style.overflowY !== 'visible')
        cache.set(node, clips ? node.getBoundingClientRect() : null)
      }
      const clip = cache.get(node)
      if (!clip) continue
      left = Math.max(left, clip.left)
      top = Math.max(top, clip.top)
      right = Math.min(right, clip.right)
      bottom = Math.min(bottom, clip.bottom)
    }
    return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top))
  }
}

export function regionsFor(
  root: Element,
  bounds: DOMRect,
  playback: Playback,
  supplied?: readonly Element[],
) {
  const { width, height, left, top } = bounds
  const regions: Region[] = [{ x: 0, y: 0, w: width, h: height, r: 0 }]
  if (playback === 'full-screen') return regions
  const cascade = playback === 'cascade'
  const measure = visibleBox(root)
  const entries: Element[] = []
  const free: Element[] = []
  if (supplied) entries.push(...new Set(supplied))
  else {
    visit(root, el => {
      if (el.matches(layers)) {
        if (el.getAttribute('data-vi-layer') !== 'background') entries.push(el)
        return false
      }
      if (!cascade && el.matches(controls)) {
        free.push(el)
        return false
      }
      return true
    })
    entries.sort((a, b) => order(a) - order(b))
  }
  function add(el: Element, parent?: number) {
    const box = measure(el)
    if (!box.width || !box.height || box.right <= left || box.left >= bounds.right ||
        box.bottom <= top || box.top >= bounds.bottom) return
    const style = getComputedStyle(el)
    if (style.visibility === 'hidden' || style.opacity === '0') return
    const radius = style.borderTopLeftRadius
    const r = (parseFloat(radius) || 0) * (radius.endsWith('%') ? Math.min(box.width, box.height) / 100 : 1)
    regions.push({ x: box.left - left, y: box.top - top, w: box.width, h: box.height, r, parent })
  }
  for (const el of free) add(el)
  for (const el of entries) {
    const parent = regions.length
    add(el)
    if (cascade || parent === regions.length) continue
    visit(el, control => {
      if (!control.matches(controls)) return true
      add(control, parent)
      return false
    })
  }
  return regions
}

// The clone lives in a private shadow tree. Resolve host/ancestor selectors,
// slotted rules and CSS variables before the caller changes any theme tokens.
// Copy physical properties only so logical aliases cannot override positions.
const paint = `
  display visibility box-sizing position z-index inset float clear isolation
  margin padding width height min-width max-width min-height max-height
  aspect-ratio overflow overflow-wrap scrollbar-width scrollbar-gutter
  border-top border-right border-bottom border-left border-radius border-image
  outline outline-offset box-shadow list-style table-layout border-collapse border-spacing
  flex-flow flex order gap align-items align-content align-self justify-self justify-content
  justify-items grid-template-columns grid-template-rows grid-template-areas grid-auto-flow
  grid-auto-columns grid-auto-rows grid-column grid-row column-count column-width
  object-fit object-position vertical-align font-family font-size font-weight font-style
  font-stretch font-variant font-feature-settings line-height letter-spacing word-spacing
  direction writing-mode white-space text-align text-indent text-transform text-decoration
  text-shadow text-overflow color color-scheme accent-color opacity background-color
  background-image background-size background-repeat background-origin background-clip
  background-position background-attachment background-blend-mode mix-blend-mode
  transform transform-origin transform-style perspective perspective-origin translate rotate scale
  filter backdrop-filter -webkit-backdrop-filter clip-path mask appearance fill fill-rule
  fill-opacity stroke stroke-width stroke-dasharray stroke-dashoffset stroke-linecap
  stroke-linejoin stroke-opacity stop-color stop-opacity paint-order vector-effect
`.trim().split(/\s+/)

function copyPaint(from: CSSStyleDeclaration, to: CSSStyleDeclaration) {
  for (const name of paint) {
    const value = from.getPropertyValue(name)
    if (value) to.setProperty(name, value)
  }
  // inset may have no shorthand serialization in some engines.
  if (!to.inset) {
    for (const name of ['top', 'right', 'bottom', 'left'])
      to.setProperty(name, from.getPropertyValue(name))
  }
  to.transition = 'none'
  to.animation = 'none'
}

function snapshotStyles(watch: (tree: ShadowRoot) => void) {
  let serial = 0
  const pending: (() => void)[] = []
  const sheets = new Map<ShadowRoot, CSSStyleSheet>()
  const filters = new Map<ShadowRoot, SVGSVGElement>()
  function freeze(source: Element, copy: Element) {
    if (source.shadowRoot) watch(source.shadowRoot)
    if (!(copy instanceof HTMLElement || copy instanceof SVGElement)) return
    const style = getComputedStyle(source)
    copy.style.cssText = ''
    copyPaint(style, copy.style)
    // Vitra glass resources are local to their tree. Duplicate only the
    // referenced filter in the snapshot, never the live observer/container.
    const id = style.backdropFilter?.match(/#([\w-]+)["']?\)/)?.[1]
    if (id) {
      const original = source.getRootNode() as Document | ShadowRoot
      const filter = original.getElementById(id)
      if (filter?.closest('[data-vi-defs]')) pending.push(() => {
        const tree = copy.getRootNode() as ShadowRoot
        if (tree.getElementById(id)) return
        let defs = filters.get(tree)
        if (!defs) {
          defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
          defs.style.cssText = 'position:absolute;width:0;height:0'
          filters.set(tree, defs)
          tree.append(defs)
        }
        defs.append(filter.cloneNode(true))
        copy.style.backdropFilter = style.backdropFilter.replace(/url\([^)]*\)/, 'url(#' + id + ')')
      })
    }
    if (!(source instanceof HTMLElement)) return
    for (const pseudo of ['::before', '::after']) {
      const generated = getComputedStyle(source, pseudo)
      if (!generated.content || ['none', 'normal'].includes(generated.content)) continue
      const index = copy.dataset.viPaint ??= String(++serial)
      pending.push(() => {
        const tree = copy.getRootNode() as ShadowRoot
        let sheet = sheets.get(tree)
        if (!sheet) {
          sheet = new CSSStyleSheet()
          tree.adoptedStyleSheets = [...tree.adoptedStyleSheets, sheet]
          sheets.set(tree, sheet)
        }
        const rule = sheet.insertRule('[data-vi-paint="' + index + '"]' + pseudo + '{}')
        const target = (sheet.cssRules[rule] as CSSStyleRule).style
        target.content = generated.content
        copyPaint(generated, target)
      })
    }
  }
  return { freeze, resolve: () => pending.forEach(setup => setup()) }
}

export function captureScope(root: Element, bounds: DOMRect, edge: SVGSVGElement, watch: (tree: ShadowRoot) => void) {
  const host = document.createElement('div')
  host.dataset.viMotion = ''
  host.inert = true
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = 'all:initial;position:fixed;display:block;pointer-events:none;overflow:hidden;isolation:isolate;z-index:2147483647'
  const { left, top, width, height } = bounds
  Object.assign(host.style, {
    left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px',
    borderRadius: root === document.body ? '' : getComputedStyle(root).borderRadius,
  })
  const shadow = host.attachShadow({ mode: 'open' })
  const old = document.createElement('div')
  old.style.cssText = 'position:absolute;inset:0;pointer-events:none;isolation:isolate'
  edge.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;stroke:none'
  shadow.append(old, edge)
  const restore: (() => void)[] = []
  const paint = snapshotStyles(watch)
  const copy = copyElement(root, restore, paint.freeze) as HTMLElement
  const viewport = root === document.body
  const box = viewport ? root.getBoundingClientRect() : bounds
  Object.assign(copy.style, {
    position: 'absolute', inset: 'auto', margin: '0', transform: 'none', translate: 'none',
    rotate: 'none', scale: 'none', boxSizing: 'border-box',
    left: viewport ? box.left + 'px' : '0', top: viewport ? box.top + 'px' : '0',
    width: box.width + 'px', height: box.height + 'px',
  })
  old.append(copy)
  paint.resolve()
  if (viewport) old.style.background = getComputedStyle(document.documentElement).background
  document.documentElement.append(host)
  try {
    restore.forEach(apply => apply())
    return { old, remove: () => host.remove() }
  } catch (error) {
    host.remove()
    throw error
  }
}
