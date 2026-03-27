<script setup>
import { ref, computed } from 'vue'
import { startGame, viewState } from '../stores/gameStore.js'
import { getAvailableScenarios } from '../services/scenarioService.js'

const showScenarioList = ref(false)

// 动态加载所有可用剧本
const availableScenarios = computed(() => getAvailableScenarios())

// 标签颜色映射
const tagColors = {
  '冷战棋子': 'bg-blue-600/30 text-blue-400 border-blue-500/30',
  '美裔特权': 'bg-yellow-600/30 text-yellow-400 border-yellow-500/30',
  '凡士通橡胶农场': 'bg-green-600/30 text-green-400 border-green-500/30',
  '血钻天堂': 'bg-red-600/30 text-red-400 border-red-500/30',
  '石油富国': 'bg-amber-600/30 text-amber-400 border-amber-500/30',
  '政变频发': 'bg-purple-600/30 text-purple-400 border-purple-500/30',
  '部落政治': 'bg-orange-600/30 text-orange-400 border-orange-500/30',
  '超级抽象': 'bg-pink-600/30 text-pink-400 border-pink-500/30'
}

function getTagStyle(tag) {
  return tagColors[tag] || 'bg-gray-600/30 text-gray-400 border-gray-500/30'
}

function selectHardcoreMode() {
  alert('硬核狠人传模式即将推出！')
}

function selectStoryMode() {
  // Phase 27: 直接进入地图视图
  viewState.currentView = 'map'
}

// 备选：传统列表视图（如果需要）
function showListView() {
  showScenarioList.value = true
}

function startScenario(scenarioData) {
  // 传递完整的剧本数据到 gameStore
  startGame(scenarioData)
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
    <!-- 顶部标题 -->
    <header class="text-center pt-12 pb-8">
      <h1 class="text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 mb-4 drop-shadow-2xl">
        🏛️ 通辽模拟器
      </h1>
      <p class="text-xl text-gray-400 tracking-widest">大独裁者生存指南</p>
      <div class="mt-4 flex justify-center gap-2">
        <span class="px-3 py-1 bg-gray-800 text-gray-500 text-xs rounded-full border border-gray-700">V2.0</span>
        <span class="px-3 py-1 bg-gray-800 text-gray-500 text-xs rounded-full border border-gray-700">Vue 3</span>
        <span class="px-3 py-1 bg-gray-800 text-gray-500 text-xs rounded-full border border-gray-700">纯前端</span>
      </div>
    </header>

    <!-- 主体内容 -->
    <main class="flex-1 flex items-center justify-center p-4">
      <div class="max-w-6xl w-full">
        <!-- 两扇大门 -->
        <div v-if="!showScenarioList" class="grid md:grid-cols-2 gap-8 px-4">
          <!-- 左侧：硬核狠人传 -->
          <div
            @click="selectHardcoreMode"
            class="group relative h-96 rounded-2xl cursor-pointer overflow-hidden transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-red-900/50 border-2 border-red-900/30"
          >
            <!-- 背景渐变 -->
            <div class="absolute inset-0 bg-gradient-to-br from-red-900/80 via-red-800/60 to-black"></div>
            <!-- 纹理叠加 -->
            <div class="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_50%_50%,rgba(255,0,0,0.3),transparent_70%)]"></div>

            <!-- 内容 -->
            <div class="relative h-full flex flex-col items-center justify-center p-8 text-center">
              <div class="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-500">⚔️</div>
              <h2 class="text-3xl font-bold text-red-300 mb-4 group-hover:text-red-200 transition-colors">硬核狠人传</h2>
              <p class="text-gray-300 text-sm leading-relaxed max-w-xs">
                扮演逆天改命的孤胆英雄<br>
                <span class="text-red-400 font-semibold">一旦死亡直接结束</span><br>
                <span class="text-xs text-gray-500">（即将推出）</span>
              </p>
              <div class="mt-6 px-6 py-2 bg-red-600/20 border border-red-500/30 rounded-full text-red-300 text-sm">
                高难度 · 一命通关
              </div>
            </div>

            <!-- 悬停效果边框 -->
            <div class="absolute inset-0 border-2 border-transparent group-hover:border-red-500/50 rounded-2xl transition-colors"></div>
          </div>

          <!-- 右侧：奇葩小国志 -->
          <div
            @click="selectStoryMode"
            class="group relative h-96 rounded-2xl cursor-pointer overflow-hidden transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-green-900/50 border-2 border-green-900/30"
          >
            <!-- 背景渐变 -->
            <div class="absolute inset-0 bg-gradient-to-br from-green-900/80 via-emerald-800/60 to-black"></div>
            <!-- 迷彩纹理 -->
            <div class="absolute inset-0 opacity-10 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(0,255,0,0.1)_10px,rgba(0,255,0,0.1)_20px)]"></div>

            <!-- 内容 -->
            <div class="relative h-full flex flex-col items-center justify-center p-8 text-center">
              <div class="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-500">🌍</div>
              <h2 class="text-3xl font-bold text-green-300 mb-4 group-hover:text-green-200 transition-colors">奇葩小国志</h2>
              <p class="text-gray-300 text-sm leading-relaxed max-w-xs">
                铁打的总统府，流水的独裁者<br>
                <span class="text-green-400 font-semibold">点击在世界地图上选择国家</span><br>
                全球指挥中心 · 地图模式
              </p>
              <div class="mt-6 px-6 py-2 bg-green-600/20 border border-green-500/30 rounded-full text-green-300 text-sm">
                🗺️ 多角色 · 剧情模式
              </div>
            </div>

            <!-- 悬停效果边框 -->
            <div class="absolute inset-0 border-2 border-transparent group-hover:border-green-500/50 rounded-2xl transition-colors"></div>
          </div>
        </div>

        <!-- 剧本列表 -->
        <div v-else class="max-w-4xl mx-auto">
          <div class="bg-gray-800/80 rounded-2xl border border-gray-700 p-8">
            <div class="flex items-center justify-between mb-6">
              <div>
                <h2 class="text-2xl font-bold text-green-400">选择剧本</h2>
                <p class="text-gray-500 text-sm mt-1">
                  已加载 {{ availableScenarios.length }} 个奇葩小国
                </p>
              </div>
              <button
                @click="showScenarioList = false"
                class="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                ← 返回
              </button>
            </div>

            <!-- 动态剧本卡片列表 -->
            <div class="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              <div
                v-for="scenario in availableScenarios"
                :key="scenario.id"
                @click="startScenario(scenario.rawData)"
                class="group relative p-6 bg-gradient-to-r from-gray-800/60 to-gray-900/60 rounded-xl border border-gray-700/50 cursor-pointer hover:border-green-500/50 hover:shadow-lg hover:shadow-green-900/20 transition-all"
              >
                <div class="flex items-start gap-4">
                  <!-- 国旗占位 -->
                  <div class="text-4xl flex-shrink-0">🌍</div>

                  <div class="flex-1 min-w-0">
                    <!-- 国家名称 -->
                    <h3 class="text-xl font-bold text-yellow-300 mb-2 group-hover:text-yellow-200 transition-colors">
                      {{ scenario.name }}
                    </h3>

                    <!-- 描述 -->
                    <p class="text-gray-400 text-sm mb-3 line-clamp-2">
                      {{ scenario.description }}
                    </p>

                    <!-- 标签 -->
                    <div class="flex flex-wrap gap-2 mb-3">
                      <span
                        v-for="tag in scenario.tags"
                        :key="tag"
                        class="px-2 py-0.5 text-xs rounded-full border"
                        :class="getTagStyle(tag)"
                      >
                        {{ tag }}
                      </span>
                    </div>

                    <!-- 元信息 -->
                    <div class="flex gap-2">
                      <span class="px-2 py-1 bg-blue-600/20 text-blue-400 text-xs rounded">
                        {{ scenario.startYear }}-{{ scenario.endYear }}
                      </span>
                      <span class="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded">
                        {{ scenario.presidentCount }}位总统
                      </span>
                    </div>
                  </div>

                  <!-- 箭头 -->
                  <div class="text-3xl opacity-50 group-hover:opacity-100 group-hover:translate-x-2 transition-all flex-shrink-0">
                    →
                  </div>
                </div>
              </div>
            </div>

            <!-- 提示 -->
            <div class="mt-6 p-4 bg-gray-900/50 rounded-lg text-center">
              <p class="text-gray-500 text-sm">💡 提示：将新的剧本 JSON 文件放入 src/data/ 目录，刷新页面即可自动加载</p>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 底部信息 -->
    <footer class="text-center py-6 text-gray-600 text-sm">
      <p>灵感来源：小约翰可汗 · 历史原型仅供娱乐</p>
    </footer>
  </div>
</template>
