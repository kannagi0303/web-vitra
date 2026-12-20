export interface WindowBounds {
  left: number
  top: number
  width: number
  height: number
}

export const edges = ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw'] as const
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function workArea(el: HTMLElement): WindowBounds {
  const parent = el.offsetParent
  if (parent instanceof HTMLElement && parent !== document.body)
    return { left: parent.scrollLeft, top: parent.scrollTop, width: parent.clientWidth, height: parent.clientHeight }
  return { left: 0, top: 0, width: innerWidth, height: innerHeight }
}

export function measure(el: HTMLElement): WindowBounds {
  return { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight }
}

export function place(el: HTMLElement, box: WindowBounds, size = true) {
  el.style.left = box.left + 'px'
  el.style.top = box.top + 'px'
  if (size) {
    el.style.width = box.width + 'px'
    el.style.height = box.height + 'px'
  }
}

// Keep at least part of the caption reachable while allowing a window to
// extend past either side of a desktop. Resize only the grabbed edges.
export function adjust(box: WindowBounds, area: WindowBounds, edge: string, dx: number, dy: number,
                       minimum: {width: number; height: number}) {
  const right = area.left + area.width, bottom = area.top + area.height
  const minW = Math.min(area.width, minimum.width), minH = Math.min(area.height, minimum.height)
  let { left, top, width, height } = box
  const grip = Math.min(156, width, area.width)
  if (!edge) {
    left = clamp(left + dx, area.left + grip - width, right - Math.min(68, grip))
    top = clamp(top + dy, area.top, bottom - 32)
  } else {
    if (edge.includes('w')) {
      width = clamp(width - dx, minW, Math.min(area.width, left + width - area.left))
      left += box.width - width
    }
    if (edge.includes('n')) {
      height = clamp(height - dy, minH, top + height - area.top)
      top += box.height - height
    }
    if (edge.includes('e')) width = clamp(width + dx, minW, Math.min(area.width, right - left))
    if (edge.includes('s')) height = clamp(height + dy, minH, bottom - top)
  }
  return { left, top, width, height }
}
