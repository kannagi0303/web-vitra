<h1 align="center">
  <img src="./vitra.svg" alt="" width="88" height="64"><br>
  Web Vitra
</h1>

<p align="center">
  <strong><a href="https://kannagi0303.github.io/web-vitra/">Live demo</a></strong>
  &nbsp;·&nbsp;
  <a href="https://kannagi0303.github.io/web-vitra/examples/">Examples</a>
</p>

Web Vitra is a Web Components library built with Lit 3. Add glass effects, dynamic lighting, and smooth transitions to any HTML page.

## Try the examples

| Live demo | What to try | Source |
| --- | --- | --- |
| [Studio](https://kannagi0303.github.io/web-vitra/examples/studio/) | Adjust the glass and lighting. Copy the HTML or JSON. | [Studio files](../examples/studio/) |
| [Transitions](https://kannagi0303.github.io/web-vitra/examples/studio/#motion) | Compare nine effects and change the playback speed. | [Motion settings](../examples/studio/settings.js) |
| [Fieldwork](https://kannagi0303.github.io/web-vitra/examples/workspace.html) | Add a task. Minimize the editor and reopen your draft. | [Workspace](../examples/workspace.html) |
| [Tidepool](https://kannagi0303.github.io/web-vitra/examples/site/) | Pick a landscape. Copy a color or download the palette as CSS. | [Site files](../examples/site/) |
| [Theme preset](https://kannagi0303.github.io/web-vitra/examples/form.html) | Create a preset, view its JSON, or cancel a task. | [Form](../examples/form.html) |
| [Two themes](https://kannagi0303.github.io/web-vitra/examples/#themes) | Change one panel or switch both themes at once. | [Theme panels](../examples/index.html) |
| [Buttons](https://kannagi0303.github.io/web-vitra/examples/button.html) | See how one import adds Save and Cancel buttons. | [Buttons](../examples/button.html) |

## Run locally

Use Node.js 24, the version we use to build the demo. Run these commands in the project folder.

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

Open the URL that Vite prints. Select **About → Examples** on the desktop or go to `/examples/`.

For development, run `npm run dev` after the first build. The desktop loads the source files. The examples use `dist/lib`, so run `npm run build:lib` after you edit a component. Run `npm run build` to update the full site in `dist/`.

## Use it in a plain HTML page

Save the code below as `index.html`. Copy the whole `dist/lib` folder next to it as `lib/`. Serve both over HTTP. Click **Switch theme** to see the glass wave.

The import below registers all Web Vitra elements. You can use them without the desktop styles or a global theme.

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

Web Vitra is not published on npm. Build it locally first. If your app and `web-vitra` share a parent folder, run `npm install ../web-vitra` in your app.

Import `web-vitra` to register all elements, or import only the modules you need. If your app uses server-side rendering, load these modules in the browser.

```js
import 'web-vitra/theme'
import 'web-vitra/button'
import { transition } from 'web-vitra/motion'
```

| Entry under `web-vitra/` | Contents |
| --- | --- |
| `theme` | Theme scope and tokens |
| `controls`, `components` | Both include all controls. `components` also includes the window. |
| `button`, `buttons`, `icon`, `spinner`, `toggle` | Base button, icon and round buttons, icons, spinner and toggle |
| `choice`, `options`, `fields`, `range` | Checkbox and radio, select and segments, text inputs, slider, progress and color |
| `layout`, `containers`, `tabs`, `popover`, `feedback` | All layout elements or the individual groups |
| `glass`, `lens`, `aura`, `motion`, `window` | Glass surfaces, lenses, pointer light, transitions and windows |

After a full build, run `npm run size` to check the size of each entry and its static imports. The report counts shared modules once per entry and measures gzip size per file.

## Theme scopes

Wrap components in `<vi-theme>` to give them a shared theme. It works through slots and open shadow roots. Nest another `<vi-theme>` to style one section separately.

Use the same names for HTML attributes and JavaScript properties.

| Setting | Values | Default |
| --- | --- | --- |
| `mode` | `auto`, `light`, `dark` | `auto` |
| `surface` | `glass`, `flat` | `glass` |
| `accent` | Any CSS color | Blue |
| `scale` | Any positive number | `1` |
| `motion` | `auto`, `reduce` | `auto` |

- Use `--vi-accent`, `--vi-ink`, `--vi-soft`, `--vi-base`, `--vi-panel`, `--vi-line` and `--vi-tile` for your own content.
- Set `--vi-font`, `--vi-ui-text`, `--vi-action-h`, `--vi-control-r`, `--vi-caption-h` and `--vi-frame-r` at the theme boundary to adjust sizing.
- Style individual parts with selectors such as `vi-button::part(button)`.
- Set `motion="reduce"` to skip animations. Web Vitra also respects the system setting for reduced motion.

## API guides

- [Forms and actions](controls.md) with examples for [React](../examples/react/App.jsx) and [Vue](../examples/vue/App.vue).
- [Layout, overlays and windows](layout.md) covers slots, keyboard controls, sizing and lifecycle events.
- [Glass, lenses and Aura](glass-aura.md) covers material presets, optical parameters and pointer lighting.
- [Motion](motion.md) describes regions, layer order, snapshot limits and cancellation.

## Browser requirements

Use a browser that supports these features.

- **Components** use custom elements, Shadow DOM, and constructable style sheets.
- **Themes** use CSS `light-dark()` and `color-mix()`.
- **Interaction and motion** use `ResizeObserver`, Pointer Events, and Web Animations.
- **Forms** use `ElementInternals`.
- **Overlays** use native dialogs and popovers. Without popover support, a parent with a CSS transform or filter can clip a fixed overlay.

Glass uses CSS backdrop filters and local SVG displacement maps. Some browsers accept the filters but skip the distortion. You still see the blur, fill, and edges. Check the effect on your target devices.

Keep glass surfaces close to their display size. A large lens needs a new pixel map each time you change its shape or zoom.

## Desktop shortcuts

Drag a window by its title bar. Drag an edge to resize it. Click the active app icon to minimize the window.

These shortcuts apply only to the desktop demo.

| Key | Action |
| --- | --- |
| `T` | Switch between light and dark themes |
| `G` | Switch between glass and flat surfaces |
| `L` | Open the lens inspector |
| `R` | Replay the animation |
| `Esc` | Dismiss the overlay or minimize the window |
