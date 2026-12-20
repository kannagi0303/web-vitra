import { nativeTargets, registeredRoot } from './controller.js'

const layers = [
  '[data-aura-layer]', 'dialog', 'vi-window', 'vi-lens', 'vi-glass', 'vi-card', 'vi-panel',
  'vi-toolbar', 'vi-sidebar', 'vi-dialog', 'vi-popover', 'vi-menu', 'vi-toast',
].join(',')

interface Branch {
  el: Element
  solid: boolean
  target: boolean
  toggle: boolean
  children: Branch[]
}

type Draw = (el: Element, solid: boolean, toggle: boolean) => void

function stackingOrder(el: Element) {
  return Number.parseInt(getComputedStyle(el).zIndex) || 0
}

/** Index the rendered tree, not the DOM's ownership tree. A slotted control is
 * painted once, inside its actual scrolling and stacking ancestors. */
export class AuraRegion {
  private branches?: Branch[]
  private readonly host: HTMLElement
  private readonly request: () => void
  private readonly mutations: MutationObserver
  private readonly resize: ResizeObserver
  private roots = new AbortController()

  constructor(host: HTMLElement, request: () => void) {
    this.host = host
    this.request = request
    this.resize = new ResizeObserver(request)
    this.mutations = new MutationObserver((records) => {
      let dirty = false
      for (const record of records) {
        if (record.target instanceof Element &&
            record.target.closest('[data-vi-aura], [data-vi-defs]')) continue
        dirty = true
        if (record.type === 'childList' || record.attributeName?.startsWith('data-aura')) {
          this.branches = undefined
          break
        }
      }
      if (dirty) request()
    })
  }

  destroy() {
    this.roots.abort()
    this.mutations.disconnect()
    this.resize.disconnect()
    this.branches = undefined
  }

  private invalidate = () => {
    this.branches = undefined
    this.request()
  }

  private observe(node: Element | DocumentFragment) {
    this.mutations.observe(node, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['style', 'class', 'hidden', 'open', 'mode', 'surface', 'data-aura',
        'data-aura-layer', 'data-aura-clip'],
    })
    const signal = this.roots.signal
    node.addEventListener('slotchange', this.invalidate, { signal })
    node.addEventListener('scroll', this.request, { capture: true, passive: true, signal })
  }

  private index() {
    this.destroy()
    this.roots = new AbortController()
    this.observe(this.host)
    this.resize.observe(this.host)
    const visit = (parent: Element, toggle: boolean): Branch[] => {
      const shadow = registeredRoot(parent)
      if (shadow) this.observe(shadow)
      const children = parent instanceof HTMLSlotElement
        ? parent.assignedElements({ flatten: true }) : (shadow ?? parent).children
      const nodes: Branch[] = []
      for (const el of children) {
        if (el.matches('vi-aura,svg,style,script,template,[data-vi-aura],[data-vi-defs]')) continue
        const solid = el.matches(layers)
        const target = solid || el.matches(nativeTargets)
        const parts = visit(el, toggle || el.localName === 'vi-toggle')
        if (!target && !parts.length) continue
        if (target) this.resize.observe(el)
        nodes.push({ el, solid, target, toggle, children: parts })
      }
      return nodes
    }
    this.branches = visit(this.host, false)
    return this.branches
  }

  paint(ctx: CanvasRenderingContext2D, intersects: (box: DOMRect) => boolean, draw: Draw) {
    const visit = (branches: Branch[]) => {
      // Preserve source order for peers at equal z. Read z on each repaint so
      // activating or dragging a window never needs a full target rescan.
      const ordered = branches.length > 1 && branches.some((b) => b.solid)
        ? branches.map((b) => ({ b, z: stackingOrder(b.el) }))
            .sort((a, b) => a.z - b.z).map(({ b }) => b)
        : branches
      for (const { el, solid, target, toggle, children } of ordered) {
        if (el.hasAttribute('hidden')) continue
        const style = getComputedStyle(el)
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue
        if (target) draw(el, solid, toggle)
        if (!children.length) continue
        const clip = solid || el.hasAttribute('data-aura-clip') ||
          (style.display !== 'contents' && (style.overflowX !== 'visible' || style.overflowY !== 'visible'))
        if (!clip) {
          visit(children)
          continue
        }
        const rect = el.getBoundingClientRect()
        if (!intersects(rect)) continue
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(rect.x, rect.y, rect.width, rect.height, parseFloat(style.borderTopLeftRadius) || 0)
        ctx.clip()
        visit(children)
        ctx.restore()
      }
    }
    visit(this.branches ?? this.index())
  }
}
