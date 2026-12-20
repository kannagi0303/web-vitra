import { center, lifecycle, reduced, type MotionHandle, type MotionPoint } from './lifecycle.js'
import { playReveal, type Direction, type Playback } from './renderer.js'
import { captureScope, regionsFor, visualParent } from './scope.js'
import { effects } from './wave.js'

export { effects }
export { animateOpening, Opening, type OpeningEffect, type OpeningOptions } from './opening.js'
export type { MotionHandle, MotionPoint, Direction, Playback }

export type TransitionEffect = (typeof effects)[number]['id']
export interface RevealOptions {
  /** Commit the incoming appearance synchronously. Lit updates flush before the first frame. */
  update: () => void
  effect?: TransitionEffect
  playback?: Playback
  organic?: boolean
  /** Playback rate. Zero commits immediately and 0.25 is quarter speed. */
  speed?: number
  /** Client coordinates or the center of an element. */
  origin?: MotionPoint
  direction?: Direction
  /** Time between Cascade layers in milliseconds, before playback rate. */
  layerInterval?: number
  /** Back to front. By default data-vi-layer, vi-window and vi-toolbar participate. */
  layers?: readonly Element[]
  signal?: AbortSignal
}

const active = new WeakMap<Element, MotionHandle>()

function apply(root: Element, update: () => void) {
  const running = new Set(root.getAnimations({ subtree: true }))
  update()
  // New color transitions would otherwise run underneath the wipe. Keep
  // unrelated pre-existing animations, such as spinners, on their timeline.
  const finish = () => {
    for (const motion of root.getAnimations({ subtree: true })) {
      if ('transitionProperty' in motion && !running.has(motion)) motion.finish()
    }
  }
  finish()
  queueMicrotask(finish)
}

/** Reveal a new appearance within one local scene, including its open shadow DOM. */
export function transition(scope: HTMLElement | ShadowRoot, options: RevealOptions): MotionHandle {
  const root = scope instanceof ShadowRoot ? scope.host
    : scope === document.documentElement ? document.body : scope
  const { signal, speed = 1, playback = 'full-screen', layerInterval = 145 } = options
  if (signal?.aborted) return { finished: Promise.resolve(), cancel() {}, finishSoon() {} }
  active.get(root)?.cancel()
  const bounds = root === document.body
    ? new DOMRect(0, 0, innerWidth, innerHeight)
    : root.getBoundingClientRect()
  const kind = effects.findIndex(effect => effect.id === (options.effect ?? 'glass-wave'))
  if (!root.isConnected || !bounds.width || !bounds.height || reduced(root) ||
      kind < 0 || !Number.isFinite(speed) || speed <= 0 || !CSS.supports('mask', 'url(#vi-mask)')) {
    options.update()
    return { finished: Promise.resolve(), cancel() {}, finishSoon() {} }
  }

  const origin = options.origin ? center(options.origin) : center(root)
  const watch = new AbortController()
  let reveal: MotionHandle | undefined
  const handle = lifecycle(() => {
    watch.abort()
    active.delete(root)
    reveal?.cancel()
  }, () => reveal?.finishSoon(), signal)
  active.set(root, handle)
  // A fixed capture has no meaningful position after scrolling or zooming.
  // Ignore unrelated scrollers elsewhere on the page.
  const { scrollX, scrollY } = window
  const stopOnScroll = (event: Event) => {
    const target = event.target
    // A synchronous scrollIntoView before capture may dispatch its queued
    // scroll event on the first animation frame without moving the snapshot.
    if (target === document && scrollX === window.scrollX && scrollY === window.scrollY) return
    if (target === document) return handle.cancel()
    if (!(target instanceof Element)) return
    for (let node: Element | null = target; node; node = visualParent(node))
      if (node === root) return handle.cancel()
    for (let node: Element | null = root; node; node = visualParent(node))
      if (node === target) return handle.cancel()
  }
  const onScroll = (tree: Window | ShadowRoot) =>
    tree.addEventListener('scroll', stopOnScroll, { capture: true, signal: watch.signal })
  onScroll(window)
  for (let tree = root.getRootNode(); tree instanceof ShadowRoot; tree = tree.host.getRootNode())
    onScroll(tree)
  window.visualViewport?.addEventListener('resize', handle.cancel, { signal: watch.signal })
  try {
    reveal = playReveal({
      root, speed, kind, playback,
      signal: watch.signal,
      organic: options.organic ?? true,
      layerInterval: Number.isFinite(layerInterval) ? Math.max(0, layerInterval) : 145,
      origin: options.origin ? { x: origin.x - bounds.left, y: origin.y - bounds.top }
        : { x: bounds.width / 2, y: bounds.height / 2 },
      direction: options.direction ?? 'left',
      regions: regionsFor(root, bounds, playback, options.layers),
      capture: edge => captureScope(root, bounds, edge, onScroll),
      apply: () => apply(root, options.update),
    })
    reveal.finished.then(handle.cancel)
    return handle
  } catch (err) {
    handle.cancel()
    throw err
  }
}
