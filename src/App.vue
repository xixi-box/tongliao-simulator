<script setup>
import { computed, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { viewState, gameState } from './stores/gameStore.js'

// Phase 44: 根据游戏模式选择结局界面
const isHeroMode = computed(() => {
  return gameState.scenario?.mode === 'hero' || gameState.gameOverInfo?.mode === 'hero'
})

const route = useRoute()
const router = useRouter()

function syncViewFromRoute(targetRoute) {
  const routeView = targetRoute.meta?.view || 'home'
  viewState.currentView = routeView
  if (routeView === 'map') {
    viewState.mapMode = targetRoute.params.mode || null
  }
}

function getRouteTarget(view, mapMode) {
  switch (view) {
    case 'map':
      return { name: 'map', params: mapMode ? { mode: mapMode } : {} }
    case 'hero-roster':
      return { name: 'hero-roster' }
    case 'playing':
      return { name: 'playing' }
    case 'gameover':
      return { name: 'gameover' }
    case 'home':
    default:
      return { name: 'home' }
  }
}

watch(
  () => route.fullPath,
  () => {
    syncViewFromRoute(route)
  },
  { immediate: true }
)

watch(
  () => [viewState.currentView, viewState.mapMode],
  ([view, mapMode]) => {
    const target = getRouteTarget(view, mapMode)
    if (!target || route.name === target.name) {
      if (route.name === 'map' && (route.params.mode || null) !== (target.params?.mode || null)) {
        router.replace(target)
      }
      return
    }
    router.replace(target)
  },
  { immediate: true }
)
</script>

<template>
  <div id="app">
    <RouterView />
  </div>
</template>
