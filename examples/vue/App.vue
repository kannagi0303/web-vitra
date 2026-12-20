<script setup>
import { onBeforeUnmount, ref } from 'vue'
import 'web-vitra'
import { transition } from 'web-vitra/motion'

const panel = ref(null)
const volume = ref(65)
let motion
onBeforeUnmount(() => motion?.cancel())

function switchMode(event) {
  const theme = panel.value
  motion = transition(theme, {
    effect: 'glass-wave',
    origin: event.currentTarget,
    update: () => { theme.mode = theme.mode === 'dark' ? 'light' : 'dark' },
  })
}
</script>

<template>
  <vi-theme ref="panel" mode="dark" accent="#4170db">
    <strong>Studio volume · {{ volume }}%</strong>
    <vi-slider label="Volume" :value="volume" @input="volume = $event.currentTarget.value" />
    <vi-button primary @click="switchMode">Switch theme</vi-button>
  </vi-theme>
</template>

<style scoped>
vi-theme {
  display: grid;
  gap: 16px;
  max-width: 380px;
  padding: 24px;
  border-radius: 18px;
  background: var(--vi-base);
}
vi-slider { width: 100%; }
</style>
