// Keep the option order and sampling formulas from Vitra-motion.html.
export const effects = [
  { id: 'glass-wave', name: 'Glass Wave', duration: 720, width: 19, color: '#83eaff' },
  { id: 'liquid-morph', name: 'Liquid Morph', duration: 810, width: 12, color: '#9aaaff' },
  { id: 'organic-dissolve', name: 'Organic Dissolve', duration: 760, width: 6, color: '#e288fd' },
  { id: 'radial-reveal', name: 'Radial Reveal', duration: 590, width: 9, color: '#abdeff' },
  { id: 'light-sweep', name: 'Light Sweep', duration: 530, width: 34, color: '#ffdf98' },
  { id: 'ink-spread', name: 'Ink Spread', duration: 870, width: 14, color: '#7456cc' },
  { id: 'pixel-dissolve', name: 'Pixel Dissolve', duration: 630, width: 2, color: '#76e6ff' },
  { id: 'aurora', name: 'Aurora', duration: 840, width: 48, color: '#83eaff' },
  { id: 'soft-fade', name: 'Soft Fade', duration: 395, width: 0, color: 'none' },
] as const

export function noise(i: number) {
  const n = Math.sin(i * 73.135) * 42581
  return n - Math.floor(n)
}

export interface Wave {
  w: number
  h: number
  centerX: number
  centerY: number
  phase: number
  energy: number
}

export function radialPath(kind: number, wave: Wave, progress: number, phase: number) {
  const { w, h, centerX: cx, centerY: cy } = wave
  const radius =
    Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * progress * (kind === 5 ? 1.23 : 1.01)
  const count = kind === 5 ? 128 : 64
  let path = ''
  for (let i = 0; i <= count; i++) {
    const a = (i * 2 * Math.PI) / count
    const d =
      kind === 3
        ? radius
        : radius *
          (1 + 0.08 * Math.sin(a * 7 + phase) + 0.044 * Math.sin(a * 17 - phase) + 0.03 * Math.cos(a * 29))
    path += (i ? 'L' : 'M') + (cx + Math.cos(a) * d).toFixed(2) + ' ' + (cy + Math.sin(a) * d).toFixed(2)
  }
  return path + 'Z'
}

export function sweepPath(
  kind: number,
  wave: Wave,
  progress: number,
  phase: number,
  seed: number,
  drift: number,
  control: boolean,
) {
  const { w, h, energy } = wave
  const cell = Math.max(3, Math.min(14, h / 10, w / 10))
  const count =
    kind === 6 ? Math.ceil(h / cell) : Math.min(kind === 2 ? 210 : 96, Math.max(16, Math.ceil(h / 2)))
  const x = w * (1 - progress)
  // A long, thin control needs a shallow edge to keep its label legible.
  const amp = Math.min(w * 0.21, control ? h * 0.44 : 170, 170) * Math.sin(Math.PI * progress)
  let path = ''
  for (let i = 0; i <= count; i++) {
    const u = i / count
    const y = (u * h).toFixed(2)
    let d: number
    switch (kind) {
      case 0:
        d = 0.52 * Math.sin(u * 6 + phase) + 0.14 * Math.cos(u * 13 - phase)
        break
      case 1:
        d = 0.37 * Math.sin(u * 9 + phase) + 0.45 * Math.pow(Math.cos(u * 12 - phase * 0.65), 6)
        break
      case 2:
        d = 0.33 * Math.sin(u * 19 + phase) + 0.22 * Math.cos(u * 41 - phase) + 0.48 * (noise(i + seed) - 0.5)
        break
      case 4:
        d = (u - 0.5) * (1 + 0.55 * drift)
        break
      case 6:
        d = noise(i + seed) * 1.6 - 0.8
        break
      case 7:
        d = 0.56 * Math.sin(u * 5 - phase) + 0.29 * Math.cos(u * 11 + phase)
        break
      default:
        d = 0
    }
    if (kind !== 6 && kind !== 4) {
      d += energy * (0.14 * Math.sin(phase * 1.7 - u * 8) + 0.06 * Math.sin(phase * 2.5 + u * 16))
    }
    const v = kind === 6 ? Math.round((x + d * amp) / cell) * cell : x + d * amp
    if (kind === 6 && i) path += 'V' + y
    path += (i ? 'L' : 'M') + v.toFixed(2) + ' ' + y
  }
  return path
}
