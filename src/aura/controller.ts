import type { ReactiveController, ReactiveControllerHost } from 'lit'

export const nativeTargets = 'button,select,input,textarea,progress,summary,[data-aura]'
export const lightTargets = '.bar,.handle,.appicon,#lens,' + nativeTargets

type Host = ReactiveControllerHost & HTMLElement & { readonly renderRoot: HTMLElement | DocumentFragment }

// A Lit component can connect before the shared light canvas has been mounted.
// Store references only for the time the component is connected.
const hosts = new Set<Host>()
const subscribers = new Set<() => void>()

export function registeredRoot(el: Element) {
  const host = el as Host
  return hosts.has(host) && host.renderRoot !== el ? host.renderRoot : el.shadowRoot
}

function invalidate() {
  for (const notify of subscribers) notify()
}

export function watchAura(notify: () => void) {
  subscribers.add(notify)
  return () => subscribers.delete(notify)
}

/** Register the interactive parts of a Lit component, including closed roots. */
export class AuraController implements ReactiveController {
  private readonly host: Host

  constructor(host: Host) {
    this.host = host
    host.addController(this)
  }

  hostConnected() {
    hosts.add(this.host)
    this.host.renderRoot.addEventListener('scroll', invalidate, true)
    invalidate()
  }

  hostUpdated() {
    invalidate()
  }

  hostDisconnected() {
    this.host.renderRoot.removeEventListener('scroll', invalidate, true)
    hosts.delete(this.host)
    invalidate()
  }
}

// Follow slots as well as shadow hosts so clipping and stacking use the
// rendered hierarchy rather than the node's local tree.
function parent(el: Element): Element | null {
  if (el.assignedSlot) return el.assignedSlot
  if (el.parentElement) return el.parentElement
  const root = el.getRootNode()
  return root instanceof ShadowRoot ? root.host : null
}

export interface ShadowTarget {
  el: Element
  clip: Element | null
  toggle: boolean
}

/** Group registered parts by their actual desktop layer before painting. */
export function shadowTargets(layers: Set<Element>) {
  const groups = new Map<Element, ShadowTarget[]>()
  for (const host of hosts) {
    if (host.ownerDocument !== document || host.renderRoot === host) continue
    for (const el of host.renderRoot.querySelectorAll(lightTargets)) {
      let clip: Element | null = null
      let layer: Element | null = null
      for (let node = parent(el); node; node = parent(node)) {
        if (node.matches('main,.scrollArea,[data-aura-clip]')) clip ??= node
        if (node === document.body || layers.has(node)) {
          layer = node
          break
        }
      }
      // The outgoing transition snapshot is outside the live body.
      if (!layer) continue
      const targets = groups.get(layer) ?? []
      targets.push({ el, clip, toggle: host.localName === 'vi-toggle' })
      groups.set(layer, targets)
    }
  }
  return groups
}
