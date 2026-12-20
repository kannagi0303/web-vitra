# Layout, overlays and windows

[Open Fieldwork](../examples/workspace.html) to see these elements in a task workspace. Changes in the demo last for the current page session.

Load `../dist/lib/index.js` from an example page after building Web Vitra. A bundler can import `web-vitra/layout` for containers and overlays, `web-vitra/window` for windows, or `web-vitra` for the whole library. The examples below assume the full library.

## Arrange content

```html
<vi-theme mode="light">
  <vi-panel>
    <h2 slot="header">Library</h2>
    <vi-toolbar aria-label="Library actions">
      <button type="button">Open</button>
      <vi-divider vertical></vi-divider>
      <vi-button primary>New item</vi-button>
    </vi-toolbar>
    <vi-tabs value="recent" label="Library views">
      <div label="Recent" value="recent">
        <vi-scroll-area style="max-height: 16rem" role="region" aria-label="Recent files">
          <vi-card>
            <strong slot="header">Sketches</strong>
            Three saved drafts
          </vi-card>
        </vi-scroll-area>
      </div>
      <div label="Saved" value="saved">No saved items yet.</div>
    </vi-tabs>
    <small slot="footer">Local collection</small>
  </vi-panel>
</vi-theme>
```

| Element | Content and interaction |
| --- | --- |
| `vi-panel`, `vi-card` | Optional `header` and `footer` slots around the default content. A card uses the tile color and a small shadow. Set `--vi-panel-padding` for either. |
| `vi-toolbar` | Place buttons and links directly inside. Left and Right cycle through them. Use `vertical` and `aria-orientation="vertical"` for Up and Down. Set `--vi-toolbar-padding` for spacing. |
| `vi-sidebar` | A vertical navigation region. Give it an `aria-label` and add your links. Mark the current link with `aria-current="page"`. |
| `vi-divider` | A separator. Set `vertical` in a horizontal toolbar. |
| `vi-scroll-area` | Set a height or maximum height. It receives keyboard focus and clips Aura effects. |
| `vi-tabs` | Each direct child supplies one panel. Give each a `label` and a unique, stable `value`. Use `disabled` to skip a panel. The element manages its children's slot names. |

Style containers directly on the host. Tabs also expose `tabs`, `tab` and `panel` CSS parts. Left, Right, Home and End select enabled tabs. User selection emits a bubbling `change` event. Read `tabs.value`. Check `event.target === tabs` if the panels also contain form controls.

## Anchored overlays

```html
<vi-tooltip text="Save this view">
  <vi-icon-button icon="star" label="Save view"></vi-icon-button>
</vi-tooltip>

<vi-popover placement="bottom">
  <button type="button" slot="trigger">Details</button>
  <p>Three items were updated today.</p>
</vi-popover>

<vi-dropdown>
  <button type="button" slot="trigger">Actions</button>
  <vi-menu aria-label="Item actions">
    <button type="button" id="rename">Rename</button>
    <button type="button" id="archive">Archive</button>
  </vi-menu>
</vi-dropdown>
```

- `vi-tooltip` shows its `text` on hover and focus. Keep the trigger accessible without the tooltip. Put essential instructions in visible text.
- `vi-popover` and `vi-dropdown` use a direct child in the `trigger` slot. Other children appear in the floating surface. Use a focusable trigger. A dropdown accepts Arrow Down to open.
- Put native buttons or links directly in `vi-menu`. Up, Down, Home and End move focus. Handle each item's click to implement the action. Choosing an item closes its dropdown.
- Use `open`, `show()`, `hide()` or `toggle()` on the wrapper. Escape dismisses an open overlay. Focus or pointer activity outside it also dismisses it. Choose `placement="top"` or `"bottom"`. The surface stays inside the viewport when space permits.

The overlay wrappers expose the `surface` CSS part. Style the menu and its children directly. These overlays use the browser's popover layer where available. In the fixed-position fallback, ancestor transforms or clipping can affect placement.

## Dialogs and status

```html
<button type="button" id="ask">Archive item</button>
<vi-dialog id="confirm" label="Archive this item?" close-label="Dismiss">
  <p>You can restore it later.</p>
  <button type="button" slot="actions" id="keep">Keep</button>
  <button type="button" slot="actions" id="accept">Archive</button>
</vi-dialog>
<vi-toast id="notice" duration="2400"></vi-toast>
<script type="module">
  const box = document.querySelector('#confirm')
  document.querySelector('#ask').onclick = () => box.show()
  document.querySelector('#keep').onclick = () => box.close()
  document.querySelector('#accept').onclick = () => box.close('archive')
  box.addEventListener('vi-close', event => {
    if (event.target === box && event.detail === 'archive') {
      document.querySelector('#notice').show('Archive confirmed')
    }
  })
</script>
```

`vi-dialog` uses a native modal dialog. Pass a `label` or fill the `title` slot. The default slot holds the body. Use `actions` for footer controls. Set `open` or call `show()`. Escape and the close button dismiss the dialog. Calling `close(value)` returns that string in the bubbling `vi-close` event's `detail`. CSS parts are `surface`, `header` and `actions`.

`vi-toast` shows a status message without moving focus. Call `show(message)`, or use `show()` with slotted text. It hides after 3000 ms by default. Use `duration="0"` and `hide()` for manual control. Keep actions outside the toast. Style `::part(surface)` or set `--vi-toast-bottom`.

## Windows

Use a positioned parent with a real height as the work area. Sibling windows share a stacking order. A window is nonmodal, so users can activate another window while it stays open.

```html
<vi-theme mode="dark">
  <button type="button" id="launch">Open settings</button>
  <div style="position: relative; height: 360px; overflow: hidden">
    <vi-window id="settings" title="Settings" material="panel" effect="light-trail"
      draggable resizable minimizable maximizable hidden style="top: 20px; left: 20px">
      <span slot="title">Workspace settings</span>
      <button type="button" slot="actions" id="defaults">Reset</button>
      <vi-checkbox id="guides" checked>Show guides</vi-checkbox>
    </vi-window>
  </div>
</vi-theme>
<script type="module">
  const win = document.querySelector('#settings')
  const launch = document.querySelector('#launch')
  launch.onclick = () => win.show(launch)
  document.querySelector('#defaults').onclick = () => {
    document.querySelector('#guides').checked = true
  }
  win.shortcuts = { Escape: 'minimize', 'Ctrl+Enter': 'maximize', 'Ctrl+Shift+Enter': 'restore' }
  win.addEventListener('vi-resize', event => {
    if (event.target === win) console.log(event.detail.width, event.detail.height)
  })
</script>
```

A plain `vi-window` with only default content acts as a surface. Add a `title` to get a frame. Use the `title` slot for rich text and `actions` for extra controls. Set `aria-label` when the accessible name should differ from the title. A direct child with `slot="titlebar"` replaces the entire built-in header. Supply your own controls, accessible name, touch styling and scrolling body in this case. Add `data-no-drag` to interactive regions in a custom title bar.

| API | Behavior |
| --- | --- |
| `draggable`, `resizable` | Drag the title bar or resize with the four sides and four corners. Movement can extend beyond the work area while keeping part of the caption reachable. |
| `minimizable`, `maximizable` | Show the corresponding controls. Double-click the title bar to toggle maximize when enabled. |
| `material`, `effect` | Choose `panel`, `crystal`, `frost` or `dusk`. The opening effect defaults to `scale`. Other choices are `light-trail`, `spring-flip`, `fade` and `translate`. |
| `show(source?)`, `activate()` | Show and focus the window. An optional source element anchors the animation. Use `activate()` to raise an already visible window. |
| `minimize()`, `close()` | Animate and hide the window. Both keep its DOM and field values. Call `show()` to reopen it. Remove it yourself if you need to discard it. |
| `maximize()`, `restore()` | Fill the work area or restore the previous bounds. Restoring a hidden window shows it. |
| `bounds`, `minimum`, `fit()` | Assign a function returning `{ left, top, width, height }` in offset-parent pixels. Set `minimum` to `{ width, height }` for resizing. Call `fit()` after changing these settings. |
| `speed`, `finishSoon()` | Set the playback rate as a property. Call `finishSoon()` to shorten a running animation. |

The active window handles shortcuts when focus is inside it. Escape minimizes a minimizable window by default. Assign an empty object to `shortcuts` to disable this. Key names use `KeyboardEvent.key` with modifiers in Ctrl, Alt, Shift, Meta order. Dragging and edge resizing are pointer interactions. Provide buttons for keyboard users who need a particular position or size.

Listen directly on the window for cancelable `vi-before-close` and `vi-before-minimize` events. Use `preventDefault()` to keep it visible. The events `vi-activate`, `vi-minimize`, `vi-maximize`, `vi-restore`, `vi-close`, `vi-move` and `vi-resize` bubble across shadow roots. Move and resize events carry the new bounds in `detail`. Check the event target when nesting dialogs or windows.

The standard frame exposes `titlebar`, `title`, `body`, `minimize`, `maximize`, `close` and `resize-handle` parts. Set `--vi-caption-h` for the header height or `--vi-window-padding` for content padding. Read [glass and lenses](glass-aura.md) and [motion](motion.md) for the underlying effects.
