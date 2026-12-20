export * from './components/index.js'
export type { WindowBounds, WindowCommand } from './components/window.js'
export * from './layout/index.js'
export * from './theme/index.js'
export * from './aura/index.js'
export * from './motion/index.js'
export * from './glass/index.js'

// Preserve the original desktop adapters without loading them from the
// standalone glass and motion entry points.
export { mountLens } from './glass/chart.js'
export { createOptics } from './glass/optics.js'
export { Transitions, type TransitionOptions } from './motion/desktop.js'
