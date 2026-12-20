import { transition } from '../../dist/lib/index.js'

const palettes = [
  { name: 'Moonlit inlet', colors: ['#132934', '#25566A', '#3E9291', '#96D8B7', '#FFE4A0'] },
  { name: 'Wild apricot', colors: ['#291D38', '#68395F', '#BD5364', '#F19369', '#FFE8A9'] },
  { name: 'Lilac pass', colors: ['#211D44', '#514986', '#8278C9', '#C1ADF0', '#FFE7E7'] },
]
const byId = id => document.getElementById(id)
const site = byId('site')
const view = byId('view')
const result = byId('result')
const swatches = byId('swatches')
const scenes = byId('scenes')
let selection = 0
let sequence = 0
let motion

// Draw a small signed edition of the same landscape for the collection and hero.
// Each SVG has its own gradients so overlapping scenes can transition independently.
function landscape(index) {
  const [ink, dusk, mist, haze, light] = palettes[index].colors
  const id = 'scene-' + ++sequence
  let seed = 390 + 113 * index
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const sun = [834, 795, 870][index]
  const level = [276, 324, 243][index]
  function ridge(y, height, roughness) {
    let path = 'M0 ' + y
    for (let x = 0; x < 1470; x += 30) {
      const peak = 0.5 + 0.27 * Math.cos(x / 113 + index) + 0.23 * Math.sin(x / 52)
      path += ' L' + x + ' ' + Math.round(y - height * peak - random() * roughness)
    }
    return path + ' V477H0Z'
  }
  let stars = '', ripples = '', trees = ''
  for (let i = 0; i < 135; i++) {
    stars += `<circle cx="${Math.floor(random() * 1440)}" cy="${Math.floor(random() * 325)}" r="${(random() * 1.2 + 0.4).toFixed(1)}"/>`
  }
  for (let i = 0; i < 105; i++) {
    const y = Math.round(random() * 326)
    const x = Math.round(sun + (random() - 0.5) * (90 + 0.8 * y))
    ripples += `M${x} ${y + 478}h${Math.round(3 + random() * 34)}`
  }
  for (let i = 0; i < 460; i++) {
    const x = Math.round(random() * 1440)
    const h = Math.round((Math.abs(x - sun) / 800) * random() * 115 + 5)
    const y = Math.round(464 - Math.abs(x - sun) * .13 + 14 * Math.cos(x / 65))
    trees += `M${x} ${y - h}l${-Math.ceil(h * .17)} ${h}h${Math.ceil(h * .34)}Z`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="landscape" viewBox="0 0 1440 800"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${id}-sky" x2="0" y2="1">
        <stop stop-color="${ink}"/><stop offset=".26" stop-color="${dusk}"/>
        <stop offset=".63" stop-color="${mist}"/><stop offset="1" stop-color="${haze}"/>
      </linearGradient>
      <linearGradient id="${id}-water" x2="0" y2="1">
        <stop stop-color="${haze}"/><stop offset=".25" stop-color="${mist}"/>
        <stop offset=".7" stop-color="${dusk}"/><stop offset="1" stop-color="${ink}"/>
      </linearGradient>
      <radialGradient id="${id}-glow">
        <stop stop-color="${light}" stop-opacity=".9"/><stop offset=".3" stop-color="${haze}" stop-opacity=".52"/>
        <stop offset="1" stop-color="${haze}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <path fill="url(#${id}-sky)" d="M0 0h1440v480H0Z"/>
    <g fill="white" opacity=".68">${stars}</g>
    <circle cx="${sun}" cy="${level}" r="365" fill="url(#${id}-glow)"/>
    <circle cx="${sun}" cy="${level}" r="65" fill="${light}"/>
    <g fill="none" stroke="${light}" opacity=".4">
      <circle cx="${sun}" cy="${level}" r="81"/><circle cx="${sun}" cy="${level}" r="107"/>
    </g>
    <path fill="${mist}" d="${ridge(418,100,17)}"/>
    <path fill="${dusk}" opacity=".62" d="${ridge(443,75,12)}"/>
    <path fill="url(#${id}-water)" d="M0 477h1440V800H0Z"/>
    <path d="${ripples}" stroke="${light}" opacity=".44" stroke-width="2"/>
    <path fill="${ink}" opacity=".88" d="${trees}"/>
    <path fill="${ink}" d="M0 305Q355 332 781 463L546 488L726 510L396 550L550 610L0 777Z"/>
    <path fill="${ink}" d="M1440 346Q1178 386 889 469L1194 486L1010 515L1360 558L1080 674L1440 737Z"/>
    <path fill="${ink}" d="M0 440Q242 445 540 617L452 690L694 800H0ZM1440 559L1146 687L960 800H1440Z"/>
    <g stroke="${ink}" fill="none" stroke-linecap="round" stroke-width="3">
      <path d="M675 251q11 -2 16 7q4 -12 15 -15M704 267q8 -2 12 6q3 -8 9 -10"/>
    </g>
  </svg>`
}

function labelColor(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
    const value = parseInt(pair, 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000' : '#fff'
}

function show(index) {
  selection = index
  const { name, colors } = palettes[index]
  byId('art').innerHTML = landscape(index)
  byId('title').textContent = name
  byId('count').textContent = `Palette 0${index + 1} / 03`
  result.textContent = 'Select a swatch to copy its hex code.'
  Array.from(scenes.children).forEach((card, i) => {
    card.setAttribute('aria-pressed', String(i === index))
    card.querySelector('span').textContent = i === index ? 'Selected' : 'View ↗'
  })
  swatches.replaceChildren(...colors.map(hex => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'swatch'
    button.style.background = hex
    button.style.color = labelColor(hex)
    button.textContent = hex
    button.setAttribute('aria-label', 'Copy ' + hex)
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(hex)
        result.textContent = hex + ' copied.'
      } catch {
        result.textContent = 'Copy this value manually: ' + hex
      }
    }
    return button
  }))
}

function select(index) {
  if (index === selection) return
  motion?.cancel()
  motion = transition(view, {
    effect: 'glass-wave', playback: 'cascade', layerInterval: 100,
    update: () => show(index),
  })
}

palettes.forEach(({ name }, index) => {
  const card = document.createElement('button')
  card.type = 'button'
  card.className = 'scene'
  card.innerHTML = landscape(index) + name + '<span></span>'
  card.onclick = () => {
    view.scrollIntoView({ block: 'center' })
    select(index)
  }
  scenes.append(card)
})
byId('prev').onclick = () => select((selection + palettes.length - 1) % palettes.length)
byId('next').onclick = () => select((selection + 1) % palettes.length)

byId('mode').onclick = event => {
  const button = event.currentTarget
  // The header, landscape and collection all change with the page theme.
  motion?.cancel()
  motion = transition(document.body, {
    effect: 'radial-reveal', origin: button,
    update() {
      site.mode = site.mode === 'dark' ? 'light' : 'dark'
      button.title = 'Switch to ' + (site.mode === 'dark' ? 'light' : 'dark') + ' mode'
      button.setAttribute('aria-label', button.title)
    },
  })
}
byId('download').onclick = () => {
  const { name, colors } = palettes[selection]
  const variables = colors.map((hex, i) => `  --tide-${i + 1}: ${hex};`).join('\n')
  const file = new Blob([`/* Tidepool · ${name} */\n:root {\n${variables}\n}\n`], { type: 'text/css' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name.toLowerCase().replaceAll(' ', '-') + '.css'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1500)
  result.textContent = 'Prepared ' + link.download + ' with five CSS variables.'
}
show(0)
