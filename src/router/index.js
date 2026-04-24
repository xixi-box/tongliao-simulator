import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const WorldMapView = () => import('../views/WorldMapView.vue')
const HeroRosterView = () => import('../views/HeroRosterView.vue')
const GameView = () => import('../views/GameView.vue')
const GameOverRouteView = () => import('../views/GameOverRouteView.vue')

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { view: 'home' } },
    { path: '/map/:mode?', name: 'map', component: WorldMapView, meta: { view: 'map' } },
    { path: '/heroes', name: 'hero-roster', component: HeroRosterView, meta: { view: 'hero-roster' } },
    { path: '/game', name: 'playing', component: GameView, meta: { view: 'playing' } },
    { path: '/gameover', name: 'gameover', component: GameOverRouteView, meta: { view: 'gameover' } },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

export default router
