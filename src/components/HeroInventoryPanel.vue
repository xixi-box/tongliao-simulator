<template>
  <div class="bg-slate-800/90 border border-slate-600 rounded-lg p-4 shadow-lg">
    <!-- 标题 -->
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-bold text-slate-200 flex items-center gap-2">
        <span>🎒</span>
        <span>行囊与羁绊</span>
      </h3>
      <span class="text-xs text-slate-500">
        {{ inventory.length }}/{{ maxSlots }} 格
      </span>
    </div>

    <!-- 行囊网格 -->
    <div class="grid grid-cols-4 gap-2">
      <!-- 已占用格子 -->
      <div
        v-for="item in inventory"
        :key="item.id"
        class="group relative aspect-square bg-slate-700/50 rounded-lg border border-slate-600 hover:border-yellow-500/50 transition-all cursor-pointer overflow-hidden"
        @click="selectItem(item)"
        @mouseenter="hoveredItem = item"
        @mouseleave="hoveredItem = null"
      >
        <!-- 物品图标 -->
        <div class="absolute inset-0 flex items-center justify-center text-2xl">
          {{ item.icon }}
        </div>

        <!-- 被动效果指示器 -->
        <div v-if="item.passive" class="absolute top-1 right-1 w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>

        <!-- 冷却指示器 -->
        <div v-if="item.cooldown_remaining" class="absolute bottom-1 right-1 text-xs text-orange-400 font-bold">
          {{ item.cooldown_remaining }}
        </div>

        <!-- 悬停效果 -->
        <div class="absolute inset-0 bg-yellow-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      </div>

      <!-- 空格子 -->
      <div
        v-for="n in emptySlots"
        :key="'empty-' + n"
        class="aspect-square bg-slate-800/50 rounded-lg border border-slate-700/50 flex items-center justify-center"
      >
        <span class="text-slate-600 text-opacity-30">+</span>
      </div>
    </div>

    <!-- 选中物品详情 -->
    <div v-if="selectedItem" class="mt-4 p-3 bg-slate-700/50 rounded-lg border border-slate-600">
      <div class="flex items-start gap-3">
        <div class="text-3xl">{{ selectedItem.icon }}</div>
        <div class="flex-1">
          <div class="flex items-center gap-2">
            <h4 class="font-bold text-slate-200">{{ selectedItem.name }}</h4>
            <span class="px-1.5 py-0.5 text-xs rounded bg-slate-600 text-slate-400">
              {{ getTypeLabel(selectedItem.type) }}
            </span>
          </div>
          <p class="text-sm text-slate-400 mt-1">{{ selectedItem.desc }}</p>

          <!-- 被动效果 -->
          <div v-if="selectedItem.passive" class="mt-2 p-2 bg-green-900/20 rounded border border-green-700/30">
            <div class="text-xs text-green-400 font-medium mb-1">📍 被动效果（每月自动生效）</div>
            <div class="text-sm text-slate-300">
              <span v-for="(value, key) in selectedItem.passive" :key="key" class="mr-2">
                {{ getStatName(key) }}: {{ value > 0 ? '+' : '' }}{{ value }}
              </span>
            </div>
          </div>

          <!-- 主动效果 -->
          <div v-if="selectedItem.active_effect" class="mt-2 p-2 bg-blue-900/20 rounded border border-blue-700/30">
            <div class="text-xs text-blue-400 font-medium mb-1">⚡ 主动效果</div>
            <p class="text-sm text-slate-300">{{ selectedItem.active_effect.desc || '点击使用' }}</p>
            <button
              v-if="selectedItem.active_effect && !selectedItem.cooldown_remaining"
              @click="useItem(selectedItem)"
              class="mt-2 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded transition-colors"
            >
              使用
            </button>
            <span v-else-if="selectedItem.cooldown_remaining" class="text-xs text-orange-400">
              冷却中: {{ selectedItem.cooldown_remaining }} 回合
            </span>
          </div>

          <!-- 获得时间 -->
          <div v-if="selectedItem.acquiredAt" class="mt-2 text-xs text-slate-500">
            获得于: {{ selectedItem.acquiredAt.year }}年{{ selectedItem.acquiredAt.month }}月
          </div>
        </div>

        <!-- 丢弃按钮 -->
        <button
          @click="discardItem(selectedItem)"
          class="text-slate-500 hover:text-red-400 transition-colors"
          title="丢弃物品"
        >
          🗑️
        </button>
      </div>
    </div>

    <!-- 悬停提示（快速预览） -->
    <div v-else-if="hoveredItem" class="mt-3 p-2 bg-slate-700/30 rounded text-center">
      <span class="text-slate-400 text-sm">{{ hoveredItem.icon }} {{ hoveredItem.name }}</span>
    </div>

    <!-- 空行囊提示 -->
    <div v-if="inventory.length === 0" class="mt-4 text-center py-8">
      <div class="text-4xl mb-2 opacity-30">🎒</div>
      <p class="text-slate-500 text-sm">行囊空空如也...</p>
      <p class="text-slate-600 text-xs mt-1">通过事件获得物品和随从</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { gameState, getInventory, useInventoryItem, removeItemFromInventory, getStatDisplayName } from '../stores/gameStore.js'

const props = defineProps({
  maxSlots: {
    type: Number,
    default: 8
  }
})

// 状态
const selectedItem = ref(null)
const hoveredItem = ref(null)

// 计算属性
const inventory = computed(() => getInventory())
const emptySlots = computed(() => Math.max(0, props.maxSlots - inventory.value.length))

// 方法
function selectItem(item) {
  selectedItem.value = item
}

function useItem(item) {
  const result = useInventoryItem(item.id)
  if (result.success) {
    selectedItem.value = null
  }
}

function discardItem(item) {
  if (confirm(`确定要丢弃 ${item.name} 吗？`)) {
    removeItemFromInventory(item.id)
    if (selectedItem.value?.id === item.id) {
      selectedItem.value = null
    }
  }
}

function getTypeLabel(type) {
  const labels = {
    'item': '物品',
    'companion': '随从',
    'weapon': '武器',
    'armor': '护甲',
    'consumable': '消耗品',
    'treasure': '珍宝'
  }
  return labels[type] || '物品'
}

function getStatName(key) {
  return getStatDisplayName(key)
}
</script>

<style scoped>
/* 物品格子动画 */
@keyframes itemPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(74, 222, 128, 0.4); }
  50% { box-shadow: 0 0 0 4px rgba(74, 222, 128, 0); }
}

.group:has(.bg-green-400) {
  animation: itemPulse 2s infinite;
}

/* 选中效果 */
.selected {
  border-color: rgba(234, 179, 8, 0.5);
  background: rgba(234, 179, 8, 0.1);
}
</style>
