// A presentation-only copy. Cloning a registered custom element can run its
// constructor, register another light source, or reconnect window observers.
// A plain host with the same attributes, slots and styles stays passive.
function shell(source: Element, scoped: boolean): Element {
  if (!source.localName.includes('-') && !source.hasAttribute('is') && source !== document.body) {
    return source.cloneNode(false) as Element
  }

  const proxy = document.createElement('div')
  for (const attr of source.attributes) {
    if (attr.name !== 'is') proxy.setAttributeNS(attr.namespaceURI, attr.name, attr.value)
  }
  if (scoped) return proxy
  // The inline max-height string loses precision at fractional display scales.
  // Pin the settled border box using the same coordinates as the SVG mask.
  if (source.classList.contains('app-window')) {
    const { x, y, width, height } = source.getBoundingClientRect()
    Object.assign(proxy.style, {
      left: x + 'px',
      top: y + 'px',
      width: width + 'px',
      height: height + 'px',
      maxHeight: 'none',
    })
    return proxy
  }
  // :host rules still work on the surrogate. Freeze the host's outer layout
  // too, since a selector such as ".row vi-toggle" won't match a div.
  const style = getComputedStyle(source)
  for (const name of [
    'display',
    'box-sizing',
    'width',
    'height',
    'flex',
    'align-self',
    'order',
    'margin',
    'vertical-align',
    'transform',
    'opacity',
    'position',
    'z-index',
    'left',
    'top',
  ]) {
    proxy.style.setProperty(name, style.getPropertyValue(name))
  }
  return proxy
}

type AfterMount = () => void

function preserveState(source: Element, copy: Element, restore: AfterMount[]) {
  if (source instanceof HTMLCanvasElement && copy instanceof HTMLCanvasElement) {
    if (source.width && source.height) copy.getContext('2d')?.drawImage(source, 0, 0)
  } else if (source instanceof HTMLSelectElement && copy instanceof HTMLSelectElement) {
    for (const option of source.options) {
      copy.options[option.index]!.selected = option.selected
    }
  } else if (source instanceof HTMLInputElement && copy instanceof HTMLInputElement) {
    if (source.type !== 'file') copy.value = source.value
    // A cloned radio must not join the live radio group and uncheck a control.
    if (source.type === 'radio') copy.removeAttribute('name')
    copy.checked = source.checked
    copy.indeterminate = source.indeterminate
  } else if (source instanceof HTMLTextAreaElement && copy instanceof HTMLTextAreaElement) {
    copy.value = source.value
  }

  const { scrollLeft, scrollTop } = source
  if (scrollTop || scrollLeft)
    restore.push(() => {
      copy.scrollLeft = scrollLeft
      copy.scrollTop = scrollTop
    })

  if (source.matches('#art g, #halo')) {
    const animation = source.getAnimations().find((a) => 'animationName' in a)
    const time = animation?.currentTime
    if (time != null)
      restore.push(() => {
        const next = copy.getAnimations().find((a) => 'animationName' in a)
        if (next) next.currentTime = time
      })
  }
}

type StyleCopy = (source: Element, copy: Element) => void

function copyChildren(
  source: Element | ShadowRoot,
  target: Element | ShadowRoot,
  restore: AfterMount[],
  freeze?: StyleCopy,
) {
  for (const child of source.childNodes) {
    if (child instanceof Text) target.append(child.cloneNode())
    if (!(child instanceof Element) || child.matches(liveOnly)) continue
    if (freeze && child.matches('style,link,base,meta')) continue
    target.append(copyElement(child, restore, freeze))
  }
}

export function copyElement(source: Element, restore: AfterMount[], freeze?: StyleCopy): Element {
  const copy = shell(source, !!freeze)
  for (const attr of [...copy.attributes]) {
    if (/^on/i.test(attr.name) || attr.name === 'autofocus') copy.removeAttribute(attr.name)
  }
  freeze?.(source, copy)
  const shadow = source.shadowRoot
  if (shadow) {
    const root = copy.shadowRoot ?? copy.attachShadow({ mode: 'open' })
    if (!freeze) root.adoptedStyleSheets = shadow.adoptedStyleSheets.slice()
    copyChildren(shadow, root, restore, freeze)
  }
  copyChildren(source, copy, restore, freeze)
  preserveState(source, copy, restore)
  return copy
}

// Keep inspector, live lenses and the pointer pass over the transition.
const liveOnly =
  'script,template,iframe,object,embed,audio,video,[data-vi-defs],[data-vi-aura],[data-vi-motion]'
const desktopOnly =
  'style,link,#status,#hint,.picker,#inspector,#lensDock,#rimLight,.optic'

export function captureDesktop(body: HTMLElement): HTMLDivElement {
  const old = document.createElement('div')
  old.dataset.viPrevious = ''
  old.inert = true
  old.setAttribute('aria-hidden', 'true')
  old.className = body.className
  if (body.dataset.viTheme) old.dataset.viTheme = body.dataset.viTheme
  if (body.dataset.materialName) old.dataset.materialName = body.dataset.materialName

  const palette = getComputedStyle(body)
  for (const key of palette) {
    if (key.startsWith('--') && key !== '--vi-duration') old.style.setProperty(key, palette.getPropertyValue(key))
  }
  old.style.font = palette.font || '14px "Segoe UI", sans-serif'
  old.style.colorScheme = palette.colorScheme

  const restore: AfterMount[] = []
  for (const child of body.children) {
    if (!child.matches(liveOnly) && !child.matches(desktopOnly)) old.append(copyElement(child, restore))
  }
  // Mount outside body so the incoming .flat/.day selectors can't leak into
  // the old scene. Scroll positions need a laid out viewport before applying.
  document.documentElement.append(old)
  try {
    for (const apply of restore) apply()
    return old
  } catch (error) {
    old.remove()
    throw error
  }
}
