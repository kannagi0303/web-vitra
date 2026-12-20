export function get<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
  const element = root.querySelector<T>(selector)
  if (!element) throw new Error(`Missing Vitra element ${selector}`)
  return element
}
export const select = (id: string) => get<HTMLSelectElement>('#' + id)
export const input = (id: string) => get<HTMLInputElement>('#' + id)
export const reduce = matchMedia('(prefers-reduced-motion: reduce)')
export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
