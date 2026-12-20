import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import 'web-vitra'
import { transition } from 'web-vitra/motion'

export default function App() {
  const panel = useRef(null)
  const motion = useRef(null)
  const [mode, setMode] = useState('dark')
  const [volume, setVolume] = useState(65)
  useEffect(() => () => motion.current?.cancel(), [])

  function switchMode(event) {
    motion.current = transition(panel.current, {
      effect: 'glass-wave',
      origin: event.currentTarget,
      update: () => flushSync(() => setMode(m => m === 'dark' ? 'light' : 'dark')),
    })
  }

  return (
    <vi-theme ref={panel} mode={mode} accent="#4170db"
      style={{ display: 'grid', gap: 16, maxWidth: 380, padding: 24, borderRadius: 18, background: 'var(--vi-base)' }}>
      <strong>Studio volume · {volume}%</strong>
      <vi-slider label="Volume" value={volume} style={{ width: '100%' }}
        onInput={event => setVolume(event.currentTarget.value)} />
      <vi-button primary icon={mode === 'dark' ? 'sun' : 'moon'} onClick={switchMode}>
        Use {mode === 'dark' ? 'light' : 'dark'} mode
      </vi-button>
    </vi-theme>
  )
}
