# Glass, lenses and Aura

[Open the Studio example](../examples/studio/index.html#glass) to tune a surface or a pointer light. Serve the examples over HTTP after running `npm run build`. A bundler can import `web-vitra/glass` and `web-vitra/aura` separately.

## A working surface

Save this page next to the built `lib/` folder. Move the lens over the numbers. Use the arrow keys while it has focus. The checkbox locks it so clicks reach the surface below.

```html
<style>
  vi-aura {
    display: block;
    padding: 48px 18px;
    min-height: 220px;
    background: repeating-linear-gradient(65deg, #40519e, #439ca8 72px, #efae83 100px);
  }
  vi-glass { max-width: 360px; padding: 24px }
  vi-lens { left: 36px; top: 68px; width: 160px; height: 96px }
  strong { font: 600 36px system-ui }
</style>
<vi-theme mode="dark">
  <vi-aura color="#78eaff" intensity="0.65">
    <vi-glass material="crystal" blur="2" refraction="0.65" thickness="12" radius="18">
      <strong>01 23 45 67</strong>
      <p data-aura>Move the lens to read the scale.</p>
      <button id="frost">Change blur</button>
    </vi-glass>
    <vi-lens aria-label="Reading lens" zoom="1.5"></vi-lens>
  </vi-aura>
  <label><input id="lock" type="checkbox"> Lock lens</label>
</vi-theme>
<script type="module">
  import './lib/index.js'
  const pane = document.querySelector('vi-glass')
  const lens = document.querySelector('vi-lens')
  document.querySelector('#frost').onclick = () => {
    pane.frost = pane.frost === 2 ? 8 : 2
  }
  document.querySelector('#lock').onchange = event => {
    lens.locked = event.target.checked
  }
</script>
```

## Glass and lens properties

`vi-glass` accepts arbitrary slotted content. Put colors, images or text behind it so there is something to refract. `vi-lens` extends the same surface and starts with a clear fill, 5% density, 120% saturation and zero blur. Set `material` on a lens to apply a preset. A glass panel inherits theme values when no material is specified.

| Material | Blur in px | Density | Saturation | Tint |
| --- | ---: | ---: | ---: | --- |
| `panel` | 3 | 65% | 125% | None |
| `crystal` | 0 | 47% | 115% | 8% cyan |
| `frost` | 10 | 69% | 98% | 12% blue |
| `dusk` | 6 | 71% | 110% | 30% violet |

Read the presets from `glassMaterials`. Explicit numeric attributes override the preset. Remove the attribute to restore the preset. The JS property name matches the HTML attribute except for `blur`, which uses `.frost` to preserve the native `.blur()` method.

| Attribute | Range or unit | Glass default | Lens default |
| --- | --- | ---: | ---: |
| `blur` | 0–100 px | preset | 0 |
| `density` | 0–100 percent | preset | 5 |
| `saturation` | 0–300 percent | preset | 120 |
| `refraction` | 0–1 | 0.65 | 0.72 |
| `thickness` | 0–120 px, scales optical displacement | 6 | 13 |
| `bezel` | width of the curved edge in px | 8 | 34 |
| `radius` | corner radius in px | 18 | 44 |
| `zoom` | 1–3 | 1 | 1.18 |
| `stroke` | 0–32 px | 1 | 2 |
| `shine` | 0–1 | 0.32 | 0.77 |
| `shadow` | inner shadow, 0–64 px | 5 | 13 |
| `angle` | −360 to 360 degrees | 225 | 225 |
| `tint` | 0–1 mix with the theme accent | 0 | 0 |
| `ambient` | 0–2 | 0 | 0.95 |

Use CSS for width and height. Each lens moves within its positioned parent. Set `position: fixed` to use the viewport. Drag with a pointer, press an arrow for 4 px, or hold Shift for 20 px. Call `lens.moveTo(x, y)` with local CSS pixels. The bubbling, composed `vi-move` event carries `detail.x` and `detail.y`. The boolean `locked` attribute disables pointer and keyboard input. Multiple lenses keep separate positions, filters and locks.

For custom windows, `attachRim(element)` updates the `--refraction` CSS variable as the element resizes. Include it in `backdrop-filter` after a blur. Call the returned cleanup function when you remove the window.

## Aura

Wrap a region in `vi-aura`. Give it a height if all children are absolutely positioned. Native buttons, text fields, select menus, progress bars, summaries and controls inside open shadow roots participate automatically. A Lit component with a closed root can call `new AuraController(this)` in its constructor.

| Attribute | Default | Meaning |
| --- | --- | --- |
| `color` | `#ffffff` | Three or six hex digits after # |
| `intensity` | 1 | Rim brightness from 0 to 1.8 |
| `reach` | 110 | Light radius from 1 to 300 CSS px |
| `falloff` | 0.5 | Edge decay from 0.1 to 1 |
| `smoothing` | 0 | Pointer lag from 0 to 100 ms |
| `response` | 0 | Fade response from 0 to 450 ms |
| `disabled` | absent | Turn the light off |

Mark a custom target with `data-aura` or use `data-aura="lip"` for a softer edge. Use `data-aura-layer` on a floating pane to cover rim light from lower layers. Use `data-aura-clip` to clip descendants to a scrolling container. The wrapper tracks size changes and scrolling and releases its observers when removed. Reduced motion disables smoothing and fading.

## Rendering limits

SVG displacement depends on the browser's support for SVG URLs in `backdrop-filter`. A browser may accept the syntax and display only the CSS blur or tint. Large surfaces above 16,777,216 CSS pixels skip displacement. The map uses a local PNG data URL, so the page's image policy must allow that format. Each live surface owns its own filter. A moving lens reuses its map. Resizing a surface or changing its optical geometry regenerates it.

Aura paints rounded rectangles and respects the window order within each region. Complex masks, rotated controls and separate browser top layers can differ from the painted outline.
