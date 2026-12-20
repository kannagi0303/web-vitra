import { lightSpecs, type Aura } from '../index'
import { slider } from '../core/slider'
import { get, input } from './dom'
import { vitraLocale } from './locale'

export function bindLamp(aura: Aura): void {
  const { lamp } = aura
  const power = get('#lightPower')
  const hue = input('lightHue')
  const knobs = get('#lightKnobs')

  function syncPower() {
    power.textContent = lamp.enabled ? 'Light on' : 'Light off'
    power.setAttribute('aria-pressed', String(lamp.enabled))
    vitraLocale.localize(power)
    aura.request()
  }

  function reset() {
    aura.reset()
    hue.value = lamp.hue
    knobs.innerHTML = lightSpecs.map((spec) => slider(spec, lamp[spec[0]])).join('')
    vitraLocale.localize(knobs)
    syncPower()
  }

  power.onclick = () => {
    lamp.enabled = !lamp.enabled
    syncPower()
  }
  hue.oninput = () => {
    lamp.hue = hue.value
    aura.request()
  }
  knobs.oninput = ({ target }) => {
    if (!(target instanceof HTMLInputElement)) return
    const spec = lightSpecs.find(([key]) => key === target.dataset.key)
    if (!spec) return
    lamp[spec[0]] = target.valueAsNumber
    const output = target.previousElementSibling
    if (output instanceof HTMLOutputElement) output.value = target.value + spec[5]
    aura.request()
  }
  get('#lightReset').onclick = reset
  reset()
}
