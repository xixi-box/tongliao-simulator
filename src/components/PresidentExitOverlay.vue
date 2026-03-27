<template>
  <Transition name="fade">
    <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center"
      :class="exitBgClass">
      <!-- 震动效果层 -->
      <div v-if="exitType === 'assassination' || exitType === 'coup'"
        class="absolute inset-0 animate-shake"></div>

      <!-- 主内容 -->
      <div class="max-w-2xl w-full px-8 text-center relative z-10">
        <!-- 图标 -->
        <div class="text-8xl mb-6 animate-bounce">
          {{ exitIcon }}
        </div>

        <!-- 标题 -->
        <h2 class="text-4xl font-black mb-6" :class="titleClass">
          {{ exitTitle }}
        </h2>

        <!-- 打字机描述 -->
        <div class="bg-black/30 rounded-xl p-6 border-2" :class="borderClass">
          <p class="text-xl leading-relaxed font-mono" :class="textClass">
            <span v-for="(char, index) in displayedText" :key="index">
              {{ char }}
            </span>
            <span class="animate-pulse">_</span>
          </p>
        </div>

        <!-- 按钮 -->
        <div class="mt-8 space-y-4">
          <button v-if="isTypingComplete && nextPresidentName" @click="handleContinue"
            class="px-10 py-4 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white rounded-xl font-bold text-xl transition transform hover:scale-105 shadow-xl">
            👑 接管政权：{{ nextPresidentName }}
          </button>
          <button v-else-if="isTypingComplete && !nextPresidentId" @click="handleGameOver"
            class="px-10 py-4 bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white rounded-xl font-bold text-xl transition transform hover:scale-105 shadow-xl">
            💀 游戏结束
          </button>
          <button v-if="!isTypingComplete" @click="skipTyping"
            class="px-6 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-gray-400 rounded-lg text-sm transition">
            跳过
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch, computed } from 'vue'

const props = defineProps({
  show: Boolean,
  exitType: String, // 'assassination', 'coup', 'election', 'resignation'
  oldPresidentName: String,
  nextPresidentName: String,
  nextPresidentId: String
})

const emit = defineEmits(['continue', 'gameOver'])

const displayedText = ref('')
const isTypingComplete = ref(false)
let typingInterval = null

// 根据退场类型返回不同的样式和文案
const exitConfig = {
  assassination: {
    bgClass: 'bg-gradient-to-br from-red-900 via-red-950 to-black',
    title: '遇刺身亡',
    icon: '💥',
    titleClass: 'text-red-400',
    textClass: 'text-red-200',
    borderClass: 'border-red-600/50',
    defaultText: '砰！你被乱枪打死在总统府的地堡里...鲜血染红了地毯...你的时代戛然而止...'
  },
  coup: {
    bgClass: 'bg-gradient-to-br from-red-800 via-orange-900 to-black',
    title: '政变推翻',
    icon: '🔥',
    titleClass: 'text-orange-400',
    textClass: 'text-orange-200',
    borderClass: 'border-orange-600/50',
    defaultText: '叛军冲进总统府！你被从床底下拖出来...士兵们的枪口对准了你的头颅...政权更迭的时刻到了...'
  },
  election: {
    bgClass: 'bg-gradient-to-br from-blue-900 via-blue-950 to-slate-900',
    title: '选举失利',
    icon: '🗳️',
    titleClass: 'text-blue-400',
    textClass: 'text-blue-200',
    borderClass: 'border-blue-600/50',
    defaultText: '计票结束。你落选了，但至少你保住了性命...反对派的支持者在街上庆祝...你黯然收拾行李准备离开...'
  },
  resignation: {
    bgClass: 'bg-gradient-to-br from-gray-800 via-gray-900 to-black',
    title: '被迫辞职',
    icon: '📄',
    titleClass: 'text-gray-400',
    textClass: 'text-gray-300',
    borderClass: 'border-gray-600/50',
    defaultText: '在联合国的制裁和叛军的逼迫下，你黯然签下了辞呈...你的政治生命到此结束...但至少你还活着...'
  }
}

const config = computed(() => exitConfig[props.exitType] || exitConfig.resignation)

const exitBgClass = computed(() => config.value.bgClass)
const exitIcon = computed(() => config.value.icon)
const exitTitle = computed(() => config.value.title)
const titleClass = computed(() => config.value.titleClass)
const textClass = computed(() => config.value.textClass)
const borderClass = computed(() => config.value.borderClass)

// 生成退场文本
function generateExitText() {
  let text = config.value.defaultText
  if (props.oldPresidentName) {
    text = text.replace('你', props.oldPresidentName)
  }
  if (props.nextPresidentName) {
    text += `\n\n${props.nextPresidentName} 即将接管这个残破的国家...`
  }
  return text
}

// 打字机效果
function startTyping() {
  displayedText.value = ''
  isTypingComplete.value = false
  const text = generateExitText()
  let index = 0

  typingInterval = setInterval(() => {
    if (index < text.length) {
      displayedText.value += text[index]
      index++
    } else {
      clearInterval(typingInterval)
      isTypingComplete.value = true
    }
  }, 40)
}

function skipTyping() {
  if (typingInterval) {
    clearInterval(typingInterval)
  }
  displayedText.value = generateExitText()
  isTypingComplete.value = true
}

function handleContinue() {
  emit('continue')
}

function handleGameOver() {
  emit('gameOver')
}

watch(() => props.show, (newVal) => {
  if (newVal) {
    startTyping()
  } else {
    if (typingInterval) {
      clearInterval(typingInterval)
    }
    displayedText.value = ''
    isTypingComplete.value = false
  }
})
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.8s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@keyframes shake {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  10% { transform: translate(-5px, -5px) rotate(-1deg); }
  20% { transform: translate(5px, 5px) rotate(1deg); }
  30% { transform: translate(-5px, 5px) rotate(-1deg); }
  40% { transform: translate(5px, -5px) rotate(1deg); }
  50% { transform: translate(-5px, 0) rotate(-1deg); }
  60% { transform: translate(5px, 0) rotate(1deg); }
  70% { transform: translate(0, 5px) rotate(-1deg); }
  80% { transform: translate(0, -5px) rotate(1deg); }
  90% { transform: translate(5px, 5px) rotate(0deg); }
}

.animate-shake {
  animation: shake 0.5s ease-in-out infinite;
}
</style>
