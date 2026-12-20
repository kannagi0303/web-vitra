# Controls

[Try the theme preset form](../examples/form.html). Build Web Vitra with `npm run build` and serve the project with `npm run dev`. Open `/examples/form.html`. The example uses the built library and keeps form data in your browser.

## Register the elements

In a browser, load the local module once. Keep its shared chunks in the same folder.

```html
<script type="module" src="../dist/lib/index.js"></script>
<vi-theme mode="dark" surface="glass" accent="#3477eb">
  <vi-button primary icon="check">Apply</vi-button>
  <vi-toggle checked label="Preview"></vi-toggle>
</vi-theme>
```

In an app that already has Web Vitra as a dependency, use `import 'web-vitra'`. For a page with only buttons, use `import 'web-vitra/button'`.

## Actions

| Element | Options | CSS parts |
| --- | --- | --- |
| `vi-button` | `primary`, `icon`, `variant`, `state`, `loading`, `disabled`, `type` | `button`, `icon`, `spinner` |
| `vi-icon-button`, `vi-round-button` | Same options. Use a short label or an icon. | `button`, `icon`, `spinner` |
| `vi-icon` | Use `name` for a built-in icon or pass your own SVG as a child. Add `label` for nondecorative icons. | `base`, `icon` |
| `vi-spinner` | Set `label` to describe the task. | `spinner` |

A button uses `type="button"` by default. Use `type="submit"` or `type="reset"` inside a form. Set `variant` to `default`, `compact`, `surface`, or `solid`. Give icon-only buttons a `label` or `aria-label`.

```html
<vi-button state="ready">Start</vi-button>
<vi-button state="disabled">Disabled</vi-button>
<vi-button state="loading">Saving</vi-button>
<vi-button state="cancel">Cancel</vi-button>
```

The `loading` state shows a spinner and blocks activation. The `cancel` state keeps the button active and emits a bubbling `cancel` event on activation. Your event handler stops the task and sets the next state.

Built-in icon names include `search`, `check`, `chevron-down`, `plus`, `minus`, `close`, `settings`, `menu`, `arrow-right`, `star`, `play`, `pause`, `heart`, `sun`, and `moon`.

## Fields

| Element | Value and settings | CSS parts |
| --- | --- | --- |
| `vi-toggle` | Boolean `.checked`. Set `label` for its accessible name. | `button` |
| `vi-checkbox`, `vi-radio` | Boolean `.checked`. Use text children as visible labels. Radios share a group by form, tree and nonempty `name`. | `input`, `label` |
| `vi-select` | String `.value`. Supply native `option` children. | `select` |
| `vi-segmented` | String `.value`. Each `option` becomes a radio segment. | `group`, `segment`, `input` |
| `vi-input` | String `.value`. Choose `type` such as `text`, `email`, `number` or `date`. Supports `pattern`, `min`, `max`, `step`. | `input` |
| `vi-textarea` | String `.value`. Defaults to 3 rows. Use `rows` to change it. | `textarea` |
| `vi-slider` | Number `.value`. Defaults to 50 with `min="0"`, `max="100"`, `step="1"`. | `input` |
| `vi-color-picker` | Six-digit hex string, such as `#3477eb`. Opens the browser color picker. | `input` |
| `vi-progress` | Number `.value`. Defaults to a range of 0 to 100. Supports `min`, `max`, `indeterminate`. Display only. | `progress` |

Both text fields support `readonly`, `placeholder`, `autocomplete`, `minlength` and `maxlength`. Use an explicit, stable `value` for each option if its text changes.

## Forms and keyboard

Use `name` for fields that belong in `FormData`. Unchecked boxes, radios and toggles are omitted. Their default checked value is `on`. Disabled controls are omitted. Use `required`, `setCustomValidity(message)`, `checkValidity()` and `reportValidity()` with standard HTML forms. Reset restores initial values. Form integration needs browser support for form-associated custom elements.

```html
<form id="preferences">
  <label for="person">Name</label>
  <vi-input id="person" name="person" required></vi-input>
  <vi-select label="Size" name="size" value="m">
    <option value="s">Small</option>
    <option value="m">Medium</option>
  </vi-select>
  <vi-checkbox name="alerts" checked>Alerts</vi-checkbox>
  <vi-button type="reset">Reset</vi-button>
  <vi-button primary type="submit">Save</vi-button>
</form>
<output id="summary"></output>
<script type="module">
  const form = document.querySelector('#preferences')
  form.addEventListener('submit', event => {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(form))
    document.querySelector('#summary').textContent = JSON.stringify(values)
  })
</script>
```

Use Tab to move between controls. Use Space to toggle a choice and arrow keys to change a radio, segment or slider. A button accepts Enter or Space. Listen for bubbling `input` and `change` events on the control or its parent. Read `event.target.value` or `event.target.checked`. When you set a property in JavaScript, await `element.updateComplete` before reading the form or layout.

Style the host with theme variables. Use `::part()` for a specific inner element.

```css
vi-input { --vi-input-h: 30px; --vi-input-r: 8px; }
vi-button::part(button) { min-width: 96px; }
vi-icon { --vi-icon-size: 18px; }
vi-spinner { --vi-spinner-size: 20px; }
```

## React and Vue

Build Web Vitra first. In an existing Vite app, add the local package with `npm install /path/to/web-vitra`. Use the actual folder path on your machine.

- **React 19** — Use [App.jsx](../examples/react/App.jsx) in your app. The example handles the slider with `onInput` and commits a theme update inside `flushSync`.
- **Vue 3** — Use [App.vue](../examples/vue/App.vue). Merge the `isCustomElement` setting from [vite.config.js](../examples/vue/vite.config.js) into your Vue plugin configuration and restart Vite. It tells the compiler that tags starting with `vi-` are custom elements.

Both examples use the same `transition()` API and cancel the animation on unmount.
