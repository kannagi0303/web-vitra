import type { SliderSpec } from '../core/slider.js'

export const lensParams = [
  ['bend', 'Refraction', 0, 100, 72, '%'],
  ['zoom', 'Zoom', 100, 180, 118, '×'],
  ['bezel', 'Edge width', 4, 110, 48, 'px'],
  ['thickness', 'Thickness', 0, 60, 18, 'px'],
  ['radius', 'Corner radius', 0, 135, 65, 'px'],
  ['border', 'Rim stroke', 0, 12, 4, 'px'],
  ['shine', 'Highlight', 0, 160, 100, '%'],
  ['angle', 'Light angle', 0, 360, 225, '°'],
  ['blur', 'Frost', 0, 16, 0, 'px'],
  ['tint', 'Accent tint', 0, 80, 0, '%'],
  ['width', 'Width', 150, 740, 394, 'px'],
  ['height', 'Height', 96, 444, 270, 'px'],
] as const satisfies readonly SliderSpec[]

export const opticParams = [
  ...lensParams,
  ['alpha', 'Opacity', 0, 95, 5, '%'],
  ['sat', 'Saturation', 0, 250, 120, '%'],
  ['shadow', 'Edge shadow', 0, 50, 13, 'px'],
  ['ambient', 'Light intensity', 0, 160, 95, '%'],
] as const satisfies readonly SliderSpec[]

type Parameter<K extends string> = readonly [K, string, number, number, number, string]

export function defaults<K extends string>(specs: readonly Parameter<K>[]) {
  return Object.fromEntries(specs.map((spec) => [spec[0], spec[4]])) as Record<K, number>
}

export function updateKnob<K extends string>(
  target: EventTarget | null,
  specs: readonly Parameter<K>[],
  values: Record<NoInfer<K>, number>,
): boolean {
  if (!(target instanceof HTMLInputElement)) return false
  const spec = specs.find((s) => s[0] === target.dataset.key)
  if (!spec) return false
  const [key, , , , , unit] = spec
  const value = target.valueAsNumber
  values[key] = value
  const output = target.previousElementSibling
  if (output instanceof HTMLOutputElement) {
    output.value = (unit === '×' ? (value / 100).toFixed(2) : value) + unit
  }
  return true
}

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

export const directions: Partial<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}
