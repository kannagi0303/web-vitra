import { colors } from '../core/palette.js'
import { center, lifecycle, reduced, type MotionHandle, type MotionPoint } from './lifecycle.js'

type Point = ReturnType<typeof center>
export type OpeningEffect = 'light-trail' | 'spring-flip' | 'fade' | 'scale' | 'translate'
export interface OpeningOptions {
  effect?: OpeningEffect
  /** Start and end points use client coordinates. The element owns its resting layout. */
  source?: MotionPoint
  destination?: MotionPoint
  out?: boolean
  speed?: number
  signal?: AbortSignal
  colors?: readonly string[]
  onFinish?: () => void
}

class Flight {
  private motion?: Animation
  private particles = new Map<HTMLElement, Animation>()
  private el: HTMLElement
  private colors: readonly string[]

  constructor(el: HTMLElement, palette: readonly string[]) {
    this.el = el
    this.colors = palette
  }

  // Reach the true resting layout before measuring a theme mask. Keep the
  // normal finish callback, including removal of a closing window.
  finishSoon() {
    const animation = this.motion
    if (!animation || animation.playbackRate > 1) return
    const remaining = Number(animation.effect?.getComputedTiming().endTime) - Number(animation.currentTime)
    if (remaining <= 120) return
    const rate = remaining / 120
    animation.updatePlaybackRate(rate)
    for (const path of this.particles.values()) path.updatePlaybackRate(rate)
  }

  stop() {
    if (this.motion) {
      this.motion.onfinish = null
      this.motion.oncancel = null
      this.motion.cancel()
      delete this.motion
    }
    for (const [dot, path] of this.particles) {
      path.onfinish = null
      path.cancel()
      dot.remove()
    }
    this.particles.clear()
  }

  private burst(src: Point, dst: Point, duration: number) {
    const zIndex = Math.max(4, Number.parseInt(getComputedStyle(this.el).zIndex) || 0)
    this.colors.forEach((color, i) => {
      const dot = document.createElement('i')
      dot.dataset.viMotion = ''
      dot.setAttribute('aria-hidden', 'true')
      Object.assign(dot.style, {
        position: 'fixed',
        pointerEvents: 'none',
        zIndex: String(zIndex),
        borderRadius: '50px',
        background: color,
        boxShadow: `0 0 19px ${color}`,
        left: `${src.x}px`,
        top: `${src.y}px`,
        width: '5px',
        height: '6px',
      })
      document.body.append(dot)
      const offset = i - (this.colors.length - 1) / 2
      const x = dst.x - src.x + offset * dst.width * 0.17
      const y = dst.y - src.y
      const path = dot.animate(
        [
          { opacity: 0, transform: 'scale(.2)' },
          {
            offset: 0.36,
            opacity: 0.95,
            transform: `translate(${x * 0.53}px,${y * 0.42 + offset * 16}px) scale(1,1.6)`,
          },
          { opacity: 0, transform: `translate(${x}px,${y + Math.sin(i * 4) * 90}px) scale(1)` },
        ],
        { duration: duration * 0.83, delay: duration * 0.024 * i, easing: 'ease-out', fill: 'both' },
      )
      this.particles.set(dot, path)
      path.onfinish = () => {
        this.particles.delete(dot)
        dot.remove()
      }
    })
  }

  play(options: OpeningOptions, finish: () => void, cancel: () => void) {
    const { effect = 'light-trail', speed = 1, out = false } = options
    const rest = center(this.el)
    const fallback = { ...rest, y: rest.y + (effect === 'translate' ? 24 : 0) }
    const from = out ? options.destination ?? options.source : options.source
    const to = out ? options.destination && options.source : options.destination
    const src = from ? center(from) : fallback
    const dst = to ? center(to) : rest
    const travel = (t: number, transform: string) => {
      const x = dst.x - rest.x + (src.x - dst.x) * t
      const y = dst.y - rest.y + (src.y - dst.y) * t
      return !x && !y ? transform || 'none' : `translate(${x}px,${y}px) ${transform}`
    }
    const flip = effect === 'spring-flip'
    const trail = effect === 'light-trail'
    const frames: Keyframe[] = flip
      ? [
          {
            transform: travel(1, 'perspective(950px) rotateY(-65deg) rotateZ(-9deg) scale(.15)'),
            opacity: 0,
          },
          {
            offset: 0.63,
            transform: travel(0, 'perspective(950px) rotateY(9deg) rotateZ(1deg) scale(1.04)'),
            opacity: 1,
          },
          { offset: 0.83, transform: travel(0, 'perspective(950px) rotateY(-3deg) scale(.992)') },
          { transform: travel(0, ''), opacity: 1 },
        ]
      : trail ? [
          { transform: travel(1, 'scale(.09,.14)'), opacity: 0, borderRadius: '90px' },
          { offset: 0.51, transform: travel(0.19, 'scale(.74,.59)'), opacity: 0.94 },
          { offset: 0.8, transform: travel(0, 'scale(1.018,1.012)') },
          { transform: travel(0, ''), opacity: 1 },
        ]
      : effect === 'fade' ? [{ opacity: 0 }, { opacity: 1 }]
      : [
          { transform: travel(1, effect === 'scale' ? 'scale(.84)' : ''), opacity: 0 },
          { transform: travel(0, ''), opacity: 1 },
        ]
    const duration = (out ? 225 : flip ? 390 : trail ? 365 : 240) / speed
    if (!out && (flip || trail)) this.burst(src, dst, duration)
    const animation = this.el.animate(frames, {
      duration,
      easing: out ? 'ease-in' : 'cubic-bezier(.18,.68,.31,1)',
      direction: out ? 'reverse' : 'normal',
    })
    this.motion = animation
    animation.onfinish = finish
    animation.oncancel = cancel
  }
}

const flights = new WeakMap<HTMLElement, MotionHandle>()

/** Animate appearance or dismissal. Set hidden or remove the element in onFinish. */
export function animateOpening(el: HTMLElement, options: OpeningOptions = {}): MotionHandle {
  const { signal, speed = 1 } = options
  if (signal?.aborted) return { finished: Promise.resolve(), cancel() {}, finishSoon() {} }
  flights.get(el)?.cancel()
  const flight = new Flight(el, options.colors ?? colors)
  const handle = lifecycle(() => {
    flight.stop()
    flights.delete(el)
  }, () => flight.finishSoon(), signal)
  flights.set(el, handle)
  const finish = () => {
    if (flights.get(el) !== handle) return
    handle.cancel()
    options.onFinish?.()
  }
  try {
    if (!el.isConnected || !el.animate || reduced(el) || !(speed > 0 && Number.isFinite(speed))) finish()
    else flight.play(options, finish, handle.cancel)
  } catch (err) {
    handle.cancel()
    throw err
  }
  return handle
}

/** Desktop adapter. Its legacy speed argument is a duration multiplier. */
export class Opening {
  private handle?: MotionHandle
  private readonly el: HTMLElement
  private readonly source: HTMLElement
  private readonly palette: readonly string[]

  constructor(el: HTMLElement, source: HTMLElement, palette: readonly string[]) {
    this.el = el
    this.source = source
    this.palette = palette
  }

  get playing() { return !!this.handle }
  finishSoon() { this.handle?.finishSoon() }
  stop() {
    this.handle?.cancel()
    this.handle = undefined
  }

  play(kind: number, speed: number, out: boolean, finish: () => void) {
    this.stop()
    const handle = animateOpening(this.el, {
      effect: kind === 1 ? 'spring-flip' : 'light-trail',
      source: this.source, out, colors: this.palette, speed: speed > 0 ? 1 / speed : 0,
      onFinish: () => {
        this.handle = undefined
        finish()
      },
    })
    if (flights.get(this.el) !== handle) return
    this.handle = handle
    handle.finished.then(() => {
      if (this.handle === handle) this.handle = undefined
    })
  }
}
