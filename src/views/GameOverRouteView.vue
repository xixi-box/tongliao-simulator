<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { gameState } from '../stores/gameStore.js'

import GameOverView from './GameOverView.vue'

const HeroGameOverView = defineAsyncComponent(() => import('./HeroGameOverView.vue'))

const isHeroMode = computed(() => {
  return gameState.scenario?.mode === 'hero' || gameState.gameOverInfo?.mode === 'hero'
})
</script>

<template>
  <HeroGameOverView v-if="isHeroMode" />
  <GameOverView v-else />
</template>
