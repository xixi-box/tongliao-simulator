<template>
  <!-- 危险等级警告遮罩 -->
  <div
    v-if="showWarning"
    class="fixed inset-0 pointer-events-none z-50"
    :class="{ 'animate-pulse-red': isHighDanger }"
  >
    <div class="absolute inset-0 bg-red-500/10"></div>
  </div>

  <!-- 轮盘判定弹窗 -->
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="isSpinning"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      >
        <div class="text-center">
          <!-- 心跳动画 -->
          <div class="relative mb-8">
            <div
              class="w-32 h-32 mx-auto rounded-full border-4 border-red-500 flex items-center justify-center"
              :class="{ 'animate-heartbeat': isSpinning }"
              :style="heartbeatStyle"
            >
              <span class="text-5xl">💀</span>
            </div>
            <!-- 旋转的轮盘 -->
            <div
              v-if="showRoulette"
              class="absolute inset-0 w-48 h-48 -m-8 mx-auto rounded-full border-8 border-dashed border-red-600/50 animate-spin"
            ></div>
          </div>

          <!-- 文字提示 -->
          <h2 class="text-3xl font-black text-red-400 mb-4 animate-pulse">
            {{ spinText }}
          </h2>
          <p class="text-slate-400 text-sm">
            {{ subText }}
          </p>

          <!-- 结果展示 -->
          <div v-if="result" class="mt-8">
            <div
              class="text-6xl mb-4"
              :class="result.survived ? 'text-green-400' : 'text-red-500'"
            >
              {{ result.survived ? '✓' : '✗' }}
            </div>
            <p class="text-xl" :class="result.survived ? 'text-green-300' : 'text-red-300'">
              {{ result.survived ? '你活下来了！' : '死亡' }}
            </p>
            <p class="text-slate-400 mt-2">{{ result.log }}</p>

            <button
              v-if="result.survived"
              @click="closeRoulette"
              class="mt-6 px-8 py-3 bg-green-600 hover:bg-green-500 text-white rounded-lg font-bold transition-colors"
            >
              继续
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { gameState, executeRoulette, isDangerWarning } from '../stores/gameStore.js'

const props = defineProps({
  rouletteConfig: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['complete', 'death'])

// 状态
const isSpinning = ref(false)
const showRoulette = ref(false)
const result = ref(null)
const spinText = ref('')
const subText = ref('')
const heartbeatSpeed = ref(1)

// 计算属性
const showWarning = computed(() => isDangerWarning())
const isHighDanger = computed(() => (gameState.dangerLevel || 0) >= 80)

const heartbeatStyle = computed(() => ({
  animationDuration: `${heartbeatSpeed.value}s`
}))

// 监听轮盘配置变化
watch(() => props.rouletteConfig, (config) => {
  if (config) {
    startRoulette(config)
  }
}, { immediate: true })

// 开始轮盘
async function startRoulette(config) {
  isSpinning.value = true
  result.value = null
  showRoulette.value = true
  heartbeatSpeed.value = 0.5 // 快速心跳

  // 阶段 1: 紧张 buildup
  spinText.value = '死神正在注视你...'
  subText.value = `死亡几率: ${(config.death_chance * 100).toFixed(0)}%`
  await sleep(1500)

  // 阶段 2: 轮盘旋转
  spinText.value = '命运之轮转动中...'
  subText.value = ''
  await sleep(2000)

  // 阶段 3: 执行判定
  showRoulette.value = false
  heartbeatSpeed.value = 2 // 慢速心跳
  spinText.value = '结果揭晓...'

  result.value = executeRoulette(config)

  await sleep(1000)

  if (!result.value.survived) {
    // 死亡 - 触发游戏结束
    await sleep(1500)
    emit('death', result.value)
  }
}

function closeRoulette() {
  isSpinning.value = false
  emit('complete', result.value)
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
</script>

<style scoped>
/* 心跳动画 */
@keyframes heartbeat {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
  }
  50% {
    transform: scale(1.1);
    box-shadow: 0 0 20px 10px rgba(239, 68, 68, 0);
  }
}

.animate-heartbeat {
  animation: heartbeat v-bind('heartbeatSpeed + "s"') ease-in-out infinite;
}

/* 红色脉冲警告 */
@keyframes pulse-red {
  0%, 100% {
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
}

.animate-pulse-red {
  animation: pulse-red 1s ease-in-out infinite;
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
