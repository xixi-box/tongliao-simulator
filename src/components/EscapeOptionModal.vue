<template>
  <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center">
    <!-- 背景遮罩 -->
    <div class="absolute inset-0 bg-red-900/60 backdrop-blur-sm"></div>

    <!-- 逃亡选项弹窗 -->
    <div class="relative bg-gray-900 rounded-2xl border-2 border-yellow-500 shadow-2xl max-w-md w-full mx-4 overflow-hidden">
      <!-- 头部 -->
      <div class="bg-gradient-to-r from-red-900/50 via-gray-900 to-yellow-900/50 p-6 border-b border-yellow-500/30 text-center">
        <div class="text-5xl mb-3">🚨</div>
        <h2 class="text-2xl font-bold text-red-400 mb-2">政变/刺杀在即！</h2>
        <p class="text-gray-400">你的生命危在旦夕，但还有最后的机会...</p>
      </div>

      <!-- 选项 -->
        <div class="p-6 space-y-4">
        <!-- 逃亡选项（如果有足够存款） -->
        <div
          v-if="canEscape"
          class="group bg-gradient-to-r from-yellow-900/30 to-orange-900/30 rounded-xl p-5 border-2 border-yellow-500/50 hover:border-yellow-400 cursor-pointer transition"
          @click="chooseEscape"
        >
          <div class="flex items-center gap-4">
            <span class="text-4xl">✈️</span>
            <div class="flex-1">
              <h3 class="font-bold text-yellow-400 text-lg mb-1">动用黑金买通航线逃亡！</h3>
              <p class="text-gray-300 text-sm mb-2">花费 <span class="text-yellow-400 font-bold">$800</span> 瑞士存款，买通机场和航班人员</p>
              <p class="text-green-400 text-xs">你将带着剩余存款流亡海外，安享晚年</p>
            </div>
          </div>
          <div class="mt-3 text-center">
            <span class="inline-block px-4 py-1 bg-yellow-600/30 text-yellow-400 rounded-full text-sm font-bold">
              🏆 解锁【流亡寓公】好结局
            </span>
          </div>
        </div>

        <!-- 存款不足的提示 -->
        <div
          v-else
          class="bg-gray-800/50 rounded-xl p-5 border border-gray-600 opacity-70"
        >
          <div class="flex items-center gap-4">
            <span class="text-4xl">🔒</span>
            <div class="flex-1">
              <h3 class="font-bold text-gray-500 text-lg mb-1">逃亡路线未解锁</h3>
              <p class="text-gray-500 text-sm">需要至少 <span class="text-yellow-400">$800</span> 瑞士存款才能买通逃亡路线</p>
            </div>
          </div>
          <div class="mt-3 text-center">
            <span class="inline-block px-4 py-1 bg-gray-700 text-gray-400 rounded-full text-sm">
              💀 存款不足 $800
            </span>
          </div>
        </div>

        <!-- 认命选项 -->
        <div
          class="group bg-gradient-to-r from-red-900/30 to-gray-900 rounded-xl p-5 border border-red-600/30 hover:border-red-500 cursor-pointer transition"
          @click="chooseDie"
        >
          <div class="flex items-center gap-4">
            <span class="text-4xl">💀</span>
            <div class="flex-1">
              <h3 class="font-bold text-red-400 text-lg mb-1">放弃抵抗</h3>
              <p class="text-gray-400 text-sm">接受命运的安排...</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部 -->
      <div class="bg-black/50 p-4 border-t border-gray-700 text-center">
        <p class="text-gray-500 text-sm">
          💼 当前瑞士存款: <span class="text-yellow-400 font-bold">${{ swissBank }}</span>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  swissBank: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['escape', 'die'])

const canEscape = computed(() => props.swissBank >= 800)

function chooseEscape() {
  if (canEscape.value) {
    emit('escape')
  }
}

function chooseDie() {
  emit('die')
}
</script>
