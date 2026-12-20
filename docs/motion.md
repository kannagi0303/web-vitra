# Motion

Use `transition` for a state change inside a stable region. Use `animateOpening` to show or dismiss an element. Both work with regular HTML. Try the effects in [Studio](../examples/studio/index.html#motion).

## Change a region

This example can run next to the built `lib/` directory. A bundler can import the same functions from `web-vitra/motion`.

```html
<style>
  #scene { padding: 24px; background: #19243b; color: white; font: 16px system-ui }
  #scene.day { background: #d2f4fb; color: #143655 }
  article { border-radius: 16px; background: #7087af44; padding: 20px; margin-bottom: 16px }
  button { padding: 10px 16px }
</style>
<section id="scene">
  <article data-vi-layer>
    <h2>Reading light</h2>
    <p>Watch the background, card and toolbar change in sequence.</p>
  </article>
  <div data-vi-layer="toolbar"><button id="swap">Switch theme</button></div>
</section>
<script type="module">
  import { transition } from './lib/motion.js'
  const scene = document.querySelector('#scene')
  const swap = document.querySelector('#swap')
  swap.onclick = () => transition(scene, {
    effect: 'glass-wave',
    playback: 'cascade',
    organic: true,
    layerInterval: 145,
    update: () => scene.classList.toggle('day')
  })
</script>
```

Call `transition(scope, options)` on an HTML element or an open shadow root. Pass `document.body` for a viewport transition. The function captures the current appearance and calls `update` synchronously. Apply the new state in that callback. Load any async data first. Keep the root's position and size stable during playback.

| Option | Default | Meaning |
| --- | --- | --- |
| `update` | required | Synchronous state change |
| `effect` | `glass-wave` | Effect ID from the table below |
| `playback` | `full-screen` | One of the four region modes |
| `organic` | `true` | Vary wave shape and timing on each run |
| `speed` | 1 | Set 0.25 for quarter speed or 0 to skip animation |
| `direction` | `left` | `left`, `right`, `up` or `down` for directional sweeps |
| `origin` | scope center | Element center or client coordinates `{ x, y }` for ripple and full-region radial effects |
| `layerInterval` | 145 | Base delay between cascade layers in ms |
| `layers` | automatic | Array of visible elements in back-to-front order |
| `signal` | optional | AbortSignal for cancellation |

| Effect | Base duration at normal speed |
| --- | ---: |
| `glass-wave` | 720 ms |
| `liquid-morph` | 810 ms |
| `organic-dissolve` | 760 ms |
| `radial-reveal` | 590 ms |
| `light-sweep` | 530 ms |
| `ink-spread` | 870 ms |
| `pixel-dissolve` | 630 ms |
| `aurora` | 840 ms |
| `soft-fade` | 395 ms |

The exported `effects` array also provides display names. Layered modes shorten each effect and add the relevant delay. Set `organic: false` to compare repeatable runs.

- `full-screen` uses one mask for the selected scope, including a small container.
- `simultaneous` starts the regional masks together.
- `cascade` starts at the background, moves through windows by z-index, then reaches the toolbar. Controls stay with their layer.
- `ripple` delays regions according to distance from the origin.

Mark surfaces with `data-vi-layer`. The engine detects `vi-window`, `vi-toolbar` and `role="toolbar"`. Mark a custom toolbar with `data-vi-layer="toolbar"`. Use `data-vi-layer="background"` to keep artwork with the base. For simultaneous and ripple playback, add `data-vi-control` on custom controls.

## Open and dismiss

```html
<button id="launch">Toggle details</button>
<section id="details" hidden>Details for this order</section>
<script type="module">
  import { animateOpening } from './lib/motion.js'
  const launch = document.querySelector('#launch')
  const details = document.querySelector('#details')
  let open = false
  launch.onclick = () => {
    open = !open
    details.hidden = false
    animateOpening(details, {
      effect: 'spring-flip',
      source: launch,
      out: !open,
      onFinish: () => { details.hidden = !open }
    })
  }
</script>
```

`animateOpening(element, options)` supports `light-trail` (default), `spring-flip`, `fade`, `scale` and `translate`. Place the element at its resting position before opening it. Pass `source` or `destination` as an element or a point in client coordinates. A closing animation with `out: true` returns to the source when no destination is supplied. Fade only animates opacity. The trail and flip accept a `colors` array for their opening particles. `speed` and `signal` work like the transition options.

## Completion and limits

Both functions return a handle. Call `finishSoon()` to accelerate the remainder, `cancel()` to remove the animation, or `await handle.finished` to wait for cleanup after completion or cancellation. The optional opening callback `onFinish` runs after normal completion, including a reduced-motion skip. Cancellation skips that callback.

An already aborted signal skips the call, including the update. Canceling a running transition keeps the committed state. Starting another transition on the same scope replaces the first one. Separate scopes can run independently. Viewport resizing and scrolling through the captured area can end a reveal early. The system's reduced-motion preference and a zero `--vi-duration` skip playback.

Snapshots preserve common form values, canvas pixels, scroll offsets and open shadow trees. Closed roots, video frames and embedded documents are outside the snapshot contract. The engine needs SVG CSS masks to display a reveal. Complex stacking, custom pseudo-elements or layout changes may differ from the live document.
