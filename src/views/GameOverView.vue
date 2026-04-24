<script setup>
import { computed } from 'vue'
import { gameState, viewState, resetGame, goHome } from '../stores/gameStore.js'

const stats = computed(() => gameState.gameOverInfo)

function handleRestart() {
  resetGame()
  viewState.currentView = 'playing'
}

function handleBackHome() {
  goHome()
}

// 根据瑞士银行存款评价
function getEndingEvaluation() {
  const swiss = stats.value?.swissBank || 0

  if (swiss < 100) {
    return {
      title: '横尸街头',
      desc: '你没钱雇保镖，被暴民挂在了路灯上',
      icon: '💀',
      color: 'text-red-500',
      bgColor: 'bg-red-900/30',
      borderColor: 'border-red-600/50'
    }
  } else if (swiss < 500) {
    return {
      title: '勉强跑路',
      desc: '你买了一张去迈阿密的经济舱机票',
      icon: '🛫',
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-900/30',
      borderColor: 'border-yellow-600/50'
    }
  } else {
    return {
      title: '流亡寓公',
      desc: '你在巴黎买了一座大庄园，安享晚年，至于国内的洪水滔天与你何干？',
      icon: '🍷',
      color: 'text-green-400',
      bgColor: 'bg-green-900/30',
      borderColor: 'border-green-600/50'
    }
  }
}

// 根据统治时长评级
function getSurvivalGrade() {
  const months = stats.value?.survivedMonths || 0

  if (months >= 120) return { grade: 'S', title: '永恒独裁者', color: 'text-yellow-400' }
  if (months >= 60) return { grade: 'A', title: '铁腕强人', color: 'text-purple-400' }
  if (months >= 24) return { grade: 'B', title: '合格暴君', color: 'text-blue-400' }
  if (months >= 12) return { grade: 'C', title: '过渡政府', color: 'text-green-400' }
  return { grade: 'D', title: '速通烈士', color: 'text-red-400' }
}

const ending = computed(() => getEndingEvaluation())
const survival = computed(() => getSurvivalGrade())
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-900 via-red-950/30 to-gray-900 flex items-center justify-center p-4">
    <div class="max-w-2xl w-full">
      <!-- Phase 35: 传奇结局卡片 -->
      <div v-if="stats?.legendaryEnding" class="bg-gray-800/90 rounded-2xl border border-yellow-500/50 shadow-2xl overflow-hidden shadow-yellow-500/20">
        <!-- 头部 -->
        <div class="bg-gradient-to-r from-yellow-900/50 via-purple-900/50 to-yellow-900/50 p-8 text-center border-b border-yellow-500/30">
          <div class="text-6xl mb-4 animate-bounce">👑</div>
          <h1 class="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 mb-2">{{ stats?.title || '传奇永恒' }}</h1>
          <p class="text-yellow-200/70">你的执念战胜了现实</p>
        </div>

        <!-- 描述 -->
        <div class="p-6 bg-gradient-to-r from-yellow-900/20 to-purple-900/20 border-b border-yellow-500/20">
          <p class="text-center text-lg text-yellow-100 leading-relaxed">{{ stats?.description }}</p>
        </div>

        <!-- 结算数据 -->
        <div class="p-8">
          <!-- 评级 -->
          <div class="text-center mb-8">
            <div class="text-8xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-400 to-red-500">LEGEND</div>
            <div class="text-xl text-yellow-300">🌟 传奇结局 🌟</div>
          </div>

          <!-- 史诗后日谈 -->
          <div class="bg-gradient-to-br from-yellow-900/30 to-purple-900/30 rounded-xl p-6 mb-8 border-2 border-yellow-500/30">
            <h3 class="text-xl font-bold text-yellow-400 mb-4 text-center">📜 史诗后日谈</h3>
            <p class="text-gray-200 leading-relaxed text-sm">{{ stats?.epilogue }}</p>
          </div>

          <!-- 按钮 -->
          <div class="flex gap-4">
            <button @click="handleRestart"
              class="flex-1 py-4 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white rounded-xl font-bold text-lg transition shadow-lg shadow-yellow-900/30">
              🔄 再次挑战
            </button>
            <button @click="handleBackHome"
              class="flex-1 py-4 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-bold text-lg transition">
              🏠 返回大厅
            </button>
          </div>
        </div>
      </div>

      <!-- 普通游戏结束卡片 -->
      <div v-else class="bg-gray-800/90 rounded-2xl border border-red-600/30 shadow-2xl overflow-hidden">
        <!-- 头部 -->
        <div class="bg-gradient-to-r from-red-900/50 via-gray-800 to-red-900/50 p-8 text-center border-b border-red-600/20">
          <div class="text-6xl mb-4">💀</div>
          <h1 class="text-4xl font-black text-red-500 mb-2">政权崩溃</h1>
          <p class="text-gray-400">你的独裁统治走到了尽头</p>
        </div>

        <!-- 原因 -->
        <div class="p-6 bg-red-900/10 border-b border-red-600/20">
          <p class="text-center text-lg text-red-300">{{ stats?.reason }}</p>
        </div>

        <!-- 结算数据 -->
        <div class="p-8">
          <!-- 统治评级 -->
          <div class="text-center mb-8">
            <div class="text-8xl font-black mb-2" :class="survival.color">{{ survival.grade }}</div>
            <div class="text-xl text-gray-300">{{ survival.title }}</div>
          </div>

          <!-- 详细数据 -->
          <div class="grid grid-cols-2 gap-4 mb-8">
            <div class="bg-gray-900/50 rounded-lg p-4 text-center">
              <div class="text-gray-500 text-sm mb-1">统治时长</div>
              <div class="text-2xl font-bold text-white">{{ stats?.survivedMonths || 0 }} 个月</div>
              <div class="text-xs text-gray-600">{{ Math.floor((stats?.survivedMonths || 0) / 12) }} 年 {{ (stats?.survivedMonths || 0) % 12 }} 月</div>
            </div>
            <div class="bg-gray-900/50 rounded-lg p-4 text-center">
              <div class="text-gray-500 text-sm mb-1">最终国库</div>
              <div class="text-2xl font-bold" :class="(stats?.treasury || 0) < 0 ? 'text-red-400' : 'text-green-400'">{{ stats?.treasury || 0 }}</div>
            </div>
            <div class="bg-gray-900/50 rounded-lg p-4 text-center">
              <div class="text-gray-500 text-sm mb-1">崩溃时间</div>
              <div class="text-2xl font-bold text-gray-300">{{ stats?.year }}年{{ stats?.month }}月</div>
            </div>
            <div class="bg-gray-900/50 rounded-lg p-4 text-center border-2 border-yellow-600/30">
              <div class="text-gray-500 text-sm mb-1">🏦 瑞士银行存款</div>
              <div class="text-3xl font-bold text-yellow-400">{{ stats?.swissBank || 0 }}</div>
            </div>
          </div>

          <!-- 结局评价 -->
          <div class="rounded-xl p-6 mb-8 border-2" :class="[ending.bgColor, ending.borderColor]">
            <div class="text-center">
              <div class="text-5xl mb-3">{{ ending.icon }}</div>
              <h3 class="text-2xl font-bold mb-2" :class="ending.color">【{{ ending.title }}】</h3>
              <p class="text-gray-300">{{ ending.desc }}</p>
            </div>
          </div>

          <!-- 按钮 -->
          <div class="flex gap-4">
            <button @click="handleRestart"
              class="flex-1 py-4 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white rounded-xl font-bold text-lg transition shadow-lg shadow-yellow-900/30">
              🔄 再次挑战
            </button>
            <button @click="handleBackHome"
              class="flex-1 py-4 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-bold text-lg transition">
              🏠 返回大厅
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
