export type SliderSpec = readonly [string, string, number, number, number, string]

// The specs are internal constants, not user-provided HTML.
export function slider([key, name, min, max, , unit]: SliderSpec, value: number): string {
  const label = unit === '×' ? (value / 100).toFixed(2) : value
  return `<label>${name} <output>${label}${unit}</output><input type="range" aria-label="${name}" data-key="${key}" min="${min}" max="${max}" value="${value}"></label>`
}
