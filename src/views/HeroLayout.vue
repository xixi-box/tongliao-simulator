<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import HeroSkillPanel from '../components/HeroSkillPanel.vue'
import AvatarImage from '../components/AvatarImage.vue'

const props = defineProps({
  engine: {
    type: Object,
    required: true
  }
})

const emit = defineEmits([
  'show-event',
  'show-gameover',
  'show-timejump',
  'show-president-exit',
  'show-paralysis',
  'show-coup',
  'show-skill-awaken',
  'complete-legendary'
])

// 解构引擎
const {
  gameState,
  currentPresident,
  currentAP, // 保留用于兼容性
  isProcessing,
  isInPrologue,
  getCurrentLifeStage,
  hasMorePrologueEvents,
  currentAge, // Phase 45: 使用引擎提供的响应式年龄
  getCurrentPortrait,
  getAgePhase,
  getAgingDebuffs,
  hasCondition,
  canCompleteLegendaryEnding,
  processNextTurn,
  processSkillUse,
  triggerNextPrologue,
  triggerLegendaryEnding,
  checkOverwork, // Phase 42: 过劳检查
  addLog
} = props.engine

// ========== 本地状态 ==========
const isFastForwarding = ref(false)
const activeTab = ref('inventory') // 'inventory' | 'companions'
const typedLogs = ref([]) // 打字机效果的日志
const isTyping = ref(false)
const logContainerRef = ref(null)

// 当前立绘
const currentPortrait = computed(() => getCurrentPortrait())

// 是否在序章
const inPrologue = computed(() => isInPrologue())

// 当前阶段
const currentStage = computed(() => getCurrentLifeStage())

// 衰老 Debuff
const agingDebuffs = computed(() => getAgingDebuffs())

// 主题色
const themeColor = computed(() => currentPresident.value?.theme_color || '#D4AF37')

// 执念进度
const obsessionProgress = computed(() => {
  if (!gameState.obsession) return 0
  return Math.min(100, Math.floor((gameState.obsession.current / gameState.obsession.max) * 100))
})

const currentObsessionStage = computed(() => {
  if (!gameState.obsession?.stages?.length) return null

  let stage = gameState.obsession.stages[0]
  gameState.obsession.stages.forEach(candidate => {
    if (obsessionProgress.value >= (candidate.min_percent ?? 0)) {
      stage = candidate
    }
  })
  return stage
})

const nextObsessionStage = computed(() => {
  if (!gameState.obsession?.stages?.length || !currentObsessionStage.value) return null
  const currentIndex = gameState.obsession.stages.findIndex(stage => stage.id === currentObsessionStage.value.id)
  return gameState.obsession.stages[currentIndex + 1] || null
})

// Phase 42: 体力值 (替代AP)
const stamina = computed(() => gameState.stamina || 0)

// Phase 42: 个人状态
const conditions = computed(() => gameState.conditions || [])

// Phase 42: 体力是否处于危险状态
const isStaminaCritical = computed(() => stamina.value < 20)

// Phase 42: 状态徽章
const conditionBadges = computed(() => {
  const badges = []
  if (hasCondition('生病')) {
    badges.push({ name: '生病', icon: '🤒', color: 'text-red-400 bg-red-900/30 border-red-600/50' })
  }
  if (hasCondition('负伤')) {
    badges.push({ name: '负伤', icon: '🩹', color: 'text-amber-400 bg-amber-900/30 border-amber-600/50' })
  }
  if (hasCondition('极度亢奋')) {
    badges.push({ name: '亢奋', icon: '⚡', color: 'text-yellow-400 bg-yellow-900/30 border-yellow-600/50' })
  }
  if (badges.length === 0) {
    badges.push({ name: '健康', icon: '💚', color: 'text-green-400 bg-green-900/30 border-green-600/50' })
  }
  return badges
})

// 个人属性映射
const personalStats = computed(() => {
  const mapping = gameState.scenario?.stats_mapping || {}
  return Object.entries(mapping).map(([key, config]) => ({
    key,
    ...config,
    value: gameState[config.key] || 0
  }))
})

// 行囊物品
const inventory = computed(() => gameState.inventory || [])

// 羁绊随从（从 scenario 中获取）
const companions = computed(() => {
  return gameState.companions || []
})

// ========== 打字机日志效果 ==========
watch(() => gameState.logs, async (newLogs, oldLogs) => {
  if (!oldLogs || newLogs.length === oldLogs.length) return

  // 只处理新增的日志
  const newLog = newLogs[0]
  if (!typedLogs.value.includes(newLog)) {
    await typeLog(newLog)
  }

  await nextTick()
  if (logContainerRef.value) {
    logContainerRef.value.scrollTop = 0
  }
}, { deep: true })

async function typeLog(logText) {
  if (isTyping.value) {
    // 如果正在打字，直接添加完整文本
    typedLogs.value.unshift({ text: logText, full: true })
    return
  }

  isTyping.value = true
  const entry = { text: '', full: false, timestamp: Date.now() }
  typedLogs.value.unshift(entry)

  // 逐字显示
  for (let i = 0; i < logText.length; i++) {
    entry.text = logText.slice(0, i + 1)
    await new Promise(resolve => setTimeout(resolve, 20)) // 打字速度
  }

  entry.full = true
  isTyping.value = false
}

// ========== 时间控制 ==========
async function handleNextTurn(months = 1) {
  // Phase 42: 检查过劳（体力低于20强行结束回合）
  if (stamina.value < 20) {
    const overworked = checkOverwork()
    if (overworked) {
      // 生病后仍可继续，但会有状态影响
    }
  }

  if (inPrologue.value) {
    const result = triggerNextPrologue()
    if (result) {
      if (result.type === 'event') {
        emit('show-event', result.event)
      } else if (result.type === 'stage_advanced') {
        addLog(`🎭 进入新阶段：${result.stage.name}`)
      }
    }
    return
  }

  isFastForwarding.value = months > 1

  const result = await processNextTurn(months)

  isFastForwarding.value = false

  if (result.gameOver) {
    emit('show-gameover', result.reason)
    return
  }

  if (result.eventTriggered && result.eventData) {
    const { type, event, data } = result.eventData

    if (type === 'coup') {
      emit('show-coup', data)
    } else if (type === 'paralysis') {
      emit('show-paralysis', data)
    } else if (type === 'event') {
      emit('show-event', event)
    }
  }
}

// 推进命运（序章模式）
function onAdvanceDestiny() {
  const result = triggerNextPrologue()
  if (result) {
    if (result.type === 'event') {
      emit('show-event', result.event)
    } else if (result.type === 'stage_advanced') {
      addLog(`🎭 进入新阶段：${result.stage.name}`)
    }
  }
}

// 技能使用
function onSkillUsed(skill) {
  const result = processSkillUse(skill.id)
  if (result.success) {
    addLog(`👑 使用了【${skill.name}】`)
  }
}

// 完成传奇结局
function onCompleteLegendary() {
  const result = triggerLegendaryEnding()
  if (result.success) {
    emit('complete-legendary', result)
  }
}

// 获取年龄阶段颜色
function getAgePhaseColor() {
  const age = currentAge.value
  if (age >= 70) return 'text-red-400'
  if (age >= 60) return 'text-amber-400'
  if (age >= 40) return 'text-yellow-400'
  return 'text-[#c6d39d]'
}

// 获取属性条颜色（RPG 风格）
function getStatBarColor(key) {
  const colorMap = {
    health: 'from-red-600 to-red-400',
    energy: 'from-[#8d6334] to-[#d3a85f]',
    charm: 'from-pink-600 to-pink-400',
    wit: 'from-purple-600 to-purple-400',
    luck: 'from-[#5a7146] to-[#b7c68d]',
    infamy: 'from-orange-600 to-orange-400',
    wanted: 'from-red-700 to-red-500'
  }
  return colorMap[key] || 'from-gray-600 to-gray-400'
}

// 获取物品稀有度颜色
function getItemRarityColor(item) {
  const rarity = item.rarity || 'common'
  const colors = {
    common: 'border-gray-600 bg-gray-800/50',
    rare: 'border-[#9f7443] bg-[#4f3927]/70',
    epic: 'border-purple-500 bg-purple-900/30',
    legendary: 'border-yellow-500 bg-yellow-900/30'
  }
  return colors[rarity] || colors.common
}

// 使用物品
function onUseItem(item) {
  if (item.consumable) {
    addLog(`🎒 使用了 ${item.name}`)
    // 应用物品效果
    if (item.effects) {
      Object.entries(item.effects).forEach(([key, value]) => {
        if (gameState[key] !== undefined) {
          gameState[key] = Math.max(0, Math.min(100, gameState[key] + value))
        }
      })
    }
  }
}
</script>

<template>
  <div class="h-full flex flex-col relative"
    :style="{ '--theme-color': themeColor }">

    <!-- 动态背景光晕 -->
    <div class="absolute inset-0 pointer-events-none"
      :style="{
        background: `radial-gradient(ellipse at 30% 20%, ${themeColor}15 0%, transparent 50%),
                     radial-gradient(ellipse at 70% 80%, ${themeColor}10 0%, transparent 40%)`
      }">
    </div>

    <!-- 皮革纹理背景 -->
    <div class="absolute inset-0 pointer-events-none opacity-5"
      style="background-image: url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23d4a574\' fill-opacity=\'0.4\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E');">
    </div>

    <!-- ===== Header ===== -->
    <header class="relative z-10 bg-gradient-to-r from-gray-900/95 via-gray-800/95 to-gray-900/95 border-b-2 px-6 py-3 flex items-center justify-between"
      :style="{ borderColor: themeColor + '40' }">
      <!-- Left: Hero Identity -->
      <div class="flex items-center gap-4">
        <div class="relative">
          <div class="w-14 h-14 rounded-full border-2 overflow-hidden shadow-lg"
            :style="{ borderColor: themeColor }">
            <AvatarImage
              :src="currentPortrait"
              :alt="currentPresident?.name"
              container-class="w-full h-full"
              :image-class="currentAge >= 60 ? 'sepia-[.3]' : ''"
              fallback-icon="👤"
            />
          </div>
          <div class="absolute -bottom-1 -right-1 bg-gray-900 rounded-full px-2 py-0.5 border text-xs font-bold"
            :style="{ borderColor: themeColor, color: themeColor }">
            {{ currentAge }}岁
          </div>
        </div>
        <div>
          <h1 class="text-xl font-bold" :style="{ color: themeColor }">
            {{ currentPresident?.name }}
          </h1>
          <p class="text-sm text-gray-400">{{ currentPresident?.title }}</p>
        </div>
      </div>

      <!-- Center: Stage Badge -->
      <div v-if="currentStage" class="px-6 py-2 rounded-lg border bg-black/30"
        :style="{ borderColor: themeColor + '50' }">
        <div class="text-xs text-gray-500 mb-0.5">当前阶段</div>
        <div class="text-sm font-bold" :style="{ color: themeColor }">
          {{ currentStage.name }}
        </div>
      </div>

      <!-- Right: Core Stats -->
      <div class="flex items-center gap-6">
        <!-- Health & Energy Mini Bars -->
        <div class="flex gap-4">
          <div class="flex items-center gap-2">
            <span class="text-red-400">❤️</span>
            <div class="w-20 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div class="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all"
                :style="{ width: `${gameState.health}%` }"
                :class="{ 'animate-pulse': gameState.health < 30 }" />
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-[#ddb66f]">⚡</span>
            <div class="w-20 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div class="h-full bg-gradient-to-r from-[#8d6334] to-[#d3a85f] transition-all"
                :style="{ width: `${gameState.energy}%` }" />
            </div>
          </div>
        </div>

        <div class="h-8 w-px bg-gray-700"></div>

        <!-- Phase 42: 体力槽 (替代AP) -->
        <div class="flex flex-col gap-2">
          <!-- 状态徽章 -->
          <div class="flex gap-1 justify-end">
            <div v-for="badge in conditionBadges" :key="badge.name"
              class="px-2 py-0.5 rounded text-xs border flex items-center gap-1"
              :class="badge.color">
              <span>{{ badge.icon }}</span>
              <span>{{ badge.name }}</span>
            </div>
          </div>

          <!-- 体力条 -->
          <div class="flex items-center gap-3">
            <div class="flex items-center gap-2">
              <span class="text-2xl" :class="isStaminaCritical ? 'animate-pulse text-red-500' : 'text-[#c6d39d]'">
                {{ isStaminaCritical ? '💔' : '💚' }}
              </span>
              <div class="w-28 h-4 bg-gray-800 rounded-full overflow-hidden border-2"
                :class="isStaminaCritical ? 'border-red-600 animate-pulse' : 'border-[#5f744a]'">
                <div class="h-full bg-gradient-to-r from-[#586f45] via-[#80945f] to-[#b8c78d] transition-all relative"
                  :style="{ width: `${stamina}%` }"
                  :class="{ 'animate-pulse': stamina < 30 }">
                  <!-- 流动效果 -->
                  <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
                </div>
              </div>
            </div>
            <span class="font-bold text-sm" :class="isStaminaCritical ? 'text-red-400' : 'text-[#c6d39d]'">
              {{ stamina }}/100
            </span>
          </div>
        </div>

        <div class="h-8 w-px bg-gray-700"></div>

        <!-- Treasury (Hero Mode: Personal Funds) -->
        <div class="text-sm">
          <span class="text-gray-500">💰</span>
          <span :class="gameState.treasury < 0 ? 'text-red-400' : 'text-yellow-400'">
            {{ gameState.treasury }}
          </span>
        </div>
      </div>
    </header>

    <!-- ===== Main Content ===== -->
    <div class="flex-1 grid grid-cols-12 gap-4 p-4 min-h-0 relative z-10">

      <!-- ===== Left: 英雄本纪 (Character Sheet) ===== -->
      <aside class="col-span-4 flex flex-col gap-4">
        <!-- 超大半身立绘 -->
        <div class="relative flex-shrink-0 hero-portrait-panel">
          <div class="absolute inset-0 rounded-2xl border-2 overflow-hidden shadow-2xl"
            :style="{ borderColor: themeColor + '60' }">
            <!-- 背景光晕 -->
            <div class="absolute inset-0 opacity-30"
              :style="{ background: `radial-gradient(circle at center, ${themeColor}40 0%, transparent 70%)` }">
            </div>
            <AvatarImage
              :src="currentPortrait"
              :alt="currentPresident?.name"
              container-class="w-full h-full relative z-10"
              :image-class="currentAge >= 60 ? 'sepia-[.3]' : ''"
              fallback-icon="🎭"
            />

            <!-- 阶段徽章 -->
            <div class="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold bg-black/60 backdrop-blur border"
              :style="{ borderColor: themeColor, color: themeColor }">
              {{ getAgePhase() }}
            </div>

            <!-- Phase 42: 低体力警告 -->
            <div v-if="isStaminaCritical" class="absolute top-4 right-4 px-3 py-2 bg-red-900/90 rounded-lg border-2 border-red-500 animate-pulse">
              <div class="text-red-400 text-xs font-bold flex items-center gap-1">
                <span>⚠️</span>
                <span>体力告急！继续行动可能生病</span>
              </div>
            </div>

            <!-- 衰老 Debuff 标签 -->
            <div v-if="agingDebuffs.length > 0" class="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
              <div v-for="debuff in agingDebuffs" :key="debuff.title"
                class="px-2 py-1 bg-red-900/80 rounded text-xs text-red-200 border border-red-600/50">
                {{ debuff.icon }} {{ debuff.title }}
              </div>
            </div>
          </div>
        </div>

        <!-- Phase 42: 体力槽详细版 -->
        <div class="flex-shrink-0 p-4 rounded-xl border bg-gradient-to-br from-gray-800/90 to-gray-900/90"
          :class="isStaminaCritical ? 'border-red-600/50' : 'border-[#5f744a]/40'"
          :style="{ borderColor: isStaminaCritical ? undefined : themeColor + '40' }">
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm font-bold flex items-center gap-2"
              :class="isStaminaCritical ? 'text-red-400' : 'text-[#c6d39d]'">
              <span class="text-xl">{{ isStaminaCritical ? '💔' : '💚' }}</span>
              <span>体力值</span>
            </span>
            <div class="flex items-center gap-2">
              <span class="text-lg font-bold" :class="isStaminaCritical ? 'text-red-400' : 'text-[#c6d39d]'">
                {{ stamina }}/100
              </span>
              <!-- 状态指示器 -->
              <div v-if="conditions.length > 0" class="flex gap-1">
                <span v-for="cond in conditions" :key="cond" class="text-xs px-2 py-0.5 rounded bg-gray-700 text-gray-300">
                  {{ cond }}
                </span>
              </div>
            </div>
          </div>
          <div class="h-5 bg-gray-900 rounded-full overflow-hidden border-2 relative"
            :class="isStaminaCritical ? 'border-red-600' : 'border-[#5f744a]'">
            <!-- 心跳动画背景 -->
            <div v-if="stamina > 50" class="absolute inset-0 bg-[#90a66a]/10 animate-pulse"></div>
            <!-- 体力条 -->
            <div class="h-full bg-gradient-to-r transition-all duration-500 relative"
              :class="isStaminaCritical ? 'from-red-700 via-red-600 to-red-500' : 'from-[#586f45] via-[#80945f] to-[#b8c78d]'"
              :style="{ width: `${stamina}%` }">
              <!-- 高光效果 -->
              <div class="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent"></div>
              <!-- 流光效果 -->
              <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer"></div>
            </div>
          </div>
          <p v-if="isStaminaCritical" class="text-xs text-red-400 mt-2 text-center animate-pulse">
            ⚠️ 体力低于20！强行行动有70%概率生病！
          </p>
          <p v-else class="text-xs text-gray-500 mt-2 text-center">
            每回合恢复40点体力 | 技能消耗15-30点体力
          </p>
        </div>

        <!-- 宿命进度条（华丽金/红色） -->
        <div v-if="gameState.obsession" class="flex-shrink-0 p-4 rounded-xl border bg-gradient-to-br from-gray-800/90 to-gray-900/90"
          :style="{ borderColor: themeColor + '40' }">
          <div class="flex items-center justify-between mb-2">
            <div>
              <span class="text-sm font-bold flex items-center gap-2">
                <span class="text-xl">👑</span>
                <span :style="{ color: themeColor }">{{ gameState.obsession.name }}</span>
              </span>
              <div v-if="currentObsessionStage" class="mt-1 text-xs text-gray-400">
                当前阶段：<span class="font-semibold" :style="{ color: themeColor }">{{ currentObsessionStage.name }}</span>
              </div>
            </div>
            <span class="text-lg font-bold" :class="obsessionProgress >= 100 ? 'text-yellow-400' : 'text-gray-400'">
              {{ obsessionProgress }}%
            </span>
          </div>
          <div class="h-4 bg-gray-900 rounded-full overflow-hidden border border-gray-700 relative">
            <!-- 流光背景 -->
            <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer"></div>
            <!-- 进度条 -->
            <div class="h-full bg-gradient-to-r from-yellow-700 via-yellow-500 to-red-500 transition-all duration-700 relative"
              :style="{ width: `${obsessionProgress}%` }">
              <div class="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent"></div>
              <!-- 光点 -->
              <div v-if="obsessionProgress > 0" class="absolute right-0 top-0 bottom-0 w-2 bg-white/80 blur-sm"></div>
            </div>
          </div>
          <p class="text-xs text-gray-500 mt-2 text-center">
            {{ currentObsessionStage?.description || gameState.obsession.description }}
          </p>
          <p v-if="nextObsessionStage" class="text-[11px] text-center mt-1 text-gray-600">
            下个阶段 {{ nextObsessionStage.name }}：{{ nextObsessionStage.min_percent }}%
          </p>

          <!-- 完成宿命按钮 -->
          <button v-if="canCompleteLegendaryEnding()" @click="onCompleteLegendary"
            class="w-full mt-3 py-3 rounded-xl font-bold text-white transition transform hover:scale-105 animate-pulse"
            :style="{ background: `linear-gradient(135deg, ${themeColor}, ${themeColor}aa)` }">
            👑 完成宿命
          </button>
        </div>

        <!-- 三围面板（RPG 血条/蓝条样式） -->
         <div class="p-4 rounded-xl border bg-gradient-to-br from-gray-800/90 to-gray-900/90"
           :style="{ borderColor: themeColor + '40' }">
          <h3 class="text-sm font-bold mb-3 flex items-center gap-2" :style="{ color: themeColor }">
            <span>📊</span>
            <span>个人属性</span>
          </h3>
          <div class="space-y-4">
            <div v-for="stat in personalStats" :key="stat.key" class="group">
              <div class="flex items-start gap-3 mb-2">
                <span class="mt-0.5 text-base">{{ stat.icon }}</span>
                <div class="min-w-0 flex-1">
                  <div class="text-sm font-semibold text-gray-200 leading-tight break-words">
                    {{ stat.name }}
                  </div>
                  <div v-if="stat.description" class="mt-1 text-[11px] leading-relaxed text-gray-500 break-words">
                    {{ stat.description }}
                  </div>
                </div>
                <span class="shrink-0 text-lg font-bold" :style="{ color: themeColor }">{{ stat.value }}</span>
              </div>
              <div class="flex items-center gap-3">
                <div class="flex-1 h-3 bg-gray-900 rounded-full overflow-hidden border border-gray-700">
                  <div class="h-full bg-gradient-to-r transition-all duration-500 relative"
                    :class="getStatBarColor(stat.key)"
                    :style="{ width: `${Math.min(100, Math.max(0, stat.value))}%` }">
                    <div class="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent"></div>
                  </div>
                </div>
                <span class="w-12 shrink-0 text-right text-xs text-gray-500">
                  {{ Math.min(100, Math.max(0, stat.value)) }}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- ===== Center: 岁月日志 (The Chronicle) ===== -->
      <main class="col-span-5 flex flex-col">
        <div class="h-[560px] flex flex-col rounded-xl border overflow-hidden relative"
          :style="{ borderColor: themeColor + '40' }">
          <!-- 羊皮纸背景 -->
          <div class="absolute inset-0 opacity-10"
            style="background: linear-gradient(135deg, #d4a574 0%, #8b6914 50%, #d4a574 100%);">
          </div>
          <div class="absolute inset-0"
            style="background-image: repeating-linear-gradient(0deg, transparent, transparent 28px, rgba(139, 105, 20, 0.1) 28px, rgba(139, 105, 20, 0.1) 29px);">
          </div>

          <!-- 日志标题 -->
          <div class="relative z-10 p-4 border-b bg-gradient-to-r from-gray-900/90 to-gray-800/90"
            :style="{ borderColor: themeColor + '30' }">
            <h2 class="text-lg font-bold flex items-center gap-2" :style="{ color: themeColor }">
              <span>📜</span>
              <span>岁月日志</span>
              <span class="text-xs text-gray-500 font-normal">- {{ gameState.year }}年{{ gameState.month }}月</span>
            </h2>
          </div>

          <!-- 打字机日志列表 -->
          <div ref="logContainerRef" class="relative z-10 flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
            <div v-for="(log, index) in gameState.logs.slice(0, 50)" :key="index"
              class="p-3 rounded-lg border-l-4 text-sm font-serif leading-relaxed bg-amber-900/10 border-amber-600/30 text-amber-100"
              :style="{ borderLeftColor: themeColor }">
              <span>{{ log }}</span>
            </div>

            <!-- 初始提示 -->
            <div v-if="gameState.logs.length === 0" class="text-center text-amber-700/50 py-12 italic">
              「{{ currentPresident?.name }}的故事，从这里开始...」
            </div>
          </div>
        </div>

        <!-- 时间控制区 -->
        <div class="mt-4 flex-shrink-0 p-4 rounded-xl border bg-gradient-to-br from-gray-800/90 to-gray-900/90"
          :style="{ borderColor: themeColor + '40' }">
          <!-- 序章模式：推进命运 -->
          <div v-if="inPrologue" class="text-center">
            <div class="text-xs mb-2 animate-pulse" :style="{ color: themeColor }">
              {{ currentStage?.name }} - 序章阶段
            </div>
            <button @click="onAdvanceDestiny"
              class="w-full py-4 rounded-xl font-bold text-white transition transform hover:scale-[1.02] shadow-lg"
              :style="{ background: `linear-gradient(135deg, ${themeColor}, ${themeColor}88)` }">
              <div class="flex flex-col items-center gap-1">
                <span class="text-2xl">⚡</span>
                <span>推进命运</span>
                <span class="text-xs opacity-70">触发下一个成长事件</span>
              </div>
            </button>
          </div>

          <!-- 正常模式：时间控制 -->
          <div v-else>
            <div class="text-xs text-gray-500 mb-2 text-center">时间流转</div>
            <div class="grid grid-cols-3 gap-3">
              <button v-for="months in [1, 3, 12]" :key="months"
                @click="handleNextTurn(months)"
                :disabled="isProcessing"
                class="py-3 rounded-lg font-bold transition border"
                :class="isProcessing ? 'opacity-50 bg-gray-800 border-gray-700' : 'hover:scale-105 bg-gray-800/50 border-gray-600 hover:border-gray-500'"
                :style="{ color: themeColor }">
                <div class="text-lg mb-1">{{ months === 1 ? '⏭️' : months === 3 ? '⏩' : '⏩⏩' }}</div>
                <div class="text-xs">{{ months === 1 ? '1个月' : months === 3 ? '1季度' : '1年' }}</div>
              </button>
            </div>
            <div v-if="isFastForwarding" class="mt-2 text-center text-xs animate-pulse" :style="{ color: themeColor }">
              岁月如梭...
            </div>
          </div>
        </div>
      </main>

      <!-- ===== Right: 行囊与羁绊 (Inventory & Companions) ===== -->
      <aside class="col-span-3 min-h-0 flex flex-col gap-4">
        <!-- Tabs -->
        <div class="flex rounded-lg overflow-hidden border" :style="{ borderColor: themeColor + '40' }">
          <button v-for="tab in ['inventory', 'companions']" :key="tab"
            @click="activeTab = tab"
            class="flex-1 py-2 text-sm font-semibold transition"
            :class="activeTab === tab ? 'text-white' : 'text-gray-500 hover:text-gray-300 bg-gray-800/50'"
            :style="activeTab === tab ? { background: themeColor + '40', color: themeColor } : {}"
          >
            {{ tab === 'inventory' ? '🎒 行囊' : '👥 羁绊' }}
          </button>
        </div>

        <!-- Tab Content -->
        <div class="flex-1 min-h-0 p-4 rounded-xl border bg-gradient-to-br from-gray-800/90 to-gray-900/90 overflow-y-auto"
          :style="{ borderColor: themeColor + '40' }">

          <!-- 行囊 Tab -->
          <div v-if="activeTab === 'inventory'" class="space-y-3">
            <div v-if="inventory.length === 0" class="text-center text-gray-500 py-8">
              <div class="text-3xl mb-2">🎒</div>
              <p class="text-sm">行囊空空如也</p>
              <p class="text-xs text-gray-600 mt-1">去黑市或事件中获得道具</p>
            </div>

            <!-- 网格物品栏 -->
            <div class="grid grid-cols-3 gap-2">
              <div v-for="item in inventory" :key="item.id"
                class="aspect-square rounded-lg border-2 p-2 cursor-pointer transition hover:scale-110 group relative"
                :class="getItemRarityColor(item)"
                @click="onUseItem(item)">
                <!-- 物品图标 -->
                <div class="w-full h-full flex items-center justify-center text-2xl">
                  {{ item.icon || '📦' }}
                </div>
                <!-- 物品名称 -->
                <div class="absolute bottom-1 left-1 right-1 text-[10px] text-center text-gray-300 truncate">
                  {{ item.name }}
                </div>

                <!-- Hover 提示 -->
                <div class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-40 p-2 rounded-lg bg-gray-900 border border-gray-600 opacity-0 group-hover:opacity-100 transition pointer-events-none z-20">
                  <div class="font-bold text-sm mb-1" :style="{ color: themeColor }">{{ item.name }}</div>
                  <p class="text-xs text-gray-400 mb-2">{{ item.desc }}</p>
                  <div v-if="item.effects" class="text-xs space-y-1">
                    <div v-for="(value, key) in item.effects" :key="key" class="text-green-400">
                      {{ key }}: {{ value > 0 ? '+' : '' }}{{ value }}
                    </div>
                  </div>
                  <div v-if="item.passive" class="text-xs text-amber-400 mt-1">【被动】</div>
                  <div v-if="item.consumable" class="text-xs text-[#d6b06a] mt-1">【消耗品】</div>
                </div>
              </div>
            </div>
          </div>

          <!-- 羁绊 Tab -->
          <div v-else class="space-y-3">
            <div v-if="companions.length === 0" class="text-center text-gray-500 py-8">
              <div class="text-3xl mb-2">👥</div>
              <p class="text-sm">暂无追随者</p>
              <p class="text-xs text-gray-600 mt-1">在旅途中结识伙伴</p>
            </div>

            <!-- 随从列表 -->
            <div v-for="companion in companions" :key="companion.id"
              class="p-3 rounded-lg border bg-gray-800/50 flex items-center gap-3"
              :style="{ borderColor: themeColor + '30' }">
              <div class="w-12 h-12 rounded-full border-2 overflow-hidden flex-shrink-0"
                :style="{ borderColor: themeColor + '60' }">
                <AvatarImage
                  :src="companion.portrait || ''"
                  :alt="companion.name"
                  container-class="w-full h-full"
                  :fallback-icon="companion.icon || '👤'"
                />
              </div>
              <div class="flex-1 min-w-0">
                <div class="font-bold text-sm truncate" :style="{ color: themeColor }">
                  {{ companion.name }}
                </div>
                <p class="text-xs text-gray-500 truncate">{{ companion.desc }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- 觉醒技能 (序章阶段隐藏) -->
        <div v-if="!inPrologue" class="p-4 rounded-xl border bg-gradient-to-br from-gray-800/90 to-gray-900/90"
          :style="{ borderColor: themeColor + '40' }">
          <h3 class="text-sm font-bold mb-3 flex items-center gap-2" :style="{ color: themeColor }">
            <span>✨</span>
            <span>觉醒技能</span>
          </h3>
          <HeroSkillPanel
            :skills="currentPresident?.active_skills || []"
            :current-a-p="currentAP"
            :current-stamina="stamina"
            :is-hero-mode="true"
            @skill-used="onSkillUsed"
          />
        </div>

        <!-- 序章阶段提示 -->
        <div v-else class="p-4 rounded-xl border bg-gradient-to-br from-gray-800/90 to-gray-900/90 text-center"
          :style="{ borderColor: themeColor + '40' }">
          <div class="text-4xl mb-2">🔒</div>
          <h3 class="text-sm font-bold mb-1" :style="{ color: themeColor }">帝王血脉尚未觉醒</h3>
          <p class="text-xs text-gray-400">完成序章剧情以解锁专属技能</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
/* Shimmer Animation */
@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}
.animate-shimmer {
  animation: shimmer 2s infinite;
}

/* Custom Scrollbar */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 3px;
}
::-webkit-scrollbar-thumb {
  background: rgba(212, 165, 116, 0.3);
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 165, 116, 0.5);
}

/* Typewriter cursor blink */
@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

.hero-portrait-panel {
  height: clamp(220px, 28vh, 360px);
  min-height: 220px;
}

</style>
