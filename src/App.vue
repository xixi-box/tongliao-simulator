<script setup>
import { viewState } from './stores/gameStore.js'
import HomeView from './views/HomeView.vue'
import WorldMapView from './views/WorldMapView.vue'
import GameView from './views/GameView.vue'
import GameOverView from './views/GameOverView.vue'
</script>

<template>
  <div id="app">
    <HomeView v-if="viewState.currentView === 'home'" />
    <WorldMapView v-else-if="viewState.currentView === 'map'" />
    <GameView v-else-if="viewState.currentView === 'playing'" />
    <GameOverView v-else-if="viewState.currentView === 'gameover'" />
  </div>
</template>

<style>
@import './style.css';
</style>
