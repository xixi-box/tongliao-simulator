<template>
  <div class="president-skill-panel">
    <!-- 总统特权头部 -->
    <div class="privilege-header" :style="{ background: headerGradient }">
      <div class="header-left">
        <img
          v-if="president?.portrait"
          :src="president.portrait"
          :alt="president.name"
          class="president-portrait"
        />
        <div class="header-text">
          <span class="crown">👑</span>
          <span class="title">总统特权</span>
          <span class="president-name" v-if="president">— {{ president.name }}</span>
        </div>
      </div>
    </div>

    <!-- 技能按钮区域 -->
    <div class="skills-container">
      <div
        v-for="skill in skills"
        :key="skill.id"
        class="skill-wrapper"
      >
        <button
          class="skill-btn"
          :class="{
            'on-cooldown': isOnCooldown(skill.id),
            'disabled': !canUseSkill(skill)
          }"
          :style="buttonStyle(skill.id)"
          @click="handleUseSkill(skill)"
          :disabled="!canUseSkill(skill)"
        >
          <span class="skill-icon">⚡</span>
          <span class="skill-name">{{ skill.name }}</span>
          <span v-if="isOnCooldown(skill.id)" class="cooldown-badge">
            {{ getCooldown(skill.id) }}月
          </span>
        </button>

        <!-- 技能说明提示 -->
        <div class="skill-tooltip">
          <div class="tooltip-title">{{ skill.name }}</div>
          <div class="tooltip-desc">{{ skill.description }}</div>
          <div class="tooltip-cost">
            <span class="cost-ap">消耗: {{ skill.cost_ap }} AP</span>
            <span class="cooldown">冷却: {{ skill.cooldown }} 月</span>
          </div>
          <div v-if="skill.condition" class="tooltip-condition">
            条件: {{ formatCondition(skill.condition) }}
          </div>
          <div v-if="isOnCooldown(skill.id)" class="tooltip-cooldown">
            ⏳ 冷却中: 还剩 {{ getCooldown(skill.id) }} 个月
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { usePresidentSkill, isSkillOnCooldown, getSkillCooldown, getPresidentThemeColor } from '../stores/gameStore.js'

const props = defineProps({
  president: {
    type: Object,
    required: true
  },
  skills: {
    type: Array,
    default: () => []
  },
  currentAP: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['skill-used'])

// 获取主题色
const themeColor = computed(() => {
  return getPresidentThemeColor()
})

// 头部渐变背景
const headerGradient = computed(() => {
  const color = themeColor.value || '#8B4513'
  return `linear-gradient(135deg, ${color}dd, ${color}99)`
})

// 按钮样式
const buttonStyle = (skillId) => {
  const color = themeColor.value || '#8B4513'
  if (isOnCooldown(skillId)) {
    return {
      background: '#666',
      borderColor: '#444',
      cursor: 'not-allowed'
    }
  }
  return {
    background: `${color}22`,
    borderColor: color,
    color: '#fff'
  }
}

// 检查技能是否在冷却中
const isOnCooldown = (skillId) => {
  return isSkillOnCooldown(skillId)
}

// 获取冷却时间
const getCooldown = (skillId) => {
  return getSkillCooldown(skillId)
}

// 检查是否可以使用技能
const canUseSkill = (skill) => {
  // 检查AP是否足够
  if (props.currentAP < skill.cost_ap) return false
  // 检查是否在冷却中
  if (isOnCooldown(skill.id)) return false
  return true
}

// 格式化条件显示
const formatCondition = (condition) => {
  const conditionMap = {
    'usRelation > 40': '美关系 > 40',
    'usRelation > 60': '美关系 > 60',
    'treasury < 500': '国库 < 500',
    'treasury < 300': '国库 < 300',
    'civilianAnger > 50': '民众愤怒 > 50',
    'eliteSupport > 60': '权贵支持 > 60'
  }
  return conditionMap[condition] || condition
}

// 使用技能
const handleUseSkill = (skill) => {
  const result = usePresidentSkill(skill.id)
  if (result.success) {
    emit('skill-used', { skill, result })
  } else {
    // 失败提示可以通过其他方式显示
    console.log('技能使用失败:', result.message)
  }
}
</script>

<style scoped>
.president-skill-panel {
  background: rgba(0, 0, 0, 0.6);
  border-radius: 12px;
  margin-bottom: 16px;
  border: 2px solid rgba(255, 215, 0, 0.3);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
}

.privilege-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  color: #fff;
  font-weight: bold;
  border-bottom: 2px solid rgba(255, 255, 255, 0.2);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.president-portrait {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid rgba(255, 215, 0, 0.5);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}

.header-text {
  display: flex;
  align-items: center;
  gap: 8px;
}

.crown {
  font-size: 1.5rem;
  margin-right: 8px;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.title {
  font-size: 1.1rem;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
}

.president-name {
  margin-left: auto;
  font-size: 0.9rem;
  opacity: 0.9;
}

.skills-container {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 16px;
  justify-content: center;
}

.skill-wrapper {
  position: relative;
}

.skill-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 16px;
  border: 2px solid;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 100px;
  position: relative;
}

.skill-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.skill-btn:active:not(:disabled) {
  transform: translateY(0);
}

.skill-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.skill-icon {
  font-size: 1.5rem;
  margin-bottom: 4px;
}

.skill-name {
  font-size: 0.85rem;
  font-weight: bold;
  text-align: center;
}

.cooldown-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #e74c3c;
  color: white;
  font-size: 0.7rem;
  font-weight: bold;
  padding: 2px 6px;
  border-radius: 10px;
  animation: pulse 1s infinite;
}

/* 技能提示框 - 改为右侧显示 */
.skill-tooltip {
  position: absolute;
  top: 50%;
  left: 100%;
  transform: translateY(-50%);
  background: rgba(0, 0, 0, 0.98);
  border: 1px solid rgba(255, 215, 0, 0.5);
  border-radius: 8px;
  padding: 12px;
  width: 220px;
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;
  z-index: 9999;
  margin-left: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.8);
  pointer-events: none;
}

.skill-wrapper:hover .skill-tooltip {
  opacity: 1;
  visibility: visible;
}

.tooltip-title {
  font-weight: bold;
  color: #ffd700;
  margin-bottom: 6px;
  font-size: 0.95rem;
}

.tooltip-desc {
  color: #ddd;
  font-size: 0.8rem;
  line-height: 1.4;
  margin-bottom: 8px;
}

.tooltip-cost {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: #aaa;
  margin-bottom: 4px;
}

.tooltip-condition {
  font-size: 0.75rem;
  color: #4fc3f7;
  margin-top: 4px;
}

.tooltip-cooldown {
  font-size: 0.75rem;
  color: #e74c3c;
  margin-top: 4px;
}

/* 箭头 - 指向左侧 */
.skill-tooltip::after {
  content: '';
  position: absolute;
  right: 100%;
  top: 50%;
  transform: translateY(-50%);
  border: 8px solid transparent;
  border-right-color: rgba(0, 0, 0, 0.98);
}

@media (max-width: 600px) {
  .skills-container {
    flex-direction: column;
    align-items: stretch;
  }

  .skill-btn {
    flex-direction: row;
    justify-content: flex-start;
    gap: 8px;
  }

  .skill-icon {
    margin-bottom: 0;
  }

  /* 移动端：提示框显示在按钮下方 */
  .skill-tooltip {
    top: 100%;
    left: 50%;
    right: auto;
    transform: translateX(-50%);
    margin-left: 0;
    margin-top: 8px;
    width: 200px;
  }

  /* 移动端：箭头指向上方 */
  .skill-tooltip::after {
    right: auto;
    top: auto;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    border: 8px solid transparent;
    border-bottom-color: rgba(0, 0, 0, 0.98);
    border-right-color: transparent;
  }
}
</style>
