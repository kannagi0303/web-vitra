<h1 align="center">
  <img src="./vitra.svg" alt="" width="88" height="64"><br>
  Web Vitra
</h1>

<p align="center">
  <strong><a href="https://kannagi0303.github.io/web-vitra/">Live demo</a></strong>
  &nbsp;·&nbsp;
  <a href="https://kannagi0303.github.io/web-vitra/examples/">Examples</a>
</p>

Web Vitra is a collection of Lit 3 custom elements and browser effects. It runs in a regular HTML page.

## Run the examples

Run these commands from the root of the `web-vitra` repository. Use a Node.js version supported by the installed Vite release.

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

Open the address printed by Vite. The desktop is at `/`. Open **About → Examples** or go to `/examples/`.

| Example | What to try |
| --- | --- |
| [Studio](../examples/studio/index.html) | Move the glass panel, tune a light, play a transition and export HTML or JSON. |
| [Fieldwork](../examples/workspace.html) | Add a task, resize the editor, minimize a draft and resume editing. |
| [Tidepool](../examples/site/index.html) | Switch illustrated palettes, change the theme and export CSS variables. |
| [Theme preset](../examples/form.html) | Try validation, form reset, JSON output and a cancelable task. |
| [Two themes](../examples/index.html) | Change one panel independently or run two different transitions at the same time. |
| [Single button](../examples/button.html) | Import just the button and its dependencies. |

`npm run dev` serves the source desktop and the examples. The examples use the built library. Run `npm run build:lib` again after editing a component. A full build also copies the static examples into `dist/examples` with relative URLs.

## Use it in a plain HTML page

Copy the entire `dist/lib` directory next to this HTML file and serve both over HTTP. The directory includes shared modules, type declarations and license notices. Loading an entry registers its custom elements. No desktop styles or global theme setup are required.

```html
<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Two surfaces</title>
<vi-theme mode="dark" accent="#147e79">
  <vi-aura color="#78eaff" intensity="0.65" style="padding:32px;background:var(--vi-base)">
    <vi-panel data-vi-layer="window">
      <strong slot="header">Appearance</strong>
      <vi-button primary>Switch theme</vi-button>
    </vi-panel>
  </vi-aura>
</vi-theme>
<script type="module">
  import { transition } from './lib/index.js'
  const theme = document.querySelector('vi-theme')
  const button = document.querySelector('vi-button')
  button.onclick = () => transition(theme, {
    effect: 'glass-wave',
    playback: 'cascade',
    update() { theme.mode = theme.mode === 'dark' ? 'light' : 'dark' }
  })
</script>
```

## Use a bundler

The package is private and local. After building, a consuming project can reference the directory as a local dependency, for example `"web-vitra": "file:../web-vitra"` for sibling folders. Import `web-vitra` once for all elements, or pick the entries you need. Use a browser entry point in apps that also render on the server.

```js
import 'web-vitra/theme'
import 'web-vitra/button'
import { transition } from 'web-vitra/motion'
```

| Entry under `web-vitra/` | Contents |
| --- | --- |
| `theme` | Theme scope and tokens |
| `controls`, `components` | All controls. Components also includes the window. |
| `button`, `buttons`, `icon`, `spinner`, `toggle` | Base button, icon and round buttons, icons, spinner and toggle |
| `choice`, `options`, `fields`, `range` | Checkbox and radio, select and segments, text inputs, slider, progress and color |
| `layout`, `containers`, `tabs`, `popover`, `feedback` | All layout elements or the individual groups |
| `glass`, `lens`, `aura`, `motion`, `window` | Glass surfaces, lenses, pointer light, transitions and windows |

Use `npm run size` after a full build to measure the static imports of each entry. Each shared module counts once per entry. Gzip sizes assume separate compressed HTTP responses.

## Theme scopes

`vi-theme` accepts `mode="auto|light|dark"`, `surface="glass|flat"`, an `accent` CSS color, a positive `scale` multiplier and `motion="auto|reduce"`. Defaults are automatic color and motion preferences, glass, blue and scale 1. Set the same names as JavaScript properties. Inherit a theme through slots and open shadow roots, or nest another theme to define a separate palette.

Use `--vi-accent`, `--vi-ink`, `--vi-soft`, `--vi-base`, `--vi-panel`, `--vi-line` and `--vi-tile` for your own content. Set `--vi-font`, `--vi-ui-text`, `--vi-action-h`, `--vi-control-r`, `--vi-caption-h` and `--vi-frame-r` at the theme boundary to adjust sizing. Style individual parts with selectors such as `vi-button::part(button)`. A local `motion="reduce"` or OS setting skips motion.

## API guides

- [Forms, actions and framework examples](controls.md) includes [React](../examples/react/App.jsx) and [Vue](../examples/vue/App.vue).
- [Layout, overlays and windows](layout.md) covers slots, keyboard controls, sizing and lifecycle events.
- [Glass, lenses and Aura](glass-aura.md) covers material presets, optical parameters and pointer lighting.
- [Motion](motion.md) describes regions, layer order, snapshot limits and cancellation.

## Browser requirements

Use a modern browser with custom elements, Shadow DOM, constructable style sheets, CSS `light-dark()` and `color-mix()`, ResizeObserver, Pointer Events and Web Animations. Form integration uses ElementInternals. Overlays use native dialog and popover support. On browsers without popovers, fixed overlays may clip inside a transformed or filtered ancestor.

Glass uses CSS backdrop filtering and local SVG displacement maps. Some engines accept the filter syntax without drawing the distortion. Check this on your target devices. CSS blur, fill and edges provide a simpler surface when displacement is unavailable. Keep optical surfaces close to their displayed size. A large magnified lens needs a new pixel map when its shape or zoom changes.

For a desktop scene, drag a title bar, resize an edge, or click the active launcher to minimize. Use T for theme, G for surface, L for the lens inspector, R for replay and Escape to dismiss or minimize. The shortcuts belong to the example app.
