<script setup>
import { ref, computed, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { GeoComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { MapChart, EffectScatterChart } from 'echarts/charts'
import VChart from 'vue-echarts'
import { getAvailableScenarios, getMapSeriesData } from '../services/scenarioService.js'
import { startGame, viewState } from '../stores/gameStore.js'

// 注册 ECharts 组件
use([CanvasRenderer, GeoComponent, TooltipComponent, VisualMapComponent, MapChart, EffectScatterChart])

// 状态
const loading = ref(true)
const selectedScenario = ref(null)
const showDetailModal = ref(false)

// 获取剧本数据
const scenarios = computed(() => getAvailableScenarios())

// 根据scenario获取国旗URL
function getFlagUrl(scenario) {
  if (!scenario) return ''
  return scenario.flagUrl || ''
}

// 地图配置
const chartOption = computed(() => {
  // 在computed内部获取地图数据，确保响应式更新
  const { scatterData } = getMapSeriesData()

  return {
    backgroundColor: 'transparent',
    // 提示框配置 - Phase 29: 钢铁雄心风格
    tooltip: {
      trigger: 'item',
      enterable: false,
      confine: true,
      backgroundColor: 'rgba(17, 24, 39, 0.98)',
      borderColor: '#4B5563',
      borderWidth: 2,
      padding: 0,
      textStyle: {
        color: '#E5E7EB'
      },
      extraCssText: 'max-width: 320px; border-radius: 8px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.3);',
      formatter: (params) => {
        const scenario = params.data.scenario
        if (!scenario) return ''

        const flagUrl = getFlagUrl(scenario)
        const themeColor = scenario.themeColor || '#DC2626'

        // 生成标签HTML
        const tagsHtml = scenario.tags.slice(0, 4).map(tag => {
          return `<span style="display: inline-block; padding: 2px 8px; margin: 2px; font-size: 11px; border-radius: 4px; background: rgba(75, 85, 99, 0.5); color: #D1D5DB; border: 1px solid rgba(156, 163, 175, 0.3);">${tag}</span>`
        }).join('')

        // 截断描述
        const shortDesc = scenario.description.length > 80
          ? scenario.description.slice(0, 80) + '...'
          : scenario.description

        return `
          <div style="border-radius: 8px; overflow: hidden; font-family: system-ui, -apple-system, sans-serif;">
            <!-- 国旗头部 -->
            <div style="height: 80px; background: linear-gradient(135deg, ${themeColor}22, ${themeColor}44); position: relative; overflow: hidden;">
              ${flagUrl ? `<img src="${flagUrl}" style="width: 100%; height: 100%; object-fit: cover; opacity: 0.9;" />` : `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 40px;">🌍</div>`}
              <div style="position: absolute; bottom: 0; left: 0; right: 0; height: 30px; background: linear-gradient(to top, rgba(17,24,39,0.95), transparent);"></div>
            </div>
            <!-- 内容主体 -->
            <div style="padding: 12px 16px; background: rgba(17, 24, 39, 0.98);">
              <!-- 国家名 -->
              <div style="font-size: 18px; font-weight: bold; color: #FACC15; margin-bottom: 8px; text-shadow: 0 2px 4px rgba(0,0,0,0.5);">
                ${scenario.name}
              </div>
              <!-- Tags -->
              <div style="margin-bottom: 10px;">
                ${tagsHtml}
              </div>
              <!-- 描述 -->
              <div style="font-size: 13px; color: #9CA3AF; line-height: 1.5; font-style: italic; margin-bottom: 10px; word-wrap: break-word; white-space: normal; overflow-wrap: break-word;">
                ${shortDesc}
              </div>
              <!-- 统计信息 -->
              <div style="display: flex; align-items: center; gap: 16px; font-size: 12px; color: #6B7280; padding-top: 8px; border-top: 1px solid #374151;">
                <span>📅 ${scenario.startYear}-${scenario.endYear}</span>
                <span>👤 ${scenario.presidentCount}位总统</span>
              </div>
              <!-- 底部提示 -->
              <div style="margin-top: 10px; padding-top: 8px; text-align: center; border-top: 1px solid #374151;">
                <span style="font-size: 12px; color: #4ADE80; animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;">👉 点击接管政权</span>
              </div>
            </div>
          </div>
          <style>
            @keyframes pulse {
              0%, 100% { opacity: 1; }
              50% { opacity: 0.5; }
            }
          </style>
        `
      }
    },
    // 地理坐标系
    geo: {
      map: 'world',
      roam: true,
      zoom: 1.2,
      center: [20, 20],
      silent: false,
      itemStyle: {
        areaColor: '#2d3748',
        borderColor: '#1a202c',
        borderWidth: 1
      },
      emphasis: {
        itemStyle: {
          areaColor: '#4a5568',
          shadowBlur: 10,
          shadowColor: 'rgba(255, 255, 255, 0.3)'
        }
      },
      select: {
        disabled: true
      }
    },
    // 数据系列 - 所有国家都用散点标记
    series: [
      {
        type: 'effectScatter',
        coordinateSystem: 'geo',
        data: scatterData.map(item => {
          const flagUrl = getFlagUrl(item.scenario)
          return {
            ...item,
            flagUrl: flagUrl,
            themeColor: item.scenario?.themeColor || '#F59E0B',
            // 使用国旗作为symbol
            symbol: flagUrl ? 'image://' + flagUrl : 'circle',
            symbolSize: flagUrl ? [36, 24] : 12
          }
        }),
        showEffectOn: 'render',
        rippleEffect: {
          brushType: 'stroke',
          scale: 3,
          period: 4
        },
        itemStyle: {
          shadowBlur: 10,
          shadowColor: 'rgba(245, 158, 11, 0.5)'
        },
        label: {
          show: true,
          position: 'bottom',
          distance: 5,
          formatter: (params) => {
            const name = params.data.scenario?.name || params.name
            return `{name|${name}}`
          },
          rich: {
            name: {
              fontSize: 11,
              color: '#FDE68A',
              fontWeight: 'bold',
              backgroundColor: 'rgba(0,0,0,0.7)',
              padding: [3, 6],
              borderRadius: 3,
              align: 'center'
            }
          }
        },
        emphasis: {
          scale: 1.2,
          itemStyle: {
            shadowBlur: 20,
            shadowColor: 'rgba(252, 211, 77, 0.8)'
          },
          label: {
            show: true
          }
        }
      }
    ]
  }
})

// 处理地图点击事件
function handleMapClick(params) {
  if (params.data && params.data.scenario) {
    selectedScenario.value = params.data.scenario
    showDetailModal.value = true
  }
}

// 开始游戏
function startScenarioGame() {
  if (selectedScenario.value) {
    showDetailModal.value = false
    startGame(selectedScenario.value.rawData)
  }
}

// 返回大厅
function goBackToLobby() {
  viewState.currentView = 'home'
}

// 模拟加载
onMounted(() => {
  setTimeout(() => {
    loading.value = false
  }, 800)
})
</script>

<template>
  <div class="min-h-screen bg-slate-900 relative overflow-hidden">
    <!-- 背景装饰 -->
    <div class="absolute inset-0">
      <!-- 网格线效果 -->
      <div class="absolute inset-0 opacity-5"
        style="background-image: linear-gradient(rgba(59,130,246,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.3) 1px, transparent 1px); background-size: 50px 50px;">
      </div>
      <!-- 径向渐变 -->
      <div class="absolute inset-0 bg-gradient-radial from-slate-800/50 via-slate-900 to-slate-950"></div>
    </div>

    <!-- 返回按钮 -->
    <div class="absolute top-6 left-6 z-20">
      <button
        @click="goBackToLobby"
        class="group flex items-center gap-2 px-5 py-3 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-600 hover:border-slate-500 rounded-xl transition-all duration-300 shadow-lg shadow-slate-900/50 backdrop-blur-sm"
      >
        <span class="text-xl group-hover:-translate-x-1 transition-transform">←</span>
        <span class="font-bold text-slate-200">返回主大厅</span>
      </button>
    </div>

    <!-- 标题 -->
    <div class="absolute top-6 left-1/2 -translate-x-1/2 z-20 text-center">
      <p class="text-slate-500 text-sm mt-1">选择你的奇葩小国</p>
    </div>

    <!-- 统计信息 -->
    <div class="absolute top-6 right-6 z-20 flex gap-4">
      <div class="px-4 py-2 bg-slate-800/80 border border-slate-700 rounded-lg backdrop-blur-sm">
        <span class="text-slate-400 text-sm">已解锁</span>
        <span class="text-yellow-400 font-bold ml-2">{{ scenarios.length }}</span>
        <span class="text-slate-500 text-sm">/{{ scenarios.length }}</span>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="absolute inset-0 z-30 flex items-center justify-center bg-slate-900">
      <div class="text-center">
        <div class="text-4xl mb-4 animate-bounce">🌍</div>
        <div class="text-slate-400">正在加载全球数据...</div>
      </div>
    </div>

    <!-- 地图容器 -->
    <div v-show="!loading" class="absolute inset-0 pt-20">
      <v-chart
        class="w-full h-full"
        :option="chartOption"
        autoresize
        @click="handleMapClick"
      />
    </div>

    <!-- 剧本详情弹窗 -->
    <div v-if="showDetailModal" class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm" @click.self="showDetailModal = false">
      <div class="bg-slate-800 border border-slate-600 rounded-2xl max-w-md w-full mx-4 shadow-2xl shadow-black/50 overflow-hidden">
        <!-- 头部 -->
        <div class="bg-gradient-to-r from-slate-700 to-slate-800 p-6 border-b border-slate-600">
          <div class="flex items-center gap-3">
            <span class="text-3xl">🌍</span>
            <h2 class="text-2xl font-bold text-white">{{ selectedScenario?.name }}</h2>
          </div>
          <div class="flex flex-wrap gap-2 mt-3">
            <span
              v-for="tag in selectedScenario?.tags"
              :key="tag"
              class="px-2 py-1 bg-slate-600/50 text-slate-300 text-xs rounded border border-slate-500/50"
            >
              {{ tag }}
            </span>
          </div>
        </div>

        <!-- 内容 -->
        <div class="p-6 space-y-4">
          <p class="text-slate-300 text-sm leading-relaxed">
            {{ selectedScenario?.description }}
          </p>

          <div class="grid grid-cols-3 gap-3 text-center">
            <div class="bg-slate-700/50 rounded-lg p-3">
              <div class="text-xs text-slate-400">时间跨度</div>
              <div class="text-sm font-bold text-blue-400">{{ selectedScenario?.startYear }}-{{ selectedScenario?.endYear }}</div>
            </div>
            <div class="bg-slate-700/50 rounded-lg p-3">
              <div class="text-xs text-slate-400">总统数量</div>
              <div class="text-sm font-bold text-green-400">{{ selectedScenario?.presidentCount }}位</div>
            </div>
            <div class="bg-slate-700/50 rounded-lg p-3">
              <div class="text-xs text-slate-400">显示方式</div>
              <div class="text-sm font-bold text-yellow-400">
                {{ selectedScenario?.mapCoords ? '📍 散点' : '🗺️ 区域' }}
              </div>
            </div>
          </div>
        </div>

        <!-- 按钮 -->
        <div class="p-6 border-t border-slate-600 flex gap-3">
          <button
            @click="showDetailModal = false"
            class="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg font-medium transition-colors"
          >
            取消
          </button>
          <button
            @click="startScenarioGame"
            class="flex-1 py-3 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white rounded-lg font-bold transition-all shadow-lg shadow-green-900/30"
          >
            开始统治 🎮
          </button>
        </div>
      </div>
    </div>

    <!-- 底部提示 -->
    <div class="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 text-center pointer-events-none">
      <p class="text-slate-500 text-xs">
        💡 点击高亮区域或发光信标查看详情 | 滚动鼠标缩放地图
      </p>
    </div>
  </div>
</template>

<style scoped>
/* 自定义渐变 */
.bg-gradient-radial {
  background: radial-gradient(circle at center, var(--tw-gradient-from), var(--tw-gradient-via), var(--tw-gradient-to));
}

/* 确保图表填满容器 */
:deep(.echarts) {
  width: 100% !important;
  height: 100% !important;
}
</style>
