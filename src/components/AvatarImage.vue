<template>
  <div class="avatar-container" :class="containerClass">
    <img
      v-if="!hasError"
      :src="src"
      :alt="alt"
      class="avatar-image"
      :class="imageClass"
      @error="handleError"
    />
    <div v-else class="avatar-fallback" :class="fallbackClass">
      <span class="fallback-icon">{{ fallbackIcon }}</span>
      <span v-if="showLabel" class="fallback-label">{{ fallbackLabel }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  src: {
    type: String,
    required: true
  },
  alt: {
    type: String,
    default: 'Portrait'
  },
  // 容器样式类
  containerClass: {
    type: String,
    default: ''
  },
  // 图片样式类
  imageClass: {
    type: String,
    default: ''
  },
  // 回退样式类
  fallbackClass: {
    type: String,
    default: ''
  },
  // 回退图标
  fallbackIcon: {
    type: String,
    default: '❓'
  },
  // 回退标签
  fallbackLabel: {
    type: String,
    default: ''
  },
  // 是否显示标签
  showLabel: {
    type: Boolean,
    default: false
  },
  // 是否启用复古滤镜
  vintageFilter: {
    type: Boolean,
    default: false
  }
})

const hasError = ref(false)

function handleError() {
  hasError.value = true
  console.warn(`[AvatarImage] Failed to load image: ${props.src}`)
}

// 计算最终回退样式
const finalFallbackClass = computed(() => {
  const baseClasses = ['avatar-fallback', 'grayscale', 'contrast-125']
  if (props.vintageFilter) {
    baseClasses.push('sepia-[.3]', 'brightness-75')
  }
  return [...baseClasses, props.fallbackClass].join(' ')
})
</script>

<style scoped>
.avatar-container {
  width: 100%;
  height: 100%;
  overflow: hidden;
  position: relative;
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.avatar-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1f2937 0%, #111827 100%);
  border: 2px solid #374151;
}

.fallback-icon {
  font-size: 2rem;
  opacity: 0.6;
}

.fallback-label {
  font-size: 0.75rem;
  color: #6b7280;
  margin-top: 0.5rem;
  text-align: center;
}

/* 复古滤镜效果 */
.vintage .avatar-fallback {
  background: linear-gradient(135deg, #3d3529 0%, #1a1612 100%);
  border-color: #5c4a35;
}
</style>
