<script setup>
import { computed } from 'vue'
import { gameState, usePresidentSkill, isSkillOnCooldown, getSkillCooldown, checkSkillUnlockCondition, hasFlag, isSkillDisabledByAging, getCurrentAge, getHeroSkillStaminaCost } from '../stores/gameStore.js'

const props = defineProps({
  skills: {
    type: Array,
    default: () => []
  },
  currentAP: {
    type: Number,
    default: 0
  },
  currentStamina: {
    type: Number,
    default: null
  },
  isHeroMode: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['skill-used'])

// 解析解锁条件为人类可读文本
function getUnlockHint(skill) {
  // Phase V3: 优先处理 require_stage
  if (skill.require_stage !== undefined) {
    if (gameState.currentStageIndex < skill.require_stage) {
      return `【未觉醒】需要进入下一人生阶段方可使用`
    }
    return null
  }

  if (!skill.unlock_condition || skill.unlock_condition === 'always') {
    return null
  }

  if (skill.lock_desc) {
    return skill.lock_desc
  }

  if (skill.unlock_condition.startsWith('stage >=')) {
    const stage = skill.unlock_condition.match(/\d+/)[0]
    return `【未觉醒】需要达到阶段 ${stage} 才能解锁`
  }

  if (skill.unlock_condition.startsWith('has_flag:')) {
    const flagMatch = skill.unlock_condition.match(/["'](.+)["']/)
    const flag = flagMatch ? flagMatch[1] : '特定条件'
    return `【未觉醒】需要完成「${flag}」后才能觉醒`
  }

  if (skill.unlock_condition.startsWith('obsession >=')) {
    const obsession = skill.unlock_condition.match(/\d+/)[0]
    return `【未觉醒】需要执念达到 ${obsession}% 才能解锁`
  }

  return '【未觉醒】满足特定条件后解锁'
}

// 检查技能是否已解锁
function isUnlocked(skill) {
  // 如果已经在解锁列表中
  if (gameState.unlockedSkills.includes(skill.id)) {
    return true
  }
  // Phase V3: 检查 require_stage
  if (skill.require_stage !== undefined) {
    return gameState.currentStageIndex >= skill.require_stage
  }
  // 如果原本就不需要解锁
  if (skill.unlock_condition === 'always' || skill.is_locked === false) {
    return true
  }
  // 检查解锁条件
  return checkSkillUnlockCondition(skill)
}

// 检查技能是否可用
function isSkillAvailable(skill) {
  // Phase 42: 狠人模式检查体力，国家模式检查AP
  if (props.isHeroMode) {
    const staminaCost = getHeroSkillStaminaCost(skill)
    return isUnlocked(skill) && !isSkillOnCooldown(skill.id) && (props.currentStamina || 0) >= staminaCost && !isSkillDisabledByAging(skill)
  }
  return isUnlocked(skill) && !isSkillOnCooldown(skill.id) && props.currentAP >= skill.cost_ap && !isSkillDisabledByAging(skill)
}

function getDisplayedSkillCost(skill) {
  return props.isHeroMode ? getHeroSkillStaminaCost(skill) : skill.cost_ap
}

// 检查技能是否因衰老被禁用
function checkAgingDisabled(skill) {
  return isSkillDisabledByAging(skill)
}

// 获取衰老禁用文本
function getAgingDisableText(skill) {
  if (!skill.aging_disable) return null
  const age = getCurrentAge()
  return `【衰老禁用】${skill.aging_disable}岁后无法使用（当前${age}岁）`
}

// 检查技能是否因阶段未解锁
function isStageLocked(skill) {
  if (skill.require_stage !== undefined) {
    return gameState.currentStageIndex < skill.require_stage
  }
  return false
}
function getSkillColor(skill) {
  if (!isUnlocked(skill)) {
    return 'gray'
  }
  if (isSkillOnCooldown(skill.id)) {
    return 'blue'
  }
  const currentResource = props.isHeroMode ? (props.currentStamina || 0) : props.currentAP
  if (currentResource < getDisplayedSkillCost(skill)) {
    return 'yellow'
  }
  return 'green'
}

// 使用技能
function onUseSkill(skill) {
  if (!isSkillAvailable(skill)) return

  const result = usePresidentSkill(skill.id)
  if (result.success) {
    emit('skill-used', skill)
  }
}

// 获取冷却文本
function getCooldownText(skillId) {
  const cooldown = getSkillCooldown(skillId)
  return cooldown > 0 ? `冷却: ${cooldown} 回合` : ''
}
</script>

<template>
  <div class="mb-4">
    <h3 class="text-sm font-bold text-amber-400 mb-3 flex items-center gap-2">
      <span>👑</span>
      <span>专属技能</span>
      <span class="text-xs text-gray-500 font-normal">({{ skills.filter(s => isUnlocked(s)).length }}/{{ skills.length }} 已觉醒)</span>
    </h3>

    <div class="space-y-2 max-h-[280px] overflow-y-auto pr-1">
      <div
        v-for="skill in skills"
        :key="skill.id"
        class="relative rounded-lg border transition-all duration-300"
        :class="[
          isUnlocked(skill)
            ? 'bg-gray-800/80 border-gray-600 hover:border-amber-500/50'
            : 'bg-gray-900/50 border-gray-700 opacity-70'
        ]"
      >
        <!-- 锁定遮罩 -->
        <div
          v-if="!isUnlocked(skill)"
          class="absolute inset-0 bg-gray-900/80 rounded-lg flex flex-col items-center justify-center cursor-help z-10"
        >
          <div class="text-3xl mb-1">🔒</div>
          <div class="text-xs text-gray-400 text-center px-2">{{ getUnlockHint(skill) }}</div>
        </div>

        <!-- Phase 38: 衰老禁用遮罩 -->
        <div
          v-else-if="checkAgingDisabled(skill)"
          class="absolute inset-0 bg-red-900/70 rounded-lg flex flex-col items-center justify-center cursor-not-allowed z-10"
        >
          <div class="text-3xl mb-1">👴</div>
          <div class="text-xs text-red-200 text-center px-2">{{ getAgingDisableText(skill) }}</div>
        </div>

        <!-- 技能内容 -->
        <div class="p-3">
          <div class="flex items-start gap-3">
            <!-- 技能图标 -->
            <div
              class="w-10 h-10 rounded-lg flex items-center justify-center text-xl flex-shrink-0"
                :class="[
                  isUnlocked(skill)
                    ? isSkillOnCooldown(skill.id)
                      ? 'bg-blue-900/50 text-blue-300'
                      : (props.isHeroMode ? (props.currentStamina || 0) : props.currentAP) >= getDisplayedSkillCost(skill)
                        ? 'bg-amber-900/50 text-amber-300'
                        : 'bg-yellow-900/50 text-yellow-300'
                  : 'bg-gray-800 text-gray-500'
              ]"
            >
              {{ skill.icon || '✨' }}
            </div>

            <!-- 技能信息 -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1">
                <span class="font-bold text-sm" :class="isUnlocked(skill) ? 'text-amber-200' : 'text-gray-500'">
                  {{ skill.name }}
                </span>
                <span
                  v-if="isSkillOnCooldown(skill.id)"
                  class="text-xs text-blue-300 bg-blue-900/30 px-2 py-0.5 rounded"
                >
                  {{ getCooldownText(skill.id) }}
                </span>
              </div>

              <p class="text-xs text-gray-400 leading-relaxed line-clamp-2">
                {{ skill.description }}
              </p>

              <!-- 消耗和冷却 -->
              <div class="flex items-center gap-3 mt-2 text-xs">
                <!-- Phase 42: 狠人模式显示体力消耗 -->
                <template v-if="props.isHeroMode">
                  <span :class="(props.currentStamina || 0) >= getDisplayedSkillCost(skill) ? 'text-green-400' : 'text-red-400'">
                    💪 {{ getDisplayedSkillCost(skill) }} 体力
                  </span>
                </template>
                <template v-else>
                  <span :class="props.currentAP >= skill.cost_ap ? 'text-green-400' : 'text-red-400'">
                    ⚡ {{ skill.cost_ap }} AP
                  </span>
                </template>
                <span v-if="skill.cooldown" class="text-blue-400">
                  ⏱️ {{ skill.cooldown }} 回合冷却
                </span>
              </div>
            </div>

            <!-- 使用按钮 -->
            <button
              v-if="isUnlocked(skill)"
              @click="onUseSkill(skill)"
              :disabled="!isSkillAvailable(skill)"
              class="px-3 py-1.5 rounded text-xs font-bold transition flex-shrink-0"
              :class="[
                isSkillAvailable(skill)
                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-lg shadow-amber-900/20'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              ]"
            >
              {{ isSkillOnCooldown(skill.id) ? '冷却中' : '使用' }}
            </button>
            <!-- Phase 45: 阶段锁定按钮 -->
            <button
              v-else-if="isStageLocked(skill)"
              disabled
              class="px-3 py-1.5 rounded text-xs font-bold flex-shrink-0 opacity-50 cursor-not-allowed bg-gray-800 text-gray-400 border border-gray-600"
              title="未觉醒：需要推进命运至下一阶段"
            >
              <span class="mr-1">🔒</span>锁定
            </button>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-if="skills.length === 0" class="text-center py-4 text-gray-500 text-sm">
        暂无专属技能
      </div>
    </div>

    <!-- 提示文本 -->
    <div class="mt-3 text-xs text-gray-500 text-center">
      💡 通过事件和阶段推进来觉醒更多技能
    </div>
  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
