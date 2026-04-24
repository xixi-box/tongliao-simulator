<script setup>
import { ref, computed } from 'vue'
import { startGame, viewState } from '../stores/gameStore.js'
import { getAvailableScenarios } from '../services/scenarioService.js'

const showScenarioList = ref(false)
const selectedMode = ref(null) // 'country' | 'hero' | null

// 动态加载所有可用剧本
const availableScenarios = computed(() => getAvailableScenarios())

// 过滤后的剧本列表
const filteredScenarios = computed(() => {
  if (!selectedMode.value) return availableScenarios.value
  return availableScenarios.value.filter(s => s.mode === selectedMode.value)
})

// 标签颜色映射
const tagColors = {
  '冷战棋子': 'bg-[#3f3224]/70 text-[#d7b57a] border-[#8f6e3f]/40',
  '美裔特权': 'bg-[#5c4730]/70 text-[#e3c98d] border-[#9d7d49]/45',
  '凡士通橡胶农场': 'bg-[#32412c]/70 text-[#b8c68f] border-[#66754b]/45',
  '血钻天堂': 'bg-[#4b2621]/75 text-[#d89082] border-[#9c5243]/45',
  '石油富国': 'bg-[#5b3923]/75 text-[#e0bc78] border-[#9b6a34]/45',
  '政变频发': 'bg-[#442728]/75 text-[#d49d8d] border-[#865151]/45',
  '部落政治': 'bg-[#584631]/75 text-[#dcc098] border-[#8d6c47]/45',
  '超级抽象': 'bg-[#4d394a]/75 text-[#caa8bf] border-[#7a5a74]/45',
  // Phase 32: 狠人传标签
  '美利坚唯一合法君主': 'bg-[#3e3128]/75 text-[#d2b17f] border-[#8e6a46]/45',
  '旧金山团宠': 'bg-[#4c2924]/75 text-[#db9b88] border-[#965849]/45',
  '极致妄想': 'bg-[#48343f]/75 text-[#c3a5ba] border-[#73536c]/45',
  '破产商人': 'bg-[#35312c]/75 text-[#b8aa95] border-[#665a4d]/45',
  '硬核狠人': 'bg-[#53241d]/80 text-[#e0a08b] border-[#9b4f3d]/45'
}

function getTagStyle(tag) {
  return tagColors[tag] || 'bg-gray-600/30 text-gray-400 border-gray-500/30'
}

function selectHardcoreMode() {
  // Phase 41: 进入狠人传模式，跳转到绝密档案室
  viewState.currentView = 'hero-roster'
}

function selectStoryMode() {
  // Phase 32: 进入奇葩小国志模式，过滤 country 剧本
  selectedMode.value = 'country'
  viewState.currentView = 'map'
  viewState.mapMode = 'country'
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
  <div class="regime-page-bg min-h-screen flex flex-col">
    <!-- 顶部标题 -->
    <header class="text-center pt-12 pb-8">
      <h1 class="text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#d2b071] via-[#d9925b] to-[#a14935] mb-4 drop-shadow-2xl tracking-tight">
        🏛️ 通辽模拟器
      </h1>
      <p class="text-xl regime-muted tracking-[0.24em]">大独裁者生存指南</p>
      <div class="mt-4 flex justify-center gap-2">
        <span class="regime-badge px-3 py-1 text-xs rounded-full">V2.0</span>
        <span class="regime-badge px-3 py-1 text-xs rounded-full">Vue 3</span>
        <span class="regime-badge px-3 py-1 text-xs rounded-full">纯前端</span>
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
            class="group regime-door regime-door-hero relative h-96 rounded-2xl cursor-pointer overflow-hidden transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl"
          >
            <!-- 内容 -->
            <div class="relative h-full flex flex-col items-center justify-center p-8 text-center">
              <div class="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-500">⚔️</div>
              <h2 class="text-3xl font-bold text-[#e3b08f] mb-4 group-hover:text-[#f0d1b8] transition-colors">硬核狠人传</h2>
              <p class="text-[#d6cab7] text-sm leading-relaxed max-w-xs">
                扮演逆天改命的孤胆英雄<br>
                <span class="text-[#d88673] font-semibold">一旦死亡直接结束</span><br>
                <span class="text-[#d8b979] font-semibold">诺顿一世已上线</span>
              </p>
              <div class="mt-6 px-6 py-2 rounded-full text-sm regime-badge text-[#ddb28f] border-[#8e5847]/50">
                高难度 · 一命通关
              </div>
            </div>
          </div>

          <!-- 右侧：奇葩小国志 -->
          <div
            @click="selectStoryMode"
            class="group regime-door regime-door-country relative h-96 rounded-2xl cursor-pointer overflow-hidden transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl"
          >
            <!-- 内容 -->
            <div class="relative h-full flex flex-col items-center justify-center p-8 text-center">
              <div class="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-500">🌍</div>
              <h2 class="text-3xl font-bold text-[#d9c68d] mb-4 group-hover:text-[#eee1b7] transition-colors">奇葩小国志</h2>
              <p class="text-[#d4c9b2] text-sm leading-relaxed max-w-xs">
                铁打的总统府，流水的独裁者<br>
                <span class="text-[#b9c98d] font-semibold">点击在世界地图上选择国家</span><br>
                全球指挥中心 · 地图模式
              </p>
              <div class="mt-6 px-6 py-2 rounded-full text-sm regime-badge text-[#d2c18e] border-[#65734a]/50">
                🗺️ 多角色 · 剧情模式
              </div>
            </div>
          </div>
        </div>

        <!-- 剧本列表 -->
        <div v-else class="max-w-4xl mx-auto">
          <div class="regime-panel rounded-2xl p-8">
            <div class="flex items-center justify-between mb-6">
              <div>
                <h2 class="text-2xl font-bold regime-title">选择剧本</h2>
                <p class="regime-muted text-sm mt-1">
                  已加载 {{ availableScenarios.length }} 个奇葩小国
                </p>
              </div>
              <button
                @click="showScenarioList = false"
                class="px-4 py-2 regime-muted hover:text-[#f0dfbf] transition-colors"
              >
                ← 返回
              </button>
            </div>

            <!-- 动态剧本卡片列表 -->
            <div class="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              <div
                v-for="scenario in filteredScenarios"
                :key="scenario.id"
                @click="startScenario(scenario.rawData)"
                class="group relative p-6 regime-panel-soft rounded-xl cursor-pointer hover:border-[#b78f52]/45 hover:-translate-y-0.5 transition-all"
              >
                <div class="flex items-start gap-4">
                  <!-- 国旗占位 -->
                  <div class="text-4xl flex-shrink-0">🌍</div>

                  <div class="flex-1 min-w-0">
                    <!-- 国家名称 -->
                    <h3 class="text-xl font-bold text-[#e5c27c] mb-2 group-hover:text-[#f1ddb0] transition-colors">
                      {{ scenario.name }}
                    </h3>

                    <!-- 描述 -->
                    <p class="text-[#ab987e] text-sm mb-3 line-clamp-2">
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
                      <span class="px-2 py-1 bg-[#4f3927]/70 text-[#d5b279] text-xs rounded border border-[#8a6a42]/35">
                        {{ scenario.startYear }}-{{ scenario.endYear }}
                      </span>
                      <span class="px-2 py-1 bg-[#31412c]/70 text-[#bac78f] text-xs rounded border border-[#69764b]/35">
                        {{ scenario.presidentCount }}位总统
                      </span>
                    </div>
                  </div>

                  <!-- 箭头 -->
                  <div class="text-3xl text-[#8f7758] opacity-70 group-hover:opacity-100 group-hover:translate-x-2 transition-all flex-shrink-0">
                    →
                  </div>
                </div>
              </div>
            </div>

            <!-- 提示 -->
            <div class="mt-6 p-4 regime-panel-soft rounded-lg text-center">
              <p class="regime-muted text-sm">💡 提示：将新的剧本 JSON 文件放入 src/data/ 目录，刷新页面即可自动加载</p>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 底部信息 -->
    <footer class="text-center py-6 regime-muted text-sm">
      <p>灵感来源：小约翰可汗 · 历史原型仅供娱乐</p>
    </footer>
  </div>
</template>

<style scoped>
.regime-door {
  border: 1px solid rgba(173, 138, 87, 0.24);
  box-shadow:
    0 22px 40px -26px rgba(0, 0, 0, 0.78),
    inset 0 1px 0 rgba(255, 243, 220, 0.04);
}

.regime-door::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255, 245, 224, 0.05), transparent 30%),
    repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.025) 0 1px, transparent 1px 22px);
  pointer-events: none;
}

.regime-door::after {
  content: '';
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.3s ease;
  box-shadow: inset 0 0 0 1px rgba(217, 178, 114, 0.45);
}

.regime-door:hover::after {
  opacity: 1;
}

.regime-door-hero {
  background:
    radial-gradient(circle at top, rgba(146, 60, 47, 0.3), transparent 36%),
    linear-gradient(160deg, rgba(55, 23, 22, 0.98) 0%, rgba(27, 18, 17, 0.96) 55%, rgba(14, 11, 10, 1) 100%);
}

.regime-door-country {
  background:
    radial-gradient(circle at top, rgba(98, 112, 59, 0.22), transparent 34%),
    linear-gradient(160deg, rgba(37, 36, 22, 0.98) 0%, rgba(28, 25, 18, 0.96) 55%, rgba(13, 11, 9, 1) 100%);
}
</style>
