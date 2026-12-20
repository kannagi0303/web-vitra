import { LitElement, css, html, type CSSResultGroup, type PropertyDeclarations, type TemplateResult } from 'lit'
import { defineElement } from '../core/define.js'
import { createDisplacement, lensMap, supportsDisplacement } from './displacement.js'
import { glassStyles, type GlassMaterial } from './materials.js'
import { clamp } from './parameters.js'

const numeric = { type: Number, reflect: true, useDefault: true }

function bounded(value: number, min: number, max: number, fallback: number) {
  return Number.isFinite(value) ? clamp(value, min, max) : fallback
}

/** One optical surface. The sampled backdrop and the filter share a DOM tree. */
export class VitraGlass extends LitElement {
  static override properties: PropertyDeclarations = {
    material: { reflect: true },
    frost: { type: Number, reflect: true, attribute: 'blur' },
    saturation: { type: Number, reflect: true },
    density: { type: Number, reflect: true },
    refraction: numeric,
    thickness: numeric,
    radius: numeric,
    zoom: numeric,
    bezel: numeric,
    shine: numeric,
    stroke: numeric,
    angle: numeric,
    shadow: numeric,
    tint: numeric,
    ambient: numeric,
  }
  declare material?: GlassMaterial
  /** Attribute "blur". The element's native blur() method stays available. */
  declare frost?: number
  declare saturation?: number
  declare density?: number
  declare refraction: number
  declare thickness: number
  declare radius: number
  declare zoom: number
  declare bezel: number
  declare shine: number
  declare stroke: number
  declare angle: number
  declare shadow: number
  declare tint: number
  declare ambient: number

  static override styles: CSSResultGroup = [
    css`
      :host {
        display: block;
        box-sizing: border-box;
        position: relative;
        border-radius: var(--_vi-radius);
        color: var(--vi-ink, light-dark(#13263e, #f5f7ff));
        border: 1px solid var(--vi-line, light-dark(#28467829, #ffffff29));
        --_vi-tinted: color-mix(in srgb, var(--vi-accent, #3477eb) var(--_vi-tint),
          var(--vi-pane, light-dark(#deebff, #070f20)));
        --_vi-fill: color-mix(in srgb, var(--_vi-tinted)
                       var(--_vi-density), transparent);
        --_vi-paint: linear-gradient(var(--light), rgb(255 255 255 / calc(var(--_vi-ambient) * .15)),
          transparent 38%, rgb(255 255 255 / calc(var(--_vi-ambient) * .04))), var(--_vi-fill);
        background: var(--vi-window-bg, var(--_vi-paint));
        --_vi-filters: blur(var(--_vi-blur)) saturate(var(--_vi-sat));
        -webkit-backdrop-filter: var(--vi-window-filter, var(--_vi-filters));
        backdrop-filter: var(--vi-window-filter, var(--_vi-map, blur(0px)) var(--_vi-filters));
        box-shadow: var(--vi-window-shadow, 0 18px 54px #04112733, 0 3px 10px #04112711);
      }
      :host([hidden]) { display: none }
      :host::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
        background: var(--vi-button-sheen, linear-gradient(var(--light), #fff3, transparent 26%, transparent 75%, #c6eaff19));
        box-shadow: var(--vi-window-shadow, inset 0 0 0 var(--stroke) #e2f9ff9c, inset 0 0 var(--shade) #03183166);
        opacity: var(--shine);
      }
      @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
        :host { background-color: var(--vi-panel, light-dark(#f7fbffed, #101929ed)) }
      }
    `,
    glassStyles,
  ]

  private map?: ReturnType<typeof createDisplacement>
  private observer?: ResizeObserver
  private frame = 0

  constructor() {
    super()
    this.refraction = 0.65
    this.thickness = 6
    this.radius = 18
    this.zoom = 1
    this.bezel = 8
    this.shine = 0.32
    this.stroke = 1
    this.angle = 225
    this.shadow = 5
    this.tint = 0
    this.ambient = 0
  }

  override connectedCallback() {
    super.connectedCallback()
    if (!supportsDisplacement()) return
    this.map = createDisplacement(this)
    this.observer = new ResizeObserver(this.refresh)
    this.observer.observe(this, { box: 'border-box' })
    this.refresh()
  }

  override disconnectedCallback() {
    this.observer?.disconnect()
    this.map?.destroy()
    this.map = undefined
    this.style.removeProperty('--_vi-map')
    cancelAnimationFrame(this.frame)
    this.frame = 0
    super.disconnectedCallback()
  }

  protected override willUpdate() {
    const s = this.style
    s.setProperty('--_vi-radius', bounded(this.radius, 0, 16384, 18) + 'px')
    s.setProperty('--_vi-blur', this.frost != null && Number.isFinite(this.frost)
      ? clamp(this.frost, 0, 100) + 'px' : 'var(--vi-frost, 3px)')
    s.setProperty('--_vi-sat', this.saturation != null && Number.isFinite(this.saturation)
      ? clamp(this.saturation, 0, 300) + '%' : 'var(--vi-sat, 125%)')
    s.setProperty('--_vi-density', this.density != null && Number.isFinite(this.density)
      ? clamp(this.density, 0, 100) + '%' : 'var(--vi-density, 65%)')
    s.setProperty('--stroke', bounded(this.stroke, 0, 32, 1) + 'px')
    s.setProperty('--shade', bounded(this.shadow, 0, 64, 5) + 'px')
    s.setProperty('--shine', String(bounded(this.shine, 0, 1, 0.32)))
    s.setProperty('--light', bounded(this.angle, -360, 360, 225) + 'deg')
    s.setProperty('--_vi-tint', bounded(this.tint, 0, 1, 0) * 100 + '%')
    s.setProperty('--_vi-ambient', String(bounded(this.ambient, 0, 2, 0)))
    this.refresh()
  }

  // Coalesce resize and property updates. Moving a lens leaves the texture intact.
  private refresh = () => {
    if (!this.map || this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      const w = this.offsetWidth, h = this.offsetHeight
      if (!this.map || !w || !h) return
      const half = Math.min(w, h) / 2
      const radius = Math.min(half, parseFloat(getComputedStyle(this).borderTopLeftRadius) || 0)
      const bevel = Math.min(half, bounded(this.bezel, 0.5, 1024, 8))
      const bend = bounded(this.refraction, 0, 1, 0.65) * bounded(this.thickness, 0, 120, 6)
      const zoom = bounded(this.zoom, 1, 3, 1)
      const map = lensMap(this.map, w, h, radius, zoom, bevel, bend)
      this.style.setProperty('--_vi-map', map || 'blur(0px)')
    })
  }

  override render(): TemplateResult {
    return html`<slot></slot>`
  }
}

defineElement('vi-glass', VitraGlass)
declare global {
  interface HTMLElementTagNameMap { 'vi-glass': VitraGlass }
}
