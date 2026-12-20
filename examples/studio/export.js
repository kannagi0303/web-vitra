const $ = selector => document.querySelector(selector)
let format = 'html'
let content
let feedback

// All attribute names and values here come from the finite tool choices,
// bounded sliders and the browser's color picker.
function attrs(values, indent = 2) {
  let line = ''
  return Object.entries(values).map(([name, value]) => {
    if (value === false) return ''
    const token = value === true ? name : `${name}="${value}"`
    const wrap = line.length + token.length > 65
    line = wrap ? token : line + ' ' + token
    return (wrap ? '\n' + ' '.repeat(indent) : ' ') + token
  }).join('')
}

function html({ theme, glass, aura, motion }) {
  const { opening, ...options } = motion
  return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vitra sample</title>
<style>
  body { margin: 0 }
  vi-theme { display: block; background: var(--vi-base) }
  vi-aura {
    display: grid;
    min-height: 100svh;
    place-content: center;
    gap: 20px;
    background: linear-gradient(125deg, transparent 30%,
      #42cbb699 30% 38%, #55a6fa99 38% 46%, #9882ff99 46% 54%,
      #eb78b399 54% 62%, #ffa76399 62% 70%, transparent 70%);
  }
  vi-glass { padding: 2em 3em }
</style>

<vi-theme id="scene"${attrs(theme)}>
  <vi-aura${attrs(aura, 4)}>
    <vi-glass id="card" data-vi-layer="window"${attrs(glass, 6)}>
      <h1>Vitra</h1>
      <vi-toggle checked label="Sample"></vi-toggle>
    </vi-glass>
    <div data-vi-layer="toolbar">
      <vi-button id="theme" primary>Switch theme</vi-button>
      <vi-button id="open">Replay entrance</vi-button>
    </div>
  </vi-aura>
</vi-theme>

<script type="module">
  import { transition, animateOpening } from './lib/index.js'

  const scene = document.querySelector('#scene')
  const trigger = document.querySelector('#theme')
  const options = ${JSON.stringify(options, null, 2).replaceAll('\n', '\n  ')}
  trigger.onclick = () => transition(scene, {
    ...options,
    origin: trigger,
    update() {
      const dark = scene.mode === 'dark' ||
        (scene.mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches)
      scene.mode = dark ? 'light' : 'dark'
    },
  })
  document.querySelector('#open').onclick = () =>
    animateOpening(document.querySelector('#card'), {
      effect: '${opening}', speed: ${options.speed}, source: trigger,
    })
</script>`
}

function show() {
  clearTimeout(feedback)
  $('#copy span').textContent = format === 'html' ? 'Copy code' : 'Copy JSON'
  $('#html').setAttribute('aria-pressed', String(format === 'html'))
  $('#json').setAttribute('aria-pressed', String(format === 'json'))
  $('#note').textContent = format === 'html'
    ? 'Place the build’s lib/ folder beside the HTML file.'
    : 'Includes the settings from all four tools.'
  $('code').textContent = content[format]
  $('#save').download = 'vitra.' + format
  $('#save').href = 'data:' + (format === 'html' ? 'text/html' : 'application/json') +
    ';charset=utf-8,' + encodeURIComponent(content[format])
}

$('#html').onclick = () => { format = 'html'; show() }
$('#json').onclick = () => { format = 'json'; show() }
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(content[format])
    $('#copy span').textContent = 'Copied'
  } catch {
    const selection = getSelection()
    selection.selectAllChildren($('code'))
    $('#copy span').textContent = 'Selected · copy now'
  }
  clearTimeout(feedback)
  feedback = setTimeout(show, 2000)
}

export function updateExport(state) {
  content = { html: html(state), json: JSON.stringify(state, null, 2) }
  show()
}
