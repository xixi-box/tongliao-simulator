<script setup>
import { ref, computed, onMounted } from 'vue'
import { viewState } from '../stores/gameStore.js'
import { getAvailableScenarios } from '../services/scenarioService.js'
import { startGame } from '../stores/gameStore.js'
import AvatarImage from '../components/AvatarImage.vue'

// 获取所有狠人剧本
const availableScenarios = computed(() => {
  return getAvailableScenarios().filter(s => s.mode === 'hero')
})

// 当前选中的狠人
const selectedHero = ref(null)
const selectedIndex = ref(-1)

// 打字机文本状态
const typewriterText = ref('')
const isTyping = ref(false)

// 卡片展开动画状态
const isCardOpen = ref(false)

// 选择狠人
async function selectHero(hero, index) {
  if (selectedIndex.value === index) return

  selectedHero.value = hero
  selectedIndex.value = index
  isCardOpen.value = true

  // 开始打字机效果
  await startTypewriter(hero.description || generateBio(hero))
}

// 打字机效果
async function startTypewriter(text) {
  isTyping.value = true
  typewriterText.value = ''

  for (let i = 0; i < text.length; i++) {
    typewriterText.value += text[i]
    // 随机延迟模拟真实打字
    await new Promise(resolve => setTimeout(resolve, 30 + Math.random() * 50))
  }

  isTyping.value = false
}

// 生成默认生平（如果没有描述）
function generateBio(hero) {
  const bios = [
    `【绝密档案】\n\n姓名：${hero.name}\n称号：${hero.title || '未知'}\n\n此人为历史上极具传奇色彩的硬核狠人，其生平事迹足以载入人类疯狂史。建议操作员谨慎处理相关档案。`,
    `【机密等级：S】\n\n${hero.name}，${hero.title}。\n\n此档案涉及高度敏感历史人物，其影响力已超越常规政治框架。阅读本档案需三级以上权限。`,
    `【个人传记摘录】\n\n"${hero.name}的一生，是人类想象力与荒诞现实碰撞的火花。"\n\n${hero.tags?.[0] ? '核心标签：' + hero.tags[0] : ''}\n\n详细生平已加密，请解密后查阅。`
  ]
  return bios[Math.floor(Math.random() * bios.length)]
}

// 开始游戏
function startHeroGame() {
  if (!selectedHero.value) return
  startGame(selectedHero.value.rawData)
}

// 返回首页
function goBack() {
  viewState.currentView = 'home'
}

// 滚动到选中卡片
onMounted(() => {
  // 默认选中第一个
  if (availableScenarios.value.length > 0) {
    selectHero(availableScenarios.value[0], 0)
  }
})

// 获取印章颜色
function getStampColor(index) {
  const colors = ['text-red-600', 'text-amber-600', 'text-purple-600', 'text-blue-600']
  return colors[index % colors.length]
}

// 获取档案标签样式
function getDossierStyle(index) {
  const rotations = [-5, 3, -2, 4, -3, 2]
  const rotation = rotations[index % rotations.length]
  return { transform: `rotate(${rotation}deg)` }
}
</script>

<template>
  <div class="min-h-screen relative overflow-hidden bg-[#1a1510]">
    <!-- 复古档案室背景 -->
    <div class="absolute inset-0 opacity-30"
      style="background-image: repeating-linear-gradient(90deg, transparent, transparent 50px, rgba(139, 119, 101, 0.1) 50px, rgba(139, 119, 101, 0.1) 51px);"></div>
    <div class="absolute inset-0 opacity-20"
      style="background-image: repeating-linear-gradient(0deg, transparent, transparent 50px, rgba(139, 119, 101, 0.1) 50px, rgba(139, 119, 101, 0.1) 51px);"></div>

    <!-- 纸张噪点纹理 -->
    <div class="absolute inset-0 opacity-10 pointer-events-none"
      style="background-image: url('data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E');"></div>

    <!-- 木质办公桌渐变 -->
    <div class="absolute inset-0 bg-gradient-to-b from-[#2a2218] via-[#1a1510] to-[#0f0c08]"></div>
    <!-- 顶部灯光效果 -->
    <div class="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-96 bg-gradient-to-b from-amber-900/20 to-transparent rounded-full blur-3xl"></div>

    <!-- 返回按钮 -->
    <button @click="goBack"
      class="absolute top-6 left-6 z-50 px-4 py-2 bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600 rounded-lg text-gray-400 hover:text-white transition flex items-center gap-2 backdrop-blur">
      <span>←</span>
      <span>返回大厅</span>
    </button>

    <!-- 标题 -->
    <header class="relative z-10 text-center pt-12 pb-8">
      <div class="inline-block px-6 py-2 bg-red-900/30 border-2 border-red-600/50 rounded-lg mb-4">
        <span class="text-red-400 font-bold tracking-widest text-sm">🔒 TOP SECRET // EYES ONLY</span>
      </div>
      <h1 class="text-4xl md:text-5xl font-black text-[#d4a574] tracking-wider drop-shadow-2xl"
        style="font-family: 'Courier New', monospace;">
        绝密档案室
      </h1>
      <p class="text-gray-500 mt-2 text-sm tracking-widest">HARD LEGENDS ARCHIVE // CLASSIFIED</p>
    </header>

    <!-- 主要内容区 -->
    <main class="relative z-10 px-8 pb-12">
      <div class="max-w-7xl mx-auto grid grid-cols-12 gap-8" style="min-height: 70vh;">

        <!-- 左侧：档案画廊 -->
        <section class="col-span-5 flex flex-col">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-amber-600/80 text-sm font-bold tracking-widest">📁 AVAILABLE DOSSIERS</h2>
            <span class="text-gray-600 text-xs">{{ availableScenarios.length }} RECORDS FOUND</span>
          </div>

          <!-- 横向滚动的档案卡片 -->
          <div class="flex-1 overflow-x-auto pb-4 custom-scrollbar">
            <div class="flex gap-6 items-center" style="min-height: 400px;">
              <div v-for="(hero, index) in availableScenarios" :key="hero.id"
                @click="selectHero(hero, index)"
                class="relative cursor-pointer transition-all duration-500 flex-shrink-0"
                :class="[
                  selectedIndex === index ? 'z-20' : 'z-10 hover:z-15',
                  selectedIndex === index ? 'scale-105' : 'hover:scale-102'
                ]"
                :style="getDossierStyle(index)">

                <!-- 档案袋主体 -->
                <div class="w-56 h-80 rounded-lg relative overflow-hidden transition-all duration-500"
                  :class="[
                    selectedIndex === index
                      ? 'bg-gradient-to-br from-[#c4a574] to-[#8b7355] shadow-2xl shadow-amber-900/50'
                      : 'bg-gradient-to-br from-[#8b7355] to-[#5c4a35] shadow-xl'
                  ]">

                  <!-- 纸张纹理 -->
                  <div class="absolute inset-0 opacity-30"
                    style="background-image: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px);"></div>

                  <!-- 顶部标签区 -->
                  <div class="absolute top-0 left-0 right-0 h-12 bg-gradient-to-b from-black/20 to-transparent"></div>

                  <!-- 绝密印章 -->
                  <div class="absolute top-4 right-4 w-16 h-16 rounded-full border-4 border-red-700/80 flex items-center justify-center transform rotate-12"
                    :class="selectedIndex === index ? 'opacity-100' : 'opacity-70'">
                    <div class="text-center">
                      <div class="text-[10px] font-black text-red-800 leading-tight">TOP<br>SECRET</div>
                    </div>
                  </div>

                  <!-- 档案编号 -->
                  <div class="absolute top-4 left-4 text-[10px] font-mono text-black/60">
                    NO. {{ String(index + 1).padStart(3, '0') }}
                  </div>

                  <!-- 封口贴 -->
                  <div class="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-black/30 to-transparent"></div>
                  <div class="absolute bottom-8 left-1/2 -translate-x-1/2 w-32 h-8 bg-red-800/80 rounded flex items-center justify-center transform -rotate-2">
                    <span class="text-white text-xs font-bold tracking-widest">CONFIDENTIAL</span>
                  </div>

                  <!-- 选中状态展开内容 -->
                  <div v-if="selectedIndex === index"
                    class="absolute inset-0 flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#d4b896] to-[#a08060] animate-fade-in">
                    <!-- 超大立绘 -->
                    <div class="w-32 h-32 rounded-full border-4 border-red-700/50 overflow-hidden shadow-2xl mb-3">
                      <AvatarImage
                        :src="hero.presidents?.[0]?.portrait || '/default-hero.svg'"
                        :alt="hero.name"
                        :vintage-filter="true"
                        container-class="w-full h-full"
                        image-class="sepia-[.3]"
                        fallback-icon="👤"
                      />
                    </div>

                    <!-- 名字 -->
                    <h3 class="text-lg font-black text-black/80 text-center mb-1" style="font-family: 'Courier New', monospace;">
                      {{ hero.name }}
                    </h3>

                    <!-- 称号 -->
                    <p class="text-xs text-red-800/80 text-center font-bold mb-2">
                      {{ hero.title || '无名氏' }}
                    </p>

                    <!-- 标签 -->
                    <div class="flex flex-wrap gap-1 justify-center">
                      <span v-for="tag in hero.tags?.slice(0, 2)" :key="tag"
                        class="px-2 py-0.5 bg-red-800/20 text-red-900 text-[10px] rounded border border-red-800/30">
                        {{ tag }}
                      </span>
                    </div>
                  </div>

                  <!-- 未选中状态预览 -->
                  <div v-else class="absolute inset-0 flex flex-col items-center justify-center p-6">
                    <div class="w-20 h-20 rounded-full border-2 border-black/30 overflow-hidden mb-4 opacity-60">
                      <AvatarImage
                        :src="hero.presidents?.[0]?.portrait || '/default-hero.svg'"
                        :alt="hero.name"
                        container-class="w-full h-full"
                        fallback-icon="❓"
                      />
                    </div>
                    <div class="text-black/60 text-sm font-bold text-center">
                      {{ hero.name }}
                    </div>
                    <div class="mt-4 text-black/40 text-xs text-center">
                      点击打开档案
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 滚动提示 -->
          <div class="mt-4 text-center text-gray-600 text-xs">
            ← 左右滑动查看更多档案 →
          </div>
        </section>

        <!-- 右侧：人物详情 -->
        <section class="col-span-7 flex flex-col">
          <div v-if="selectedHero" class="flex-1 bg-gradient-to-br from-[#f5e6c8] to-[#d4c4a0] rounded-lg border-4 border-[#8b7355] shadow-2xl p-8 relative overflow-hidden">

            <!-- 纸张纹理 -->
            <div class="absolute inset-0 opacity-20 pointer-events-none"
              style="background-image: repeating-linear-gradient(0deg, transparent, transparent 24px, rgba(139, 119, 101, 0.1) 24px, rgba(139, 119, 101, 0.1) 25px);"></div>
            <div class="absolute inset-0 opacity-5 pointer-events-none"
              style="background-image: url('data:image/svg+xml,%3Csvg viewBox=%220 0 400 400%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E');"></div>

            <!-- 档案抬头 -->
            <div class="relative z-10 flex items-start justify-between mb-6 border-b-2 border-black/20 pb-4">
              <div>
                <div class="text-xs text-red-800 font-bold tracking-widest mb-1">CLASSIFIED PERSONNEL FILE</div>
                <h2 class="text-3xl font-black text-black" style="font-family: 'Courier New', monospace;">
                  {{ selectedHero.name }}
                </h2>
                <p class="text-lg text-red-800/80 font-bold mt-1">
                  {{ selectedHero.title }}
                </p>
              </div>

              <!-- 档案照片 -->
              <div class="w-28 h-36 border-2 border-black/40 bg-gray-300 overflow-hidden shadow-lg transform rotate-2">
                <AvatarImage
                  :src="selectedHero.presidents?.[0]?.portrait || '/default-hero.svg'"
                  :alt="selectedHero.name"
                  :vintage-filter="true"
                  container-class="w-full h-full"
                  image-class="sepia-[.4]"
                  fallback-icon="📷"
                />
              </div>
            </div>

            <!-- 标签区 -->
            <div class="relative z-10 flex flex-wrap gap-2 mb-6">
              <span v-for="tag in selectedHero.tags" :key="tag"
                class="px-3 py-1 bg-red-800/20 text-red-900 text-sm font-bold rounded border-2 border-red-800/40 transform hover:scale-105 transition">
                {{ tag }}
              </span>
            </div>

            <!-- 打字机效果生平简述 -->
            <div class="relative z-10 flex-1 bg-[#fff8e7] rounded border border-[#c4b896] p-6 shadow-inner">
              <div class="flex items-center gap-2 mb-3 text-amber-800/60 text-xs font-bold">
                <span>📝</span>
                <span>BIOGRAPHY // AUTOTYPED</span>
              </div>
              <div class="font-mono text-sm leading-relaxed text-black/80 whitespace-pre-wrap min-h-[150px]">
                {{ typewriterText }}
                <span v-if="isTyping" class="inline-block w-2 h-4 bg-black/60 ml-1 animate-pulse"></span>
              </div>
            </div>

            <!-- 元信息 -->
            <div class="relative z-10 mt-4 flex items-center gap-6 text-xs text-black/60">
              <span>📅 {{ selectedHero.startYear }} - {{ selectedHero.endYear }}</span>
              <span>📍 {{ selectedHero.location || '未知地点' }}</span>
              <span>🔒 权限等级：最高机密</span>
            </div>

            <!-- 开始游戏按钮 -->
            <div class="relative z-10 mt-6 flex justify-center">
              <button @click="startHeroGame"
                class="group relative px-12 py-4 bg-gradient-to-r from-red-800 via-red-700 to-red-800 hover:from-red-700 hover:via-red-600 hover:to-red-700 text-white font-black text-lg rounded-lg shadow-2xl shadow-red-900/50 transition-all duration-300 transform hover:scale-105 overflow-hidden border-2 border-red-900">
                <!-- 按钮光效 -->
                <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>

                <div class="flex items-center gap-3">
                  <span class="text-2xl">🔓</span>
                  <span>揭开传奇 / 载入人生</span>
                  <span class="text-2xl">⚔️</span>
                </div>
              </button>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-else class="flex-1 flex items-center justify-center">
            <div class="text-center text-gray-500">
              <div class="text-6xl mb-4">📂</div>
              <p>请从左侧选择一个档案</p>
            </div>
          </div>
        </section>
      </div>
    </main>

    <!-- 底部装饰 -->
    <footer class="relative z-10 py-6 text-center text-[#5c4a35] text-xs tracking-widest">
      <p>CLASSIFIED BY AUTHORITY OF THE ARCHIVE DIRECTORATE</p>
      <p class="mt-1">UNAUTHORIZED ACCESS IS A FEDERAL OFFENSE</p>
    </footer>
  </div>
</template>

<style scoped>
/* 自定义滚动条 */
.custom-scrollbar::-webkit-scrollbar {
  height: 8px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(139, 119, 101, 0.2);
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(139, 119, 101, 0.5);
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(139, 119, 101, 0.7);
}

/* 淡入动画 */
@keyframes fade-in {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
.animate-fade-in {
  animation: fade-in 0.4s ease-out;
}

/* 选中卡片光晕 */
.selected-glow {
  box-shadow: 0 0 60px rgba(212, 165, 116, 0.4);
}
</style>
