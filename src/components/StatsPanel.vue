<template>
  <div class="bg-slate-800/90 border border-slate-600 rounded-lg p-4 shadow-lg">
    <!-- 标题 -->
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-bold text-slate-200 flex items-center gap-2">
        <span>{{ mode === 'hero' ? '👤' : '📊' }}</span>
        <span>{{ mode === 'hero' ? '个人状态' : '国家状态' }}</span>
      </h3>
      <span class="text-xs text-slate-500">{{ currentDate }}</span>
    </div>

    <!-- 动态属性列表 -->
    <div class="space-y-3">
      <div
        v-for="(config, key) in displayStats"
        :key="key"
        class="group"
      >
        <!-- 属性标签 -->
        <div class="flex items-center justify-between mb-1">
          <div class="flex items-center gap-2">
            <span class="text-lg">{{ config.icon }}</span>
            <span class="text-sm font-medium text-slate-300">{{ config.name }}</span>
            <!-- 悬停提示 -->
            <div v-if="config.description" class="relative">
              <span class="text-xs text-slate-500 cursor-help" title="config.description">ⓘ</span>
            </div>
          </div>
          <span class="text-sm font-bold" :class="getValueColorClass(config)">
            {{ formatValue(config.value, config.isCurrency) }}
          </span>
        </div>

        <!-- 进度条 -->
        <div class="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            class="h-full rounded-full transition-all duration-500"
            :class="getBarColorClass(config)"
            :style="{ width: `${getPercentage(config)}%` }"
          ></div>
        </div>
      </div>
    </div>

    <!-- 狠人模式：人物关系（替代内阁） -->
    <div v-if="mode === 'hero'" class="mt-6 pt-4 border-t border-slate-700">
      <h4 class="text-sm font-bold text-slate-400 mb-3 flex items-center gap-2">
        <span>🤝</span>
        <span>人物关系</span>
      </h4>
      <div class="space-y-2">
        <div
          v-for="person in ministersPool"
          :key="person.id"
          class="bg-slate-700/50 rounded p-2 text-sm"
        >
          <div class="flex items-center justify-between">
            <span class="text-slate-300 font-medium">{{ person.name }}</span>
            <span class="text-xs text-slate-500">{{ person.description }}</span>
          </div>
          <div class="flex items-center gap-3 mt-1 text-xs text-slate-400">
            <span>能力: {{ person.ability }}</span>
            <span>忠诚: {{ person.loyalty }}</span>
          </div>
        </div>
        <div v-if="ministersPool.length === 0" class="text-xs text-slate-500 italic">
          暂无重要人物关系
        </div>
      </div>
    </div>

    <!-- 国家模式：传统内阁显示 -->
    <div v-else class="mt-6 pt-4 border-t border-slate-700">
      <h4 class="text-sm font-bold text-slate-400 mb-3 flex items-center gap-2">
        <span>🏛️</span>
        <span>内阁状态</span>
      </h4>
      <div class="grid grid-cols-3 gap-2">
        <div
          v-for="(minister, position) in cabinet"
          :key="position"
          class="bg-slate-700/50 rounded p-2 text-center"
          :class="{ 'bg-slate-700/20': !minister }"
        >
          <div class="text-xs text-slate-400 mb-1">{{ positionNames[position] }}</div>
          <div v-if="minister" class="text-xs text-slate-200 font-medium">
            {{ minister.name }}
          </div>
          <div v-else class="text-xs text-slate-600">空缺</div>
        </div>
      </div>
    </div>

    <!-- 行动力 -->
    <div class="mt-4 pt-4 border-t border-slate-700">
      <div class="flex items-center justify-between">
        <span class="text-sm font-medium text-slate-300 flex items-center gap-2">
          <span>⚡</span>
          <span>行动力</span>
        </span>
        <span class="text-lg font-bold text-yellow-400">{{ ap }}/2</span>
      </div>
      <div class="h-2 bg-slate-700 rounded-full mt-2 overflow-hidden">
        <div
          class="h-full bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full transition-all duration-300"
          :style="{ width: `${(ap / 2) * 100}%` }"
        ></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { gameState, getGameMode, getStatsMapping, getStatIcon, getStatBarConfig } from '../stores/gameStore.js'

// 模式
const mode = computed(() => getGameMode())

// 当前日期
const currentDate = computed(() => `${gameState.year}年${gameState.month}月`)

// 行动力
const ap = computed(() => gameState.ap)

// 内阁
const cabinet = computed(() => gameState.cabinet)
const ministersPool = computed(() => gameState.ministersPool || [])

// 职位名称
const positionNames = {
  defense: '国防部长',
  economy: '经济部长',
  foreign: '外交部长'
}

// 动态属性列表（根据 stats_mapping 或默认）
const displayStats = computed(() => {
  const mapping = getStatsMapping()
  const stats = {}

  if (mapping) {
    // 使用剧本定义的 stats_mapping
    Object.entries(mapping).forEach(([key, config]) => {
      const stateKey = config.key
      const value = gameState[stateKey] || 0
      const barConfig = getStatBarConfig(stateKey)

      stats[key] = {
        key: stateKey,
        name: config.name,
        icon: config.icon,
        value: value,
        isCurrency: config.is_currency || false,
        reverseColor: config.reverse_color || false,
        description: config.description || ''
      }
    })
  } else {
    // 默认国家模式属性
    stats['money_resource'] = {
      key: 'treasury',
      name: '国库',
      icon: '💰',
      value: gameState.treasury,
      isCurrency: true,
      reverseColor: false,
      description: ''
    }
    stats['stat_1'] = {
      key: 'militaryLoyalty',
      name: '军队忠诚',
      icon: '🎖️',
      value: gameState.militaryLoyalty,
      isCurrency: false,
      reverseColor: false,
      description: ''
    }
    stats['stat_2'] = {
      key: 'eliteSupport',
      name: '权贵支持',
      icon: '🍷',
      value: gameState.eliteSupport,
      isCurrency: false,
      reverseColor: false,
      description: ''
    }
    stats['stat_3'] = {
      key: 'civilianAnger',
      name: '平民怨气',
      icon: '🔥',
      value: gameState.civilianAnger,
      isCurrency: false,
      reverseColor: false,
      description: ''
    }
  }

  return stats
})

// 格式化数值
function formatValue(value, isCurrency) {
  if (isCurrency) {
    return `$${value}`
  }
  return `${value}%`
}

// 获取百分比（用于进度条）
function getPercentage(config) {
  if (config.isCurrency) {
    // 货币类型：基于1000为满值
    return Math.min(100, Math.max(0, (config.value / 1000) * 100))
  }
  // 状态类型：0-100
  return Math.min(100, Math.max(0, config.value))
}

// 获取数值颜色类
function getValueColorClass(config) {
  if (config.isCurrency) {
    return config.value >= 0 ? 'text-green-400' : 'text-red-400'
  }

  // 状态值颜色
  const threshold = config.reverseColor ? 30 : 70
  const isGood = config.reverseColor
    ? config.value >= threshold  // reverseColor: 越高越好
    : config.value <= threshold  // 正常：越低越好

  return isGood ? 'text-green-400' : 'text-red-400'
}

// 获取进度条颜色类
function getBarColorClass(config) {
  if (config.isCurrency) {
    return config.value >= 0 ? 'bg-green-500' : 'bg-red-500'
  }

  // 状态值颜色
  const threshold = config.reverseColor ? 30 : 70
  const isGood = config.reverseColor
    ? config.value >= threshold
    : config.value <= threshold

  if (isGood) {
    return 'bg-gradient-to-r from-green-500 to-emerald-400'
  }

  // 根据危险程度返回不同红色
  const dangerLevel = config.reverseColor
    ? (100 - config.value) / 100  // reverse: 越低越危险
    : config.value / 100          // 正常: 越高越危险

  if (dangerLevel > 0.8) {
    return 'bg-gradient-to-r from-red-600 to-red-500'
  } else if (dangerLevel > 0.5) {
    return 'bg-gradient-to-r from-orange-500 to-red-500'
  }
  return 'bg-gradient-to-r from-yellow-500 to-orange-500'
}
</script>

<style scoped>
/* 悬停提示 */
.group:hover .cursor-help {
  color: #94a3b8;
}
</style>
