<template>
  <Transition name="modal">
    <div v-if="show && dailyState.currentNews" class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      @click.self="closeModal">
      <!-- 报纸样式容器 -->
      <div class="max-w-2xl w-full mx-4 bg-[#f5f0e6] rounded-lg shadow-2xl overflow-hidden border-4 border-[#8b7355] transform rotate-0.5"
        :class="{ 'animate-pulse': dailyState.hasUnreadNews }"
        style="background-image: url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZjVmMGU2Ii8+CjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiNkNGMwYjAiLz4KPC9zdmc+');">

        <!-- 报纸头部 -->
        <div class="bg-[#8b4513] text-[#f5f0e6] p-6 text-center border-b-4 border-[#5d3a1a]">
          <div class="text-xs tracking-widest mb-1 opacity-80">EST. 1971</div>
          <h1 class="text-4xl font-black tracking-tight" style="font-family: 'Noto Serif SC', serif;">
            通辽日报
          </h1>
          <div class="text-sm mt-2 opacity-90">
            {{ dailyState.currentNews?.isFallback ? '内部参考 / 简报' : 'TONG LIAO DAILY - 硬核历史硬核报' }}
          </div>
          <div class="mt-3 text-xs border-t border-[#f5f0e6]/30 pt-2">
            {{ dailyState.currentNews.year }}年{{ dailyState.currentNews.month }}月号
            <span class="mx-2">|</span>
            第{{ issueNumber }}期
            <span class="mx-2">|</span>
            售价：{{ dailyState.currentNews?.isFallback ? '免费' : '五毛' }}
          </div>
        </div>

        <!-- 头条新闻 -->
        <div class="p-6">
          <div v-if="headlineNews" class="mb-6 border-b-2 border-[#8b4513] pb-4">
            <div class="flex items-center gap-2 mb-2">
              <span class="bg-[#dc2626] text-white px-2 py-0.5 text-xs font-bold rounded">头版头条</span>
              <span v-if="!dailyState.currentNews?.isFallback" class="text-[#dc2626] text-xs font-bold">重大事件</span>
              <span v-else class="text-[#8b7355] text-xs font-bold">国际简讯</span>
            </div>
            <h2 class="text-2xl font-black text-[#1a1a1a] leading-tight" style="font-family: 'Noto Serif SC', serif;">
              {{ headlineNews.text }}
            </h2>
          </div>

          <!-- 其他新闻 -->
          <div class="space-y-4">
            <div v-for="(item, index) in otherNews" :key="index"
              class="border-b border-[#d4c4b0] pb-3 last:border-0">
              <div class="flex items-start gap-3">
                <span class="text-[#8b4513] text-lg mt-0.5">▸</span>
                <p class="text-[#2d2d2d] font-medium leading-relaxed flex-1"
                  style="font-family: 'Noto Serif SC', serif;">
                  {{ item.text }}
                </p>
              </div>
            </div>
          </div>

          <!-- 编辑寄语 -->
          <div class="mt-6 bg-[#e8e0d5] rounded p-4 border border-[#d4c4b0]">
            <div class="text-xs text-[#8b7355] mb-1">【编辑寄语】</div>
            <p class="text-sm text-[#5d4e37] italic">
              {{ editorNote }}
            </p>
          </div>

          <!-- 效果提示 -->
          <div v-if="hasGlobalEffect" class="mt-4 bg-[#dc2626]/10 border border-[#dc2626] rounded p-3">
            <div class="flex items-center gap-2 text-[#dc2626]">
              <span class="text-xl">🌍</span>
              <span class="font-bold">该事件影响全球局势！</span>
            </div>
            <p class="text-sm text-[#991b1b] mt-1">
              您的国家也受到波及，请查看游戏日志了解详情。
            </p>
          </div>
        </div>

        <!-- 底部按钮 -->
        <div class="bg-[#e8e0d5] p-4 border-t border-[#d4c4b0] flex justify-between items-center">
          <div class="text-xs text-[#8b7355]">
            主编：小约翰可汗 <span class="mx-1">|</span> 校对：耗子
          </div>
          <button @click="readAndClose"
            class="px-6 py-2 bg-[#8b4513] hover:bg-[#6b3410] text-[#f5f0e6] rounded font-bold transition-colors shadow-lg">
            {{ dailyState.hasUnreadNews ? '阅读并收下报纸' : '关闭' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed } from 'vue'
import { dailyState, getDisplayNews, readNews } from '../stores/tongliaoDaily.js'

const props = defineProps({
  show: Boolean
})

const emit = defineEmits(['close'])

// 计算期号
const issueNumber = computed(() => {
  if (!dailyState.currentNews) return 1
  const year = dailyState.currentNews.year
  const month = dailyState.currentNews.month
  // 从1971年7月开始计算
  return (year - 1971) * 12 + month - 6
})

// 头条新闻
const headlineNews = computed(() => {
  const news = getDisplayNews()
  return news.find(item => item.isHeadline) || news[0] || null
})

// 其他新闻（排除头条）
const otherNews = computed(() => {
  const news = getDisplayNews()
  const headline = headlineNews.value
  return news.filter(item => item.text !== headline?.text)
})

// 是否有全局效果
const hasGlobalEffect = computed(() => {
  if (!dailyState.currentNews) return false
  return dailyState.currentNews.items.some(item => item.global_effect)
})

// 编辑寄语（随机选择）
const editorNote = computed(() => {
  // fallback新闻使用不同的寄语
  if (dailyState.currentNews?.isFallback) {
    const fallbackNotes = [
      '本月风平浪静，随便看看就好。',
      '国际局势没什么大动静，都是一些陈芝麻烂谷子。',
      '大国又在互喷，小国继续吃瓜。',
      '世界太平， editor 休假中。',
      '这期简报纯属凑数，别当真。',
      '美苏还在冷战，世界还是那个世界。'
    ]
    const index = (dailyState.currentNews.year + dailyState.currentNews.month) % fallbackNotes.length
    return fallbackNotes[index]
  }

  const notes = [
    '历史的车轮滚滚向前，通辽的小曲永不停歇。',
    '这个世界太魔幻，建议多屯点瓜子再看。',
    '硬核狠人年年有，今年特别多。',
    '小国要想活得久，左右横跳是能手。',
    '历史总是惊人相似，只是换了一批演员。',
    '今日通辽小报，明日历史教材。',
    '看完这期报纸，感觉智商占领高地了。',
    '硬核历史，从通辽日报开始。',
    '世界那么大，通辽日报带你看。',
    '不是每个小国都能成为主角，但每个主角都有段硬核历史。'
  ]
  // 根据日期选择固定的寄语
  if (!dailyState.currentNews) return notes[0]
  const index = (dailyState.currentNews.year + dailyState.currentNews.month) % notes.length
  return notes[index]
})

function closeModal() {
  emit('close')
}

function readAndClose() {
  if (dailyState.hasUnreadNews) {
    readNews()
  }
  emit('close')
}
</script>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: all 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

/* 报纸纹理效果 */
.bg-paper {
  background-color: #f5f0e6;
  background-image:
    repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(139, 69, 19, 0.03) 2px, rgba(139, 69, 19, 0.03) 4px),
    repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(139, 69, 19, 0.03) 2px, rgba(139, 69, 19, 0.03) 4px);
}
</style>
