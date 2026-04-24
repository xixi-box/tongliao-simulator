<script setup>
import { ref, computed, watch } from 'vue'
import { gameState, viewState, switchPresident, timeJump, showGameOver, goHome, checkGameOver } from '../stores/gameStore.js'
import { handleEventChoice, checkChoiceRequire } from '../stores/eventEngine.js'
import { dailyState } from '../stores/tongliaoDaily.js'
import { useGameEngine } from '../composables/useGameEngine.js'
import { isShaking } from '../composables/useScreenShake.js'

// Layout Components
import CountryLayout from './CountryLayout.vue'
import HeroLayout from './HeroLayout.vue'

// Shared Modal Components
import FloatingTextLayer from '../components/FloatingTextLayer.vue'
import TimeJumpOverlay from '../components/TimeJumpOverlay.vue'
import PresidentExitOverlay from '../components/PresidentExitOverlay.vue'
import TongliaoDailyModal from '../components/TongliaoDailyModal.vue'
import BlackMarketModal from '../components/BlackMarketModal.vue'
import EscapeOptionModal from '../components/EscapeOptionModal.vue'
import CrisisRoulette from '../components/CrisisRoulette.vue'

// ========== Engine Instance ==========
const engine = useGameEngine()

// ========== Computed ==========
const isCountryMode = computed(() => engine.isCountryMode.value)
const isHeroMode = computed(() => engine.isHeroMode.value)

// ========== Modal States ==========
// Event Modal
const showEventModal = ref(false)
const currentEvent = ref(null)

// Coup Modal
const showCoupModal = ref(false)
const coupInfo = ref(null)
const showRedOverlay = ref(false)

// Time Jump
const showTimeJump = ref(false)
const timeJumpData = ref({
  startYear: 1971,
  targetYear: 1971,
  text: ''
})

// President Exit
const showPresidentExit = ref(false)
const presidentExitData = ref({
  exitType: 'resignation',
  oldPresidentName: '',
  nextPresidentName: '',
  nextPresidentId: null
})

// Daily News
const showDailyModal = ref(false)

// Black Market
const showBlackMarket = ref(false)

// Escape Option
const showEscapeOption = ref(false)
const escapeData = ref({
  canEscape: false,
  exitType: 'assassination',
  nextPresidentId: null
})

// Crisis Roulette
const rouletteConfig = ref(null)
const pendingCrisisChoice = ref(null)

// Skill Awaken
const showSkillAwaken = ref(false)
const awakenedSkill = ref(null)

// Phase 43: 事件链系统
const isInEventChain = ref(false)
const eventChainStack = ref([]) // 事件链堆栈
const eventChainProgress = ref(0) // 当前进度
const eventChainTotal = ref(0) // 总长度
const isTransitioning = ref(false) // 过渡动画中

// Paralysis Warning
const showParalysisWarning = ref(false)
const paralysisInfo = ref({
  reason: '',
  message: ''
})

// Take Office
const showTakeOfficeModal = ref(false)
const takeOfficeData = ref({
  presidentName: '',
  presidentTitle: '',
  presidentPortrait: '',
  themeColor: '',
  message: ''
})

// ========== Layout Event Handlers ==========

// Show Event Modal
function handleShowEvent(event) {
  currentEvent.value = event
  showEventModal.value = true
}

// Show Game Over
function handleShowGameover(reason) {
  showGameOver(reason)
}

// Show Time Jump
function handleShowTimejump(jumpData) {
  timeJumpData.value = {
    startYear: gameState.year,
    targetYear: jumpData.year,
    text: jumpData.text || '历史的车轮滚滚向前...'
  }
  showTimeJump.value = true
  timeJump(jumpData.year, jumpData.month || 1, jumpData.text)
}

// Show President Exit
function handleShowPresidentExit(exitData) {
  const oldPres = engine.currentPresident.value
  const nextPres = exitData.nextPresidentId
    ? gameState.scenario.presidents.find(p => p.id === exitData.nextPresidentId)
    : null

  presidentExitData.value = {
    exitType: exitData.exitType || 'resignation',
    oldPresidentName: oldPres?.name || '',
    nextPresidentName: nextPres?.name || '',
    nextPresidentId: exitData.nextPresidentId
  }
  showPresidentExit.value = true
}

// Show Paralysis Warning
function handleShowParalysis(data) {
  showParalysisWarning.value = true
  paralysisInfo.value = {
    reason: data.reason || '',
    message: data.message || '国家陷入混乱...'
  }
}

// Show Coup
function handleShowCoup(data) {
  if (!data.nextPresidentId) {
    // No successor, game over
    showGameOver(`${data.oldPresident?.name || '总统'} 被推翻，但没有继任者。国家陷入无政府状态！`)
    return
  }

  const newPres = gameState.scenario.presidents.find(p => p.id === data.nextPresidentId)
  if (newPres) {
    coupInfo.value = {
      oldPresident: data.oldPresident,
      newPresident: newPres,
      coupLeader: data.coupLeader,
      coupType: data.coupType
    }
    showRedOverlay.value = true
    showCoupModal.value = true
  }
}

// Show Black Market
function handleShowBlackMarket() {
  showBlackMarket.value = true
}

// Show Escape Option
function handleShowEscapeOption(data) {
  escapeData.value = {
    canEscape: data.canEscape || false,
    exitType: data.exitType || 'assassination',
    nextPresidentId: data.nextPresidentId
  }
  showEscapeOption.value = true
}

// Complete Legendary Ending
function handleCompleteLegendary(result) {
  if (result.success) {
    const isHeroMode = engine.isHeroMode.value

    if (isHeroMode) {
      // Phase 44: 英雄模式传奇结局
      gameState.gameOverInfo = {
        isWin: true,
        legendaryEnding: true,
        title: result.title,
        description: result.description,
        epilogue: result.epilogue,
        mode: 'hero',
        year: gameState.year,
        month: gameState.month,
        survivedMonths: (gameState.year - gameState.scenario.start_year) * 12 + (gameState.month - gameState.scenario.start_month),
        obsession: 100, // 传奇结局必然是100%执念
        reason: '完成了宿命，达成传奇结局'
      }
    } else {
      // 国家模式原有逻辑
      gameState.gameOverInfo = {
        isWin: true,
        legendaryEnding: true,
        title: result.title,
        description: result.description,
        epilogue: result.epilogue,
        mode: 'country'
      }
    }
    viewState.currentView = 'gameover'
  }
}

// ========== Event Modal Handlers ==========

function selectEventChoice(choice) {
  const { canChoose } = checkChoiceRequire(choice)
  if (!canChoose) return

  // Phase 34: Handle crisis with roulette
  if (currentEvent.value?.is_crisis && choice.effects?.trigger_roulette) {
    pendingCrisisChoice.value = choice
    rouletteConfig.value = choice.effects.trigger_roulette
    return
  }

  const result = handleEventChoice(currentEvent.value, choice)

  // Phase 43: 处理事件链 (next_event)
  if (result?.nextEvent) {
    const nextEventId = result.nextEvent
    const nextEvent = gameState.scenario.events?.find(e => e.id === nextEventId) || gameState.scenario.random_events?.find(e => e.id === nextEventId)

    if (nextEvent) {
      // 开始或继续事件链
      if (!isInEventChain.value) {
        isInEventChain.value = true
        eventChainStack.value = [currentEvent.value.id]
        eventChainProgress.value = 1
        // 估算总长度（简单估算，实际可能需要递归计算）
        eventChainTotal.value = 3 // 默认3-4个事件
      } else {
        eventChainStack.value.push(currentEvent.value.id)
        eventChainProgress.value++
      }

      // 触发过渡动画
      isTransitioning.value = true
      setTimeout(() => {
        isTransitioning.value = false
        currentEvent.value = nextEvent
      }, 300)

      return
    }
  }

  // Phase 43: 结束事件链
  if (isInEventChain.value) {
    isInEventChain.value = false
    eventChainStack.value = []
    eventChainProgress.value = 0
    eventChainTotal.value = 0
  }

  showEventModal.value = false
  currentEvent.value = null

  // Handle president exit
  if (result?.presidentExit) {
    const { exitType, nextPresidentId, canEscape } = result.presidentExit

    if (canEscape && exitType === 'assassination') {
      escapeData.value = { canEscape: true, exitType, nextPresidentId }
      showEscapeOption.value = true
      return
    }

    handleShowPresidentExit({ exitType, nextPresidentId })
    return
  }

  // Handle stage advance
  if (result?.stageAdvanced) return

  // Handle skill awaken
  if (result?.skillUnlocked) {
    awakenedSkill.value = result.skillUnlocked
    showSkillAwaken.value = true
  }

  // Handle time jump
  if (result?.timeJump) {
    handleShowTimejump(result.timeJump)
  }
}

// ========== Roulette Handlers ==========

function onRouletteComplete() {
  rouletteConfig.value = null

  if (pendingCrisisChoice.value) {
    const choice = pendingCrisisChoice.value
    if (choice.effects) {
      const statEffects = { ...choice.effects }
      delete statEffects.trigger_roulette
      delete statEffects.remove_item
      // Apply effects through store
      Object.entries(statEffects).forEach(([key, value]) => {
        if (gameState[key] !== undefined) {
          gameState[key] = Math.max(0, Math.min(100, gameState[key] + value))
        }
      })
    }
    if (choice.log) {
      // Add log through engine
      engine.addLog(choice.log)
    }
    pendingCrisisChoice.value = null
  }

  showEventModal.value = false
  currentEvent.value = null
}

function onRouletteDeath(result) {
  rouletteConfig.value = null
  pendingCrisisChoice.value = null
  showEventModal.value = false
  currentEvent.value = null
  showGameOver(result.log || '壮志未酬身先死')
}

// ========== President Exit Handlers ==========

function onPresidentExitComplete() {
  showPresidentExit.value = false
  const { exitType, nextPresidentId } = presidentExitData.value

  if (nextPresidentId) {
    const newPres = switchPresident(nextPresidentId, { exitType })
    if (newPres?.on_take_office?.message) {
      takeOfficeData.value = {
        presidentName: newPres.name,
        presidentTitle: newPres.title,
        presidentPortrait: newPres.portrait,
        themeColor: newPres.theme_color || '#FFD700',
        message: newPres.on_take_office.message
      }
      showTakeOfficeModal.value = true
    }
  } else {
    showGameOver(`总统${exitType === 'resignation' ? '辞职' : '被杀'}，国家陷入混乱！`)
  }
}

function onPresidentExitGameOver() {
  showPresidentExit.value = false
  const { exitType } = presidentExitData.value
  showGameOver(`总统${exitType === 'resignation' ? '辞职' : '被杀'}，国家陷入混乱！`)
}

// ========== Time Jump Handler ==========

function onTimeJumpComplete() {
  showTimeJump.value = false
}

// ========== Coup Handler ==========

function handleTakeOver() {
  if (coupInfo.value) {
    const coupData = {
      coupLeader: coupInfo.value.coupLeader,
      coupType: coupInfo.value.coupType
    }
    const newPres = switchPresident(coupInfo.value.newPresident.id, coupData)
    if (newPres) {
      engine.addLog(`🔥 ${coupInfo.value.oldPresident.name} 被推翻，${newPres.name} 接管政权！`)
    }
  }
  showCoupModal.value = false
  showRedOverlay.value = false
  coupInfo.value = null
}

// ========== Escape Handlers ==========

function onChooseEscape() {
  showEscapeOption.value = false
  const result = engine.executeEscape()
  if (result.success) {
    showGameOver('你带着黑金成功逃亡海外，安享晚年！')
  }
}

function onChooseDeath() {
  showEscapeOption.value = false
  const { nextPresidentId } = escapeData.value
  handleShowPresidentExit({ exitType: 'assassination', nextPresidentId })
}

// ========== Black Market Handler ==========

function handleBlackMarketPurchase(itemId) {
  const result = engine.purchaseBlackMarketItem(itemId)
  if (result.success) {
    // Effects are applied in store, just check end conditions
    checkEndConditions()
  }
}

// ========== Utility ==========

function checkEndConditions() {
  const gameOver = checkGameOver()
  if (gameOver.isOver) {
    showGameOver(gameOver.reason)
  }
}

function handleQuit() {
  if (confirm('确定要退出到主菜单吗？当前进度将丢失。')) {
    goHome()
  }
}

// ========== Watch Daily News ==========
watch(() => dailyState.hasUnreadNews, (hasNews) => {
  if (hasNews && dailyState.currentNews) {
    showDailyModal.value = true
  }
})
</script>

<template>
  <div class="regime-page-bg min-h-screen text-[#f1e5cf] p-4 flex flex-col" :class="{ 'screen-shake': isShaking }">
    <!-- Floating Text Layer -->
    <FloatingTextLayer />

    <!-- Red Overlay for Coup -->
    <Transition name="fade">
      <div v-if="showRedOverlay && !showCoupModal && !showTimeJump"
        class="fixed inset-0 z-40 bg-red-900/60 pointer-events-none"></div>
    </Transition>

    <!-- Blocking Overlay for Daily News -->
    <Transition name="fade">
      <div v-if="dailyState.hasUnreadNews && !showDailyModal"
        class="fixed inset-0 z-35 bg-black/70 backdrop-blur-sm flex items-center justify-center">
        <div class="text-center">
          <div class="text-6xl mb-4 animate-bounce">📰</div>
          <h2 class="text-2xl font-bold text-[#f5f0e6] mb-2">《通辽日报》新刊已到！</h2>
          <p class="text-gray-400 mb-6">请先阅读报纸才能继续操作</p>
          <button @click="showDailyModal = true"
            class="px-8 py-3 bg-[#8b4513] hover:bg-[#6b3410] text-[#f5f0e6] rounded-lg font-bold transition-colors shadow-lg animate-pulse">
            立即阅读
          </button>
        </div>
      </div>
    </Transition>

    <!-- Time Jump Overlay -->
    <TimeJumpOverlay
      :show="showTimeJump"
      :start-year="timeJumpData.startYear"
      :target-year="timeJumpData.targetYear"
      :text="timeJumpData.text"
      @complete="onTimeJumpComplete"
    />

    <!-- President Exit Overlay -->
    <PresidentExitOverlay
      :show="showPresidentExit"
      :exit-type="presidentExitData.exitType"
      :old-president-name="presidentExitData.oldPresidentName"
      :next-president-name="presidentExitData.nextPresidentName"
      :next-president-id="presidentExitData.nextPresidentId"
      @continue="onPresidentExitComplete"
      @gameOver="onPresidentExitGameOver"
    />

    <!-- Crisis Roulette -->
    <CrisisRoulette
      :roulette-config="rouletteConfig"
      @complete="onRouletteComplete"
      @death="onRouletteDeath"
    />

    <!-- Skill Awaken Modal -->
    <Transition name="modal">
      <div v-if="showSkillAwaken && awakenedSkill"
        class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <div class="bg-gradient-to-br from-yellow-900 via-amber-800 to-orange-900 rounded-2xl border-4 border-yellow-400 shadow-2xl shadow-yellow-500/50 max-w-md w-full p-8 text-center relative overflow-hidden">
          <div class="absolute inset-0 bg-gradient-to-r from-yellow-400/0 via-yellow-400/30 to-yellow-400/0 animate-pulse"></div>
          <div class="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,215,0,0.3)_0%,transparent_70%)] animate-ping" style="animation-duration: 2s;"></div>
          <div class="relative z-10">
            <div class="text-6xl mb-4 animate-bounce">✨</div>
            <h2 class="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 mb-2">【技能觉醒！】</h2>
            <p class="text-amber-100/80 text-sm mb-6">经过岁月的洗礼，你领悟了全新的专属技能</p>
            <div class="bg-black/30 rounded-xl p-6 border-2 border-yellow-500/50 mb-6">
              <div class="text-5xl mb-3">{{ awakenedSkill.icon || '👑' }}</div>
              <h3 class="text-2xl font-bold text-yellow-300 mb-2">{{ awakenedSkill.name }}</h3>
              <p class="text-amber-100/90 text-sm leading-relaxed">{{ awakenedSkill.description }}</p>
              <div class="mt-4 flex justify-center gap-4 text-xs text-amber-200/70">
                <span>⚡ 消耗: {{ awakenedSkill.cost_ap }} AP</span>
                <span v-if="awakenedSkill.cooldown">⏱️ 冷却: {{ awakenedSkill.cooldown }} 回合</span>
              </div>
            </div>
            <button @click="showSkillAwaken = false; awakenedSkill = null"
              class="px-8 py-3 bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 text-white rounded-xl font-bold transition transform hover:scale-105 shadow-lg shadow-yellow-900/50">
              接受这股力量
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Tongliao Daily Modal -->
    <TongliaoDailyModal
      :show="showDailyModal"
      @close="showDailyModal = false"
    />

    <!-- Black Market Modal -->
    <BlackMarketModal
      :show="showBlackMarket"
      :swiss-bank="gameState.swissBank"
      @close="showBlackMarket = false"
      @purchase="handleBlackMarketPurchase"
    />

    <!-- Escape Option Modal -->
    <EscapeOptionModal
      :show="showEscapeOption"
      :swiss-bank="gameState.swissBank"
      @escape="onChooseEscape"
      @die="onChooseDeath"
    />

    <!-- Paralysis Warning Modal -->
    <Transition name="modal">
      <div v-if="showParalysisWarning"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-red-900/80 backdrop-blur-sm">
        <div class="bg-gray-900 rounded-2xl border-4 border-red-600 max-w-md w-full shadow-2xl overflow-hidden">
          <div class="bg-gradient-to-r from-red-900/50 via-gray-900 to-red-900/50 p-6 border-b border-red-600/30 text-center">
            <div class="text-6xl mb-3 animate-pulse">⚠️</div>
            <h2 class="text-3xl font-black text-red-500 mb-2">国家瘫痪！</h2>
            <p class="text-red-300">总统躲在地堡里瑟瑟发抖...</p>
          </div>
          <div class="p-6 space-y-4">
            <div class="bg-red-900/20 border border-red-600/30 rounded-xl p-4">
              <p class="text-lg text-red-300 text-center font-bold">{{ paralysisInfo.message }}</p>
            </div>
            <div class="space-y-3">
              <div class="flex items-center gap-3 text-gray-300">
                <span class="text-2xl">💰</span>
                <span>国库每月额外流失 <span class="text-red-400 font-bold">-100</span></span>
              </div>
              <div class="flex items-center gap-3 text-gray-300">
                <span class="text-2xl">⚡</span>
                <span>本月行动点数 <span class="text-red-400 font-bold">AP = 0</span></span>
              </div>
              <div class="flex items-center gap-3 text-gray-300">
                <span class="text-2xl">🏛️</span>
                <span>无法颁布任何政策</span>
              </div>
            </div>
          </div>
          <div class="p-4 border-t border-gray-700 bg-gray-900/50">
            <button @click="showParalysisWarning = false"
              class="w-full py-3 bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white rounded-xl font-bold transition">
              确认（继续苟活...）
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Take Office Modal -->
    <Transition name="modal">
      <div v-if="showTakeOfficeModal"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
        :style="{ backgroundColor: takeOfficeData.themeColor + '33' }">
        <div class="bg-gray-900 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border-4"
          :style="{ borderColor: takeOfficeData.themeColor }">
          <div class="p-8 text-center relative overflow-hidden"
            :style="{ background: 'linear-gradient(135deg, ' + takeOfficeData.themeColor + '44, ' + takeOfficeData.themeColor + '22)' }">
            <div class="absolute inset-0 opacity-20" style="background-image: repeating-linear-gradient(45deg, transparent, transparent 35px, rgba(255,255,255,.1) 35px, rgba(255,255,255,.1) 70px);"></div>
            <div class="relative z-10">
              <div class="text-6xl mb-4">👑</div>
              <h2 class="text-4xl font-black mb-2" :style="{ color: takeOfficeData.themeColor }">新总统上任</h2>
              <p class="text-gray-300 text-lg">权力交接完成</p>
            </div>
          </div>
          <div class="p-8">
            <div class="flex items-center gap-6 mb-6">
              <img v-if="takeOfficeData.presidentPortrait"
                :src="takeOfficeData.presidentPortrait"
                :alt="takeOfficeData.presidentName"
                class="w-24 h-24 rounded-full object-cover border-4 shadow-lg"
                :style="{ borderColor: takeOfficeData.themeColor }">
              <div class="flex-1">
                <h3 class="text-3xl font-bold text-white mb-1">{{ takeOfficeData.presidentName }}</h3>
                <p class="text-lg" :style="{ color: takeOfficeData.themeColor }">{{ takeOfficeData.presidentTitle }}</p>
              </div>
            </div>
            <div class="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
              <p class="text-xl text-gray-200 leading-relaxed text-center">{{ takeOfficeData.message }}</p>
            </div>
            <div class="mt-6 flex items-center justify-center gap-2 text-yellow-400">
              <span class="text-2xl">⚡</span>
              <span class="text-lg font-bold">新官上任三把火！</span>
              <span class="text-2xl">⚡</span>
            </div>
          </div>
          <div class="p-6 border-t border-gray-700 bg-gray-900/50">
            <button @click="showTakeOfficeModal = false"
              class="w-full py-4 rounded-xl font-bold text-xl transition transform hover:scale-105 active:scale-95"
              :style="{ background: 'linear-gradient(135deg, ' + takeOfficeData.themeColor + ', ' + takeOfficeData.themeColor + '88)', color: '#000' }">
              开始统治 →
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Coup Modal -->
    <Transition name="coup-scale">
      <div v-if="showCoupModal && coupInfo"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
        <div class="bg-gray-900 rounded-2xl border-4 border-red-600 max-w-lg w-full shadow-2xl overflow-hidden">
          <div class="bg-gradient-to-r from-red-900 via-red-800 to-red-900 p-8 text-center relative overflow-hidden">
            <div class="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,0,0,0.3),transparent_70%)] animate-pulse"></div>
            <div class="text-7xl mb-4 animate-bounce relative z-10">💥</div>
            <h2 class="text-4xl font-black text-red-400 relative z-10">政变爆发！</h2>
            <p class="text-red-300 mt-2 relative z-10">政权更迭时刻</p>
          </div>
          <div class="p-8 text-center">
            <p class="text-2xl text-gray-300 mb-6">
              <span class="text-red-400 font-bold line-through">{{ coupInfo.oldPresident.name }}</span>
            </p>
            <div class="flex justify-center items-center gap-6 mb-6">
              <div class="text-center opacity-50">
                <div class="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center border-4 border-red-600 mb-2 grayscale">
                  <span class="text-4xl">💀</span>
                </div>
                <p class="text-sm text-gray-500">{{ coupInfo.oldPresident.name }}</p>
              </div>
              <div class="text-5xl text-red-500 animate-pulse">→</div>
              <div class="text-center">
                <div class="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center border-4 border-yellow-500 mb-2 animate-bounce shadow-lg shadow-yellow-500/30">
                  <span class="text-4xl">👑</span>
                </div>
                <p class="text-lg text-yellow-400 font-bold">{{ coupInfo.newPresident.name }}</p>
              </div>
            </div>
            <div class="bg-red-900/30 border-2 border-red-600/50 rounded-xl p-5 mt-6">
              <p class="text-red-400 font-bold mb-3 text-lg">⚠️ 过渡惩罚</p>
              <div class="text-sm text-gray-400 space-y-2">
                <p class="flex items-center justify-center gap-2"><span>💰</span><span>国库减半</span></p>
                <p class="flex items-center justify-center gap-2"><span>🔥</span><span>怨气调整</span></p>
              </div>
            </div>
            <div v-if="coupInfo.coupLeader" class="bg-yellow-900/30 border-2 border-yellow-600/50 rounded-xl p-5 mt-4">
              <p class="text-yellow-400 font-bold mb-3 text-lg">🔪 政变发动者</p>
              <p class="text-sm text-gray-300">{{ coupInfo.coupLeader.name }} 发动政变推翻了前任</p>
            </div>
          </div>
          <div class="p-6 pt-0">
            <button @click="handleTakeOver"
              class="w-full py-5 bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white rounded-xl font-bold text-xl transition shadow-xl shadow-red-900/50 transform hover:scale-105 active:scale-95">
              🏛️ 接管政权
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Event Modal -->
    <!-- Phase 43: 宿命连环决战 - 事件链系统 -->
    <Transition name="modal" :duration="{ enter: 300, leave: 200 }">
      <div v-if="showEventModal && currentEvent"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        :class="{
          'sepia-overlay': currentEvent.is_historical,
          'chain-battle-overlay': currentEvent.is_chain_battle || isInEventChain
        }">
        <!-- Phase 43: 决战背景特效 -->
        <div v-if="currentEvent.is_chain_battle || isInEventChain"
          class="absolute inset-0 pointer-events-none z-0 battle-effects">
          <!-- 动态战火/闪电背景 -->
          <div class="absolute inset-0 battle-bg-fire"></div>
          <div class="absolute inset-0 battle-bg-lightning"></div>
          <!-- 粒子效果 -->
          <div class="battle-particles"></div>
        </div>

        <div class="rounded-2xl max-w-2xl w-full shadow-2xl relative overflow-hidden transition-all duration-300"
          :class="[
            currentEvent.is_chain_battle || isInEventChain ? 'chain-battle-modal border-red-600 animate-border-shake' : '',
            currentEvent.is_crisis ? 'bg-gray-800 border-4 border-red-600' : currentEvent.is_prologue ? 'bg-gray-800 border-4 border-amber-500' : currentEvent.is_ultimatum ? 'bg-gray-800 border-4 border-red-600' : currentEvent.is_historical ? 'bg-gray-900 border-4 border-amber-600 historical-photo' : 'bg-gray-800 border-2 border-yellow-600/50'
          ]">

          <!-- Phase 43: 决战模式遮罩 -->
          <div v-if="currentEvent.is_chain_battle || isInEventChain"
            class="absolute inset-0 bg-gradient-to-b from-red-900/30 via-transparent to-black/50 pointer-events-none z-10"></div>

          <div v-if="currentEvent.is_historical" class="absolute inset-0 pointer-events-none z-0" style="background: linear-gradient(to bottom, rgba(139, 119, 101, 0.15) 0%, rgba(160, 140, 120, 0.1) 50%, rgba(139, 119, 101, 0.15) 100%);"></div>

          <!-- Phase 43: 事件链进度指示器 -->
          <div v-if="isInEventChain"
            class="absolute top-0 left-0 right-0 h-1 bg-gray-800 z-20">
            <div class="h-full bg-gradient-to-r from-red-600 to-yellow-500 transition-all duration-500"
              :style="{ width: `${(eventChainProgress / eventChainTotal) * 100}%` }"></div>
          </div>

          <!-- Phase 43: 决战模式标题栏 -->
          <div class="p-6 rounded-t-2xl border-b relative z-10"
            :class="[
              currentEvent.is_chain_battle || isInEventChain ? 'bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 border-red-600 animate-pulse-header' : '',
              currentEvent.is_crisis ? 'bg-gradient-to-r from-red-950 to-red-900/80 border-red-500' : currentEvent.is_prologue ? 'bg-gradient-to-r from-amber-900/60 to-purple-900/60 border-amber-500' : currentEvent.is_ultimatum ? 'bg-gradient-to-r from-red-900/50 to-red-800/50 border-red-600' : currentEvent.is_historical ? 'bg-gradient-to-r from-amber-900/40 to-yellow-900/40 border-amber-600' : 'bg-gradient-to-r from-yellow-600/20 to-orange-600/20 border-yellow-600/30'
            ]">
            <div class="flex items-center gap-3">
              <!-- Phase 43: 决战图标 -->
              <span v-if="currentEvent.is_chain_battle || isInEventChain"
                class="text-3xl animate-battle-icon">⚔️</span>
              <span v-else class="text-3xl animate-pulse">{{ currentEvent.is_crisis ? '💀' : currentEvent.is_prologue ? '📜' : currentEvent.is_ultimatum ? '🚨' : currentEvent.is_historical ? '🏛️' : '📰' }}</span>

              <h2 class="text-2xl font-bold"
                :class="currentEvent.is_chain_battle || isInEventChain ? 'text-red-400 animate-text-shake' : currentEvent.is_crisis ? 'text-red-400' : currentEvent.is_prologue ? 'text-amber-300' : currentEvent.is_ultimatum ? 'text-red-400' : currentEvent.is_historical ? 'text-amber-200' : 'text-yellow-400'">
                {{ currentEvent.title }}
              </h2>

              <!-- Phase 43: 事件链标记 -->
              <span v-if="isInEventChain"
                class="px-2 py-1 bg-red-700/50 border border-red-500/50 rounded text-xs text-red-200 font-bold animate-pulse">
                {{ eventChainProgress }}/{{ eventChainTotal }}
              </span>
            </div>

            <!-- Phase 43: 决战副标题 -->
            <p v-if="currentEvent.is_chain_battle || isInEventChain"
              class="text-red-300 mt-2 text-sm font-bold animate-pulse">
              ⚔️ 宿命连环战 - 生死抉择时刻 ⚔️
            </p>
          </div>

          <div class="p-6 relative z-10">
            <!-- Phase 43: 事件描述动画 -->
            <Transition name="event-text" mode="out-in">
              <p class="text-lg leading-relaxed mb-6 text-gray-200 transition-all duration-300"
                :class="currentEvent.is_chain_battle || isInEventChain ? 'text-red-100 scale-text-animation' : ''">
                {{ currentEvent.description }}
              </p>
            </Transition>

            <!-- Phase 43: 选择按钮区域 -->
            <div class="space-y-3">
              <TransitionGroup name="choice-list">
                <button v-for="(choice, index) in currentEvent.choices" :key="`${currentEvent.id}-${index}`"
                  @click="selectEventChoice(choice)"
                  :disabled="!checkChoiceRequire(choice).canChoose || isTransitioning"
                  class="w-full p-4 bg-gray-700 border-2 rounded-xl text-left transition-all group relative overflow-hidden"
                  :class="[
                    checkChoiceRequire(choice).canChoose && !isTransitioning ? 'hover:bg-gray-600 border-gray-600 hover:border-yellow-500/50' : 'opacity-60 cursor-not-allowed border-gray-700 bg-gray-800/50',
                    currentEvent.is_chain_battle || isInEventChain ? 'hover:border-red-500/70 hover:bg-red-900/20' : ''
                  ]">
                  <div v-if="!checkChoiceRequire(choice).canChoose" class="absolute inset-0 bg-gray-900/30 flex items-center justify-center">
                    <span class="text-red-400 font-bold text-sm">🔒 {{ checkChoiceRequire(choice).reason }}</span>
                  </div>
                  <div v-if="isTransitioning" class="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
                    <span class="text-yellow-400 font-bold animate-pulse">⟳</span>
                  </div>
                  <div class="flex items-start gap-3" :class="{ 'blur-sm': !checkChoiceRequire(choice).canChoose }">
                    <span class="text-xl font-bold transition-colors"
                      :class="checkChoiceRequire(choice).canChoose ? 'text-gray-500 group-hover:text-yellow-400' : 'text-gray-600'">
                      {{ ['A', 'B', 'C'][index] }}
                    </span>
                    <div class="flex-1">
                      <p class="font-semibold text-lg transition-colors"
                        :class="checkChoiceRequire(choice).canChoose ? 'text-gray-200 group-hover:text-yellow-300' : 'text-gray-500'">
                        {{ choice.text }}
                      </p>
                      <!-- Phase 43: 显示 next_event 提示 -->
                      <p v-if="choice.effects?.next_event || choice.next_event"
                        class="text-xs text-red-400 mt-1 flex items-center gap-1">
                        <span>⚡</span>
                        <span>这将引发连锁反应...</span>
                      </p>
                    </div>
                  </div>
                </button>
              </TransitionGroup>
            </div>

            <!-- Phase 43: 事件链提示 -->
            <div v-if="isInEventChain" class="mt-4 p-3 bg-red-900/30 rounded-lg border border-red-600/30 text-center">
              <p class="text-xs text-red-300">
                💀 你正处于宿命连环战中，必须连续做出抉择才能存活
              </p>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Header with Quit Button -->
    <header class="flex-shrink-0 flex justify-between items-center mb-4">
      <div class="flex items-center gap-4">
        <button @click="handleQuit" class="text-[#a89477] hover:text-[#f3e1be] transition-colors text-sm hover:underline">
          ← 退出游戏
        </button>
        <h1 class="text-2xl font-bold text-[#ddb66f]">🏛️ 通辽模拟器</h1>
      </div>

      <!-- Daily News Button -->
      <button v-if="dailyState.hasUnreadNews" @click="showDailyModal = true"
        class="mx-4 px-4 py-2 bg-[#8b4513] hover:bg-[#6b3410] text-[#f5f0e6] rounded-lg font-bold transition-all animate-pulse shadow-lg flex items-center gap-2 border-2 border-[#d4a574]">
        <span class="text-xl">📰</span>
        <span>《通辽日报》新刊已到！</span>
        <span class="bg-red-600 text-white text-xs px-2 py-0.5 rounded-full">NEW</span>
      </button>

      <div class="flex items-center gap-4">
        <span class="text-[#b4a184]">{{ gameState.scenario?.country_name }}</span>
        <span class="text-[#6e5d49]">|</span>
        <span :class="isCountryMode ? 'text-[#d2bf87]' : 'text-[#d29b88]'">
          {{ isCountryMode ? '🏛️ 国家模式' : '🦸 英雄模式' }}
        </span>
      </div>
    </header>

    <!-- Layout Router -->
    <div class="flex-1 min-h-0">
      <CountryLayout
        v-if="isCountryMode"
        :engine="engine"
        @show-event="handleShowEvent"
        @show-gameover="handleShowGameover"
        @show-timejump="handleShowTimejump"
        @show-president-exit="handleShowPresidentExit"
        @show-paralysis="handleShowParalysis"
        @show-black-market="handleShowBlackMarket"
        @show-escape-option="handleShowEscapeOption"
        @show-coup="handleShowCoup"
      />
      <HeroLayout
        v-else
        :engine="engine"
        @show-event="handleShowEvent"
        @show-gameover="handleShowGameover"
        @show-timejump="handleShowTimejump"
        @show-president-exit="handleShowPresidentExit"
        @show-paralysis="handleShowParalysis"
        @show-black-market="handleShowBlackMarket"
        @show-escape-option="handleShowEscapeOption"
        @show-coup="handleShowCoup"
        @show-skill-awaken="(s) => { awakenedSkill = s; showSkillAwaken = true }"
        @complete-legendary="handleCompleteLegendary"
      />
    </div>
  </div>
</template>

<style scoped>
/* Screen Shake Animation */
.screen-shake {
  animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both infinite;
}

@keyframes shake {
  10%, 90% { transform: translate3d(-2px, 0, 0); }
  20%, 80% { transform: translate3d(4px, 0, 0); }
  30%, 50%, 70% { transform: translate3d(-8px, 0, 0); }
  40%, 60% { transform: translate3d(8px, 0, 0); }
}

/* Modal Animations */
.modal-enter-active, .modal-leave-active {
  transition: all 0.3s ease;
}
.modal-enter-from, .modal-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

/* Coup Scale Animation */
.coup-scale-enter-active {
  transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.coup-scale-leave-active {
  transition: all 0.3s ease;
}
.coup-scale-enter-from {
  opacity: 0;
  transform: scale(0.5);
}
.coup-scale-leave-to {
  opacity: 0;
  transform: scale(1.1);
}

/* Fade */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

/* Scrollbar */
::-webkit-scrollbar { width: 8px; }
::-webkit-scrollbar-track { background: #231d18; border-radius: 4px; }
::-webkit-scrollbar-thumb { background: #6f5a40; border-radius: 4px; }
::-webkit-scrollbar-thumb:hover { background: #90724b; }

/* ==================== Phase 43: 宿命连环决战 动画效果 ==================== */

/* 决战模式遮罩 */
.chain-battle-overlay {
  background: radial-gradient(ellipse at center, rgba(139, 0, 0, 0.4) 0%, rgba(0, 0, 0, 0.9) 70%) !important;
}

/* 边框抖动动画 */
@keyframes border-shake {
  0%, 100% { border-color: rgba(220, 38, 38, 0.8); }
  25% { border-color: rgba(220, 38, 38, 0.4); transform: translateX(-1px); }
  50% { border-color: rgba(220, 38, 38, 1); }
  75% { border-color: rgba(220, 38, 38, 0.6); transform: translateX(1px); }
}

.animate-border-shake {
  animation: border-shake 0.5s ease-in-out infinite;
}

/* 标题栏脉冲 */
@keyframes pulse-header {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.85; }
}

.animate-pulse-header {
  animation: pulse-header 1s ease-in-out infinite;
}

/* 文字抖动 */
@keyframes text-shake {
  0%, 100% { transform: translateX(0); }
  10% { transform: translateX(-1px) translateY(-1px); }
  20% { transform: translateX(1px) translateY(1px); }
  30% { transform: translateX(-1px); }
  40% { transform: translateX(1px); }
  50% { transform: translateX(0); }
}

.animate-text-shake {
  animation: text-shake 0.3s ease-in-out infinite;
}

/* 决战图标动画 */
@keyframes battle-icon {
  0%, 100% { transform: scale(1) rotate(0deg); }
  25% { transform: scale(1.1) rotate(-5deg); }
  50% { transform: scale(1) rotate(0deg); }
  75% { transform: scale(1.1) rotate(5deg); }
}

.animate-battle-icon {
  animation: battle-icon 0.8s ease-in-out infinite;
}

/* 文本缩放动画 */
@keyframes scale-text {
  0% { transform: scale(0.98); opacity: 0.9; }
  50% { transform: scale(1); opacity: 1; }
  100% { transform: scale(0.98); opacity: 0.9; }
}

.scale-text-animation {
  animation: scale-text 2s ease-in-out infinite;
}

/* 事件文字过渡 */
.event-text-enter-active,
.event-text-leave-active {
  transition: all 0.3s ease;
}

.event-text-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.event-text-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* 选择列表动画 */
.choice-list-enter-active,
.choice-list-leave-active {
  transition: all 0.3s ease;
}

.choice-list-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}

.choice-list-leave-to {
  opacity: 0;
  transform: translateX(20px);
}

/* 战火背景 */
.battle-bg-fire {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 20% 80%, rgba(255, 69, 0, 0.3) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 20%, rgba(255, 140, 0, 0.2) 0%, transparent 50%);
  animation: fire-flicker 3s ease-in-out infinite;
}

@keyframes fire-flicker {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 0.8; }
}

/* 闪电效果 */
.battle-bg-lightning {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 0%, rgba(255, 255, 255, 0.05) 50%, transparent 100%);
  animation: lightning 4s ease-in-out infinite;
}

@keyframes lightning {
  0%, 90%, 100% { opacity: 0; }
  92% { opacity: 0.3; }
  93% { opacity: 0; }
  94% { opacity: 0.2; }
  95% { opacity: 0; }
}

/* 粒子效果 */
.battle-particles {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.battle-particles::before,
.battle-particles::after {
  content: '';
  position: absolute;
  width: 4px;
  height: 4px;
  background: rgba(255, 200, 100, 0.6);
  border-radius: 50%;
  animation: particle-float 10s linear infinite;
}

.battle-particles::before {
  left: 20%;
  animation-delay: 0s;
}

.battle-particles::after {
  left: 80%;
  animation-delay: 5s;
}

@keyframes particle-float {
  0% {
    transform: translateY(100vh) translateX(0);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  90% {
    opacity: 1;
  }
  100% {
    transform: translateY(-100px) translateX(50px);
    opacity: 0;
  }
}

/* 决战模式卡片 */
.chain-battle-modal {
  box-shadow:
    0 0 60px rgba(220, 38, 38, 0.4),
    0 0 120px rgba(220, 38, 38, 0.2),
    inset 0 0 60px rgba(0, 0, 0, 0.5) !important;
}
</style>
