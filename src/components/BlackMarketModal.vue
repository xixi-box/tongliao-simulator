<template>
  <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center">
    <!-- 背景遮罩 -->
    <div class="absolute inset-0 bg-black/80 backdrop-blur-sm" @click="close"></div>

    <!-- 黑市弹窗 -->
    <div class="relative bg-gray-900 rounded-2xl border border-yellow-600/50 shadow-2xl max-w-lg w-full mx-4 overflow-hidden">
      <!-- 头部 -->
      <div class="bg-gradient-to-r from-gray-800 via-gray-900 to-gray-800 p-6 border-b border-yellow-600/30">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <span class="text-4xl">💀</span>
            <div>
              <h2 class="text-2xl font-bold text-yellow-400">地下黑市</h2>
              <p class="text-gray-500 text-sm">只收瑞士银行存款，不讲价</p>
            </div>
          </div>
          <button @click="close" class="text-gray-400 hover:text-white transition">
            <span class="text-2xl">×</span>
          </button>
        </div>

        <!-- 当前存款显示 -->
        <div class="mt-4 bg-black/50 rounded-lg p-3 flex items-center justify-between border border-yellow-600/20">
          <span class="text-gray-400">💼 你的私人金库</span>
          <span class="text-xl font-bold text-yellow-400">${{ swissBank }}</span>
        </div>
      </div>

      <!-- 商品列表 -->
      <div class="p-6 space-y-4">
        <!-- 雇佣兵 -->
        <div
          class="group relative bg-gray-800/50 rounded-xl p-4 border border-gray-700 hover:border-yellow-600/50 transition cursor-pointer"
          :class="{ 'opacity-50 cursor-not-allowed': !canAfford(500) }"
          @click="canAfford(500) && purchase('mercenaries')"
        >
          <div class="flex items-start gap-4">
            <span class="text-3xl">🚁</span>
            <div class="flex-1">
              <div class="flex items-center justify-between mb-1">
                <h3 class="font-bold text-white group-hover:text-yellow-400 transition">聘请南非雇佣兵 (EO公司)</h3>
                <span class="text-yellow-400 font-bold">$500</span>
              </div>
              <p class="text-gray-400 text-sm mb-2">全副武装的南非白人老兵，开着雌鹿直升机</p>
              <div class="flex items-center gap-2 text-sm">
                <span class="text-green-400">军队忠诚 → 80</span>
                <span class="text-gray-500">|</span>
                <span class="text-blue-400">无视国库赤字</span>
              </div>
            </div>
          </div>
          <div v-if="!canAfford(500)" class="absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl">
            <span class="text-red-400 font-bold">💰 存款不足</span>
          </div>
        </div>

        <!-- 暗网水军 -->
        <div
          class="group relative bg-gray-800/50 rounded-xl p-4 border border-gray-700 hover:border-cyan-600/50 transition cursor-pointer"
          :class="{ 'opacity-50 cursor-not-allowed': !canAfford(300) }"
          @click="canAfford(300) && purchase('shills')"
        >
          <div class="flex items-start gap-4">
            <span class="text-3xl">🤖</span>
            <div class="flex-1">
              <div class="flex items-center justify-between mb-1">
                <h3 class="font-bold text-white group-hover:text-cyan-400 transition">购买暗网水军洗白</h3>
                <span class="text-cyan-400 font-bold">$300</span>
              </div>
              <p class="text-gray-400 text-sm mb-2">专业团队控制舆论，全网删帖控评</p>
              <div class="flex items-center gap-2 text-sm">
                <span class="text-green-400">平民怨气 -40</span>
              </div>
            </div>
          </div>
          <div v-if="!canAfford(300)" class="absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl">
            <span class="text-red-400 font-bold">💰 存款不足</span>
          </div>
        </div>

        <!-- 贿赂CIA -->
        <div
          class="group relative bg-gray-800/50 rounded-xl p-4 border border-gray-700 hover:border-blue-600/50 transition cursor-pointer"
          :class="{ 'opacity-50 cursor-not-allowed': !canAfford(400) }"
          @click="canAfford(400) && purchase('cia')"
        >
          <div class="flex items-start gap-4">
            <span class="text-3xl">🕵️</span>
            <div class="flex-1">
              <div class="flex items-center justify-between mb-1">
                <h3 class="font-bold text-white group-hover:text-blue-400 transition">给 CIA 高管塞钱</h3>
                <span class="text-blue-400 font-bold">$400</span>
              </div>
              <p class="text-gray-400 text-sm mb-2">通过中间人向兰利的大人物递上信封</p>
              <div class="flex items-center gap-2 text-sm">
                <span class="text-green-400">美关系 +50</span>
              </div>
            </div>
          </div>
          <div v-if="!canAfford(400)" class="absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl">
            <span class="text-red-400 font-bold">💰 存款不足</span>
          </div>
        </div>
      </div>

      <!-- 底部提示 -->
      <div class="bg-black/50 p-4 border-t border-gray-700">
        <p class="text-center text-gray-500 text-sm">
          ⚠️ 黑市交易不消耗 AP，但只收瑞士银行存款。国库的钱是国家的，瑞士银行的钱才是你自己的！
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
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

const emit = defineEmits(['close', 'purchase'])

function close() {
  emit('close')
}

function canAfford(amount) {
  return props.swissBank >= amount
}

function purchase(item) {
  emit('purchase', item)
  close()
}
</script>

<style scoped>
/* 可选：添加闪烁效果 */
@keyframes pulse-border {
  0%, 100% { border-color: rgba(234, 179, 8, 0.3); }
  50% { border-color: rgba(234, 179, 8, 0.6); }
}

.group:hover:not(.opacity-50) {
  animation: pulse-border 2s infinite;
}
</style>
