export interface MotionHandle {
  /** Resolves after both completion and cancellation. */
  readonly finished: Promise<void>
  cancel(): void
  finishSoon(): void
}

export type MotionPoint = Element | { x: number; y: number }

export function center(point: MotionPoint) {
  if (!(point instanceof Element)) return { x: point.x, y: point.y, width: 0 }
  const { left, top, width, height } = point.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2, width }
}

export function reduced(element: Element) {
  return matchMedia('(prefers-reduced-motion: reduce)').matches ||
    parseFloat(getComputedStyle(element).getPropertyValue('--vi-duration')) === 0
}

// An interrupted effect still completes its lifetime. The visual overlay is
// disposable and the caller's state change never needs rolling back.
export function lifecycle(cleanup: () => void, accelerate: () => void, signal?: AbortSignal) {
  let resolve!: () => void
  let active = true
  const finished = new Promise<void>(done => { resolve = done })
  const cancel = () => {
    if (!active) return
    active = false
    signal?.removeEventListener('abort', cancel)
    try {
      cleanup()
    } finally {
      resolve()
    }
  }
  const handle: MotionHandle = {
    finished,
    cancel,
    finishSoon() {
      if (active) accelerate()
    },
  }
  signal?.addEventListener('abort', cancel, { once: true })
  return handle
}
