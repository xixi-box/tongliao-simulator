<template>
  <Transition name="fade">
    <div v-if="show" class="fixed inset-0 z-50 bg-black flex items-center justify-center">
      <div class="max-w-2xl w-full px-8">
        <!-- 年份显示 -->
        <div class="text-center mb-8">
          <div class="text-6xl font-black text-gray-700 mb-2">{{ startYear }}</div>
          <div class="text-2xl text-gray-600">↓</div>
          <div class="text-6xl font-black text-yellow-600">{{ targetYear }}</div>
        </div>

        <!-- 打字机文本 -->
        <div class="bg-gray-900/50 border border-gray-700 rounded-xl p-8">
          <p class="text-xl text-gray-300 leading-relaxed font-mono">
            <span v-for="(char, index) in displayedText" :key="index"
              :class="{ 'text-yellow-400': isHighlightChar(index) }">
              {{ char }}
            </span>
            <span class="animate-pulse">_</span>
          </p>
        </div>

        <!-- 跳过按钮 -->
        <div class="text-center mt-8">
          <button v-if="isTypingComplete" @click="handleComplete"
            class="px-8 py-3 bg-yellow-600 hover:bg-yellow-500 text-white rounded-lg font-bold transition">
            继续
          </button>
          <button v-else @click="skipTyping"
            class="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-gray-400 rounded-lg text-sm transition">
            跳过
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  show: Boolean,
  startYear: Number,
  targetYear: Number,
  text: String
})

const emit = defineEmits(['complete'])

const displayedText = ref('')
const isTypingComplete = ref(false)
let typingInterval = null

// 打字机效果
function startTyping() {
  displayedText.value = ''
  isTypingComplete.value = false
  let index = 0

  typingInterval = setInterval(() => {
    if (index < props.text.length) {
      displayedText.value += props.text[index]
      index++
    } else {
      clearInterval(typingInterval)
      isTypingComplete.value = true
    }
  }, 50) // 每个字符50ms
}

// 跳过打字
function skipTyping() {
  if (typingInterval) {
    clearInterval(typingInterval)
  }
  displayedText.value = props.text
  isTypingComplete.value = true
}

// 高亮特定字符（标点符号等）
function isHighlightChar(index) {
  const char = props.text[index]
  return ['！', '。', '...', '：'].includes(char)
}

// 完成
function handleComplete() {
  emit('complete')
}

// 监听显示状态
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
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
