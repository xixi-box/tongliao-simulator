<script setup>
import { ref, computed, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { GeoComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { MapChart, EffectScatterChart } from 'echarts/charts'
import * as echarts from 'echarts/core'
import VChart from 'vue-echarts'
import worldGeoJson from '../assets/world.json'
import { getAvailableScenarios, getMapSeriesData } from '../services/scenarioService.js'
import { startGame, viewState } from '../stores/gameStore.js'

// 注册 ECharts 组件
use([CanvasRenderer, GeoComponent, TooltipComponent, VisualMapComponent, MapChart, EffectScatterChart])
echarts.registerMap('world', worldGeoJson)

// 状态
const loading = ref(true)
const selectedScenario = ref(null)
const showDetailModal = ref(false)

// 获取剧本数据 - Phase 32: 根据模式过滤
const scenarios = computed(() => {
  const allScenarios = getAvailableScenarios()
  const mode = viewState.mapMode
  if (!mode) return allScenarios
  return allScenarios.filter(s => s.mode === mode)
})

// 当前模式标题
const modeTitle = computed(() => {
  if (viewState.mapMode === 'hero') return '硬核狠人传'
  if (viewState.mapMode === 'country') return '奇葩小国志'
  return '全球指挥中心'
})

// 根据scenario获取国旗URL
function getFlagUrl(scenario) {
  if (!scenario) return ''
  return scenario.flagUrl || ''
}

// 地图配置
const chartOption = computed(() => {
  // Phase 32: 在computed内部获取地图数据，传入模式过滤
  const mode = viewState.mapMode
  const { scatterData } = getMapSeriesData(mode)

  // 狠人模式特殊标记
  const isHeroMode = mode === 'hero'

  return {
    backgroundColor: 'transparent',
    // 提示框配置 - Phase 29: 钢铁雄心风格
    tooltip: {
      trigger: 'item',
      enterable: false,
      confine: true,
        backgroundColor: 'rgba(25, 21, 18, 0.98)',
        borderColor: '#7f6640',
        borderWidth: 2,
        padding: 0,
        textStyle: {
          color: '#E9DCC3'
        },
        extraCssText: 'max-width: 320px; border-radius: 8px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.3);',
      formatter: (params) => {
        const scenario = params.data.scenario
        if (!scenario) return ''

        const flagUrl = getFlagUrl(scenario)
        const themeColor = scenario.themeColor || '#DC2626'

        // 生成标签HTML
        const tagsHtml = scenario.tags.slice(0, 4).map(tag => {
          return `<span style="display: inline-block; padding: 2px 8px; margin: 2px; font-size: 11px; border-radius: 4px; background: rgba(79, 59, 37, 0.72); color: #d9c8a6; border: 1px solid rgba(168, 132, 77, 0.35);">${tag}</span>`
        }).join('')

        // 截断描述
        const shortDesc = scenario.description.length > 80
          ? scenario.description.slice(0, 80) + '...'
          : scenario.description

        return `
          <div style="border-radius: 8px; overflow: hidden; font-family: system-ui, -apple-system, sans-serif;">
            <!-- 国旗头部 -->
            <div style="height: 80px; background: linear-gradient(135deg, ${themeColor}22, rgba(32, 24, 18, 0.7)); position: relative; overflow: hidden;">
              ${flagUrl ? `<img src="${flagUrl}" style="width: 100%; height: 100%; object-fit: cover; opacity: 0.9;" />` : `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 40px;">${isHeroMode ? '🌟' : '🌍'}</div>`}
              <div style="position: absolute; bottom: 0; left: 0; right: 0; height: 30px; background: linear-gradient(to top, rgba(24,19,16,0.95), transparent);"></div>
            </div>
            <!-- 内容主体 -->
            <div style="padding: 12px 16px; background: rgba(24, 19, 16, 0.98);">
              <!-- 国家名/角色名 -->
              <div style="font-size: 18px; font-weight: bold; color: #e0bd7a; margin-bottom: 8px; text-shadow: 0 2px 4px rgba(0,0,0,0.5);">
                ${scenario.name}
              </div>
              <!-- Tags -->
              <div style="margin-bottom: 10px;">
                ${tagsHtml}
              </div>
              <!-- 描述 -->
              <div style="font-size: 13px; color: #b19b7b; line-height: 1.5; font-style: italic; margin-bottom: 10px; word-wrap: break-word; white-space: normal; overflow-wrap: break-word;">
                ${shortDesc}
              </div>
              <!-- 统计信息 -->
              <div style="display: flex; align-items: center; gap: 16px; font-size: 12px; color: #907b61; padding-top: 8px; border-top: 1px solid rgba(168,132,77,0.18);">
                <span>📅 ${scenario.startYear}-${scenario.endYear}</span>
                <span>${isHeroMode ? '👤 狠人' : '👤 ' + scenario.presidentCount + '位总统'}</span>
              </div>
              <!-- 底部提示 -->
              <div style="margin-top: 10px; padding-top: 8px; text-align: center; border-top: 1px solid rgba(168,132,77,0.18);">
                <span style="font-size: 12px; color: #c7b383; animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;">${isHeroMode ? '👉 点击开始传奇人生' : '👉 点击接管政权'}</span>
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
          areaColor: '#2a241d',
          borderColor: '#15110d',
          borderWidth: 1
        },
        emphasis: {
          itemStyle: {
            areaColor: '#47372a',
            shadowBlur: 10,
            shadowColor: 'rgba(205, 170, 105, 0.35)'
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
          // Phase 32: 狠人模式显示星号标记，或使用特殊符号
          const isHero = item.scenario?.mode === 'hero'
          return {
            ...item,
            flagUrl: flagUrl,
            themeColor: item.scenario?.themeColor || '#F59E0B',
            // Phase 32: 狠人模式使用星号标记或自定义图标
            symbol: isHero ? 'path://M12,2L15,8L22,9L17,14L18,21L12,17L6,21L7,14L2,9L9,8L12,2Z' : (flagUrl ? 'image://' + flagUrl : 'circle'),
            symbolSize: isHero ? 25 : (flagUrl ? [36, 24] : 12)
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
          shadowColor: 'rgba(245, 158, 11, 0.5)',
          // Phase 32: 狠人模式金色
          color: (params) => {
            return params.data.scenario?.mode === 'hero' ? '#FFD700' : '#F59E0B'
          }
        },
        label: {
          show: true,
          position: 'bottom',
          distance: 5,
          formatter: (params) => {
            const name = params.data.scenario?.name || params.name
            const isHero = params.data.scenario?.mode === 'hero'
            // Phase 32: 狠人模式添加星号前缀
            return `{name|${isHero ? '🌟 ' : ''}${name}}`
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
  <div class="regime-page-bg min-h-screen relative overflow-hidden">
    <!-- 背景装饰 -->
    <div class="absolute inset-0">
      <!-- 网格线效果 -->
      <div class="absolute inset-0 opacity-[0.08]"
        style="background-image: linear-gradient(rgba(194,158,98,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(194,158,98,0.22) 1px, transparent 1px); background-size: 50px 50px;">
      </div>
      <!-- 径向渐变 -->
      <div class="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(126,53,38,0.16),transparent_24%),radial-gradient(circle_at_80%_18%,rgba(120,112,61,0.12),transparent_18%)]"></div>
    </div>

    <!-- 返回按钮 -->
    <div class="absolute top-6 left-6 z-20">
      <button
        @click="goBackToLobby"
        class="group regime-panel flex items-center gap-2 px-5 py-3 hover:border-[#bc9a61]/40 rounded-xl transition-all duration-300 backdrop-blur-sm"
      >
        <span class="text-xl group-hover:-translate-x-1 transition-transform">←</span>
        <span class="font-bold text-[#e9dcc3]">返回主大厅</span>
      </button>
    </div>

    <!-- 标题 -->
    <div class="absolute top-6 left-1/2 -translate-x-1/2 z-20 text-center">
      <h1 class="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#d8bb7c] via-[#d58a52] to-[#9f4332]">
        {{ modeTitle }}
      </h1>
      <p class="regime-muted text-sm mt-1">
        {{ viewState.mapMode === 'hero' ? '选择你的传奇人生' : '选择你的奇葩小国' }}
      </p>
    </div>

    <!-- 统计信息 -->
    <div class="absolute top-6 right-6 z-20 flex gap-4">
      <div class="regime-panel px-4 py-2 rounded-lg backdrop-blur-sm">
        <span class="regime-muted text-sm">{{ viewState.mapMode === 'hero' ? '已解锁狠人' : '已解锁' }}</span>
        <span class="text-[#deb66c] font-bold ml-2">{{ scenarios.length }}</span>
        <span class="text-[#806d58] text-sm">/{{ scenarios.length }}</span>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="absolute inset-0 z-30 flex items-center justify-center bg-[#15110e]">
      <div class="text-center">
        <div class="text-4xl mb-4 animate-bounce">🌍</div>
        <div class="regime-muted">正在加载全球数据...</div>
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
      <div class="regime-panel rounded-2xl max-w-md w-full mx-4 shadow-2xl shadow-black/50 overflow-hidden">
        <!-- 头部 -->
        <div class="bg-[linear-gradient(135deg,rgba(72,44,33,0.96),rgba(31,25,21,0.98))] p-6 border-b border-[#725739]/40">
          <div class="flex items-center gap-3">
            <span class="text-3xl">{{ selectedScenario?.mode === 'hero' ? '🌟' : '🌍' }}</span>
            <h2 class="text-2xl font-bold text-[#f0dfbf]">{{ selectedScenario?.name }}</h2>
          </div>
          <div class="flex flex-wrap gap-2 mt-3">
            <span
              v-for="tag in selectedScenario?.tags"
              :key="tag"
              class="px-2 py-1 bg-[#4f3927]/70 text-[#d7c6a3] text-xs rounded border border-[#8c6b41]/35"
            >
              {{ tag }}
            </span>
          </div>
        </div>

        <!-- 内容 -->
        <div class="p-6 space-y-4">
          <p class="text-[#cbb89b] text-sm leading-relaxed">
            {{ selectedScenario?.description }}
          </p>

          <div class="grid grid-cols-3 gap-3 text-center">
            <div class="bg-[#31271f]/70 rounded-lg p-3 border border-[#5e4a31]/30">
              <div class="text-xs text-[#8f7a62]">时间跨度</div>
              <div class="text-sm font-bold text-[#deb66c]">{{ selectedScenario?.startYear }}-{{ selectedScenario?.endYear }}</div>
            </div>
            <div class="bg-[#2c3423]/70 rounded-lg p-3 border border-[#5d6a44]/30">
              <div class="text-xs text-[#9aa57e]">{{ selectedScenario?.mode === 'hero' ? '狠人' : '总统数量' }}</div>
              <div class="text-sm font-bold text-[#c6d49f]">
                {{ selectedScenario?.mode === 'hero' ? '一命通关' : selectedScenario?.presidentCount + '位' }}
              </div>
            </div>
            <div class="bg-[#412821]/70 rounded-lg p-3 border border-[#7b4d40]/30">
              <div class="text-xs text-[#ab8e7a]">模式</div>
              <div class="text-sm font-bold text-[#e0b07c]">
                {{ selectedScenario?.mode === 'hero' ? '🌟 狠人传' : '🌍 国家' }}
              </div>
            </div>
          </div>
        </div>

        <!-- 按钮 -->
        <div class="p-6 border-t border-[#725739]/35 flex gap-3">
          <button
            @click="showDetailModal = false"
            class="flex-1 py-3 regime-button-ink rounded-lg font-medium transition-colors"
          >
            取消
          </button>
          <button
            @click="startScenarioGame"
            class="flex-1 py-3 regime-button-primary rounded-lg font-bold transition-all shadow-lg shadow-black/30"
          >
            {{ selectedScenario?.mode === 'hero' ? '开始传奇人生 🌟' : '开始统治 🎮' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 底部提示 -->
    <div class="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 text-center pointer-events-none">
      <p class="regime-muted text-xs">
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
