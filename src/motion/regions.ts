import type { TransitionOptions } from './desktop.js'
import type { Region } from './renderer.js'

// Child regions overwrite their parent. Keep each window's descendants
// together in actual stacking order, even after the user changes focus.
export function measure({ playback, windows }: TransitionOptions, width: number, height: number) {
  const regions: Region[] = [{ x: 0, y: 0, w: width, h: height, r: 0 }]
  if (playback === 'Full Screen') return regions
  const cascade = playback === 'Cascade'

  function add(el: Element, parent?: number) {
    const box = el.getBoundingClientRect()
    if (box.width < 2 || box.height < 2 || box.right <= 0 || box.left >= width) return
    const clip = el.closest('main')?.getBoundingClientRect()
    const y = Math.max(box.top, clip?.top ?? box.top)
    const h = Math.min(box.bottom, clip?.bottom ?? box.bottom) - y
    if (h < 2 || y + h <= 0 || y >= height) return
    const face = el.shadowRoot?.querySelector('button') ?? el
    const r = parseFloat(getComputedStyle(face).borderTopLeftRadius) || 0
    regions.push({ x: box.x, y, w: box.width, h, r, parent })
  }

  function layer(root: Element | null, children: string) {
    if (!root) return
    const id = regions.length
    add(root)
    if (!cascade && regions.length > id) root.querySelectorAll(children).forEach(el => add(el, id))
  }

  if (!cascade) document.body.querySelectorAll('nav button, footer span').forEach(el => add(el))
  for (const window of windows) {
    layer(window, '.bar,.appicon,.bar strong,.bar button,h2,.sub,.row>*,#lens,.lens-controls label')
  }
  layer(document.body.querySelector('header'), '.brand,.tools button,#language,time')
  layer(document.body.querySelector('.lab'), 'label,select,button')
  return regions
}
