import { captureDesktop } from './snapshot.js'
import { effects } from './wave.js'
import { measure } from './regions.js'
import { playReveal, type Playback } from './renderer.js'
import { center, reduced, type MotionHandle } from './lifecycle.js'

export type TransitionOptions = {
  target: 'theme' | 'surface' | 'glass' | 'color'
  kind: number
  playback: string
  organic: boolean
  slow: boolean
  /** Visible windows in paint order, back to front. */
  windows: readonly HTMLElement[]
  apply: () => void
}

function snap(apply: () => void) {
  const body = document.body
  body.classList.add('snap')
  try {
    apply()
    void body.offsetWidth
  } finally {
    body.classList.remove('snap')
  }
}

/** Adapter for the playground. Use transition() for arbitrary scene roots. */
export class Transitions {
  private overlay?: MotionHandle

  get active() { return !!this.overlay }
  finishSoon() { this.overlay?.finishSoon() }
  clear() {
    this.overlay?.cancel()
    this.overlay = undefined
  }

  run(options: TransitionOptions) {
    this.clear()
    const { target, kind, organic, slow } = options
    const root = document.body
    if (reduced(root) || !effects[kind] || !CSS.supports('mask', 'url(#vi-mask)')) {
      snap(options.apply)
      return
    }
    const trigger = document.getElementById(target === 'surface' ? 'glass' : target)
    const handle = playReveal({
      root,
      kind,
      organic,
      speed: slow ? 0.25 : 1,
      playback: options.playback.toLowerCase().replace(' ', '-') as Playback,
      direction: organic && target === 'theme' && root.classList.contains('day') ? 'right' : 'left',
      origin: trigger ? center(trigger) : { x: innerWidth / 2, y: innerHeight / 2 },
      layerInterval: 145,
      regions: measure(options, innerWidth, innerHeight),
      capture(edge) {
        const old = captureDesktop(root)
        document.documentElement.append(edge)
        return { old, remove: () => old.remove() }
      },
      apply: () => snap(options.apply),
    })
    this.overlay = handle
    handle.finished.then(() => {
      if (this.overlay === handle) this.overlay = undefined
    })
  }
}
