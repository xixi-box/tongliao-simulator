import {
  gameState,
  getCurrentPresident,
  addLog,
  updateStats,
  showGameOver,
  setProcessUltimatums,
  hasInventoryItem,
  hasCompanion,
  removeItemFromInventory,
  processCrisisChoice,
  advanceLifeStage,
  unlockSkill,
  setFlag
} from './gameStore.js'

// 安全的条件解析 - 不使用 eval 或 new Function
export function checkCondition(conditionStr) {
  if (!conditionStr) return true

  const president = getCurrentPresident()
  const state = gameState

  // 构建安全的变量映射表
  const variables = {
    'president.id': president?.id || '',
    'president.tags': president?.tags || [],
    tags: state.scenario?.tags || [],
    mode: state.scenario?.mode || 'country',
    year: state.year,
    month: state.month,
    currentStageIndex: state.currentStageIndex,
    stage: state.currentStageIndex + 1,
    obsessionProgress: state.obsession ? Math.round((state.obsession.current / state.obsession.max) * 100) : 0,
    obsessionStage: getCurrentObsessionStageName(),
    obsessionStageIndex: getCurrentObsessionStageIndex(),
    companions: (state.companions || []).map(companion => companion.id),
    companionCount: state.companions?.length || 0,
    inventoryItems: (state.inventory || []).map(item => item.id)
  }

  Object.entries(state).forEach(([key, value]) => {
    if (['number', 'string', 'boolean'].includes(typeof value)) {
      variables[key] = value
    }
  })

  Object.entries(state.flags || {}).forEach(([key, value]) => {
    variables[`flags.${key}`] = value
  })

  try {
    // 使用安全的解析器替代 new Function
    return parseCondition(conditionStr, variables)
  } catch (e) {
    console.error('条件解析错误:', conditionStr, e)
    return false
  }
}

/**
 * 安全解析条件字符串
 * 支持: ==, !=, >, <, >=, <=, &&, ||, !, in, contains
 * 示例: "treasury >= 500", "president.id == 'doe'", "tags contains '凡士通橡胶农场'"
 */
function parseCondition(conditionStr, variables) {
  // 去除多余空格
  const cleanCondition = conditionStr.trim()

  // 处理括号分组 (递归)
  if (cleanCondition.startsWith('(') && cleanCondition.endsWith(')')) {
    return parseCondition(cleanCondition.slice(1, -1), variables)
  }

  // 处理逻辑 OR (||)
  const orParts = splitByOperator(cleanCondition, '||')
  if (orParts.length > 1) {
    return orParts.some(part => parseCondition(part.trim(), variables))
  }

  // 处理逻辑 AND (&&)
  const andParts = splitByOperator(cleanCondition, '&&')
  if (andParts.length > 1) {
    return andParts.every(part => parseCondition(part.trim(), variables))
  }

  // 处理逻辑 NOT (!)
  if (cleanCondition.startsWith('!')) {
    return !parseCondition(cleanCondition.slice(1).trim(), variables)
  }

  // 处理比较操作符
  return evaluateComparison(cleanCondition, variables)
}

function getCurrentObsessionStageName() {
  const obsession = gameState.obsession
  if (!obsession?.stages?.length) return ''

  const progress = obsession.max > 0 ? (obsession.current / obsession.max) * 100 : 0
  let currentStage = obsession.stages[0]

  obsession.stages.forEach(stage => {
    if (progress >= (stage.min_percent ?? 0)) {
      currentStage = stage
    }
  })

  return currentStage?.name || ''
}

function getCurrentObsessionStageIndex() {
  const obsession = gameState.obsession
  if (!obsession?.stages?.length) return -1

  const currentStageName = getCurrentObsessionStageName()
  return obsession.stages.findIndex(stage => stage.name === currentStageName)
}

/**
 * 按操作符分割条件字符串（考虑括号嵌套）
 */
function splitByOperator(str, operator) {
  const parts = []
  let depth = 0
  let current = ''
  let i = 0

  while (i < str.length) {
    if (str[i] === '(') depth++
    else if (str[i] === ')') depth--
    else if (depth === 0) {
      // 检查是否匹配操作符
      if (str.substr(i, operator.length) === operator) {
        parts.push(current.trim())
        current = ''
        i += operator.length
        continue
      }
    }
    current += str[i]
    i++
  }

  if (current.trim()) {
    parts.push(current.trim())
  }

  return parts
}

/**
 * 评估比较表达式
 */
function evaluateComparison(expr, variables) {
  const wordOpMatch = expr.match(/^(.+?)\s+(contains|in)\s+(.+)$/)
  const compareMatch = expr.match(/^(.+?)\s*(>=|<=|==|!=|>|<)\s*(.+)$/)
  const match = wordOpMatch || compareMatch

  if (match) {
    const [, leftSide, op, rightSide] = match
    const leftValue = getValue(leftSide, variables)
    const rightValue = getValue(rightSide, variables)

    switch (op) {
      case '>=': return leftValue >= rightValue
      case '<=': return leftValue <= rightValue
      case '==': return leftValue == rightValue
      case '!=': return leftValue != rightValue
      case '>': return leftValue > rightValue
      case '<': return leftValue < rightValue
      case 'contains':
        if (Array.isArray(leftValue)) {
          return leftValue.includes(rightValue)
        }
        if (typeof leftValue === 'string') {
          return leftValue.includes(rightValue)
        }
        return false
      case 'in':
        if (Array.isArray(rightValue)) {
          return rightValue.includes(leftValue)
        }
        return false
      default: return false
    }
  }

  // 如果没有找到操作符，可能是布尔值或变量
  return Boolean(getValue(expr, variables))
}

/**
 * 获取值（从变量表或解析字面量）
 */
function getValue(token, variables) {
  token = token.trim()

  // 空值
  if (!token) return undefined

  // 带引号的字符串
  if ((token.startsWith('"') && token.endsWith('"')) ||
      (token.startsWith("'") && token.endsWith("'"))) {
    return token.slice(1, -1)
  }

  // 数字
  if (/^-?\d+(\.\d+)?$/.test(token)) {
    return parseFloat(token)
  }

  // 布尔值
  if (token === 'true') return true
  if (token === 'false') return false

  // null/undefined
  if (token === 'null') return null
  if (token === 'undefined') return undefined

  // 数组字面量 [...]
  if (token.startsWith('[') && token.endsWith(']')) {
    try {
      return JSON.parse(token)
    } catch {
      return []
    }
  }

  // 从变量表查找
  if (variables.hasOwnProperty(token)) {
    return variables[token]
  }

  // 未知变量，返回原字符串
  return token
}

// 检查选项是否可用
export function checkChoiceRequire(choice) {
  // Phase 34: 检查物品需求
  if (choice.require_item) {
    if (!hasInventoryItem(choice.require_item)) {
      return { canChoose: false, reason: `需要物品: ${choice.require_item}` }
    }
  }

  if (choice.require_companion) {
    if (!hasCompanion(choice.require_companion)) {
      return { canChoose: false, reason: `需要羁绊: ${choice.require_companion}` }
    }
  }

  if (!choice.require) return { canChoose: true }

  const canChoose = checkCondition(choice.require)
  let reason = ''

  if (!canChoose) {
    // 解析失败原因
    if (choice.require.includes('treasury')) {
      const match = choice.require.match(/treasury\s*>=?\s*(\d+)/)
      if (match) {
        reason = `资金不足(需要${match[1]})`
      }
    } else if (choice.require.includes('militaryLoyalty')) {
      reason = '军队不支持'
    } else if (choice.require.includes('eliteSupport')) {
      reason = '权贵不支持'
    } else {
      reason = '条件不满足'
    }
  }

  return { canChoose, reason }
}

// 获取可用事件列表
export function getAvailableEvents() {
  const allEvents = gameState.scenario.random_events || []
  return allEvents.filter(event => {
    // 检查基本条件
    if (!checkCondition(event.conditions)) return false
    if (event.require_item && !hasInventoryItem(event.require_item)) return false
    if (event.require_companion && !hasCompanion(event.require_companion)) return false
    // 检查是否是已激活的勒索事件
    if (event.is_ultimatum && gameState.activeUltimatums.some(u => u.id === event.id)) {
      return false
    }
    return true
  })
}

// 获取可用勒索事件
export function getAvailableUltimatums() {
  const allEvents = gameState.scenario.random_events || []
  return allEvents.filter(event => {
    if (!event.is_ultimatum) return false
    if (gameState.activeUltimatums.some(u => u.id === event.id)) return false
    if (event.require_item && !hasInventoryItem(event.require_item)) return false
    if (event.require_companion && !hasCompanion(event.require_companion)) return false
    return checkCondition(event.conditions)
  })
}

// 激活勒索事件
export function activateUltimatum(eventId) {
  const allEvents = gameState.scenario.random_events || []
  const event = allEvents.find(e => e.id === eventId)
  if (!event || !event.is_ultimatum) return false

  gameState.activeUltimatums.push({
    id: eventId,
    deadline: event.deadline,
    requirement: event.requirement,
    failure_effect: event.failure_effect,
    failure_log: event.failure_log
  })

  addLog(`🚨 危机爆发！【${event.title}】倒计时 ${event.deadline} 个月！`)
  return true
}

// 处理勒索倒计时
export function processUltimatums() {
  if (gameState.activeUltimatums.length === 0) return

  const allEvents = gameState.scenario.random_events || []
  const completedUltimatums = []

  gameState.activeUltimatums.forEach(ultimatum => {
    // 倒计时减1
    ultimatum.deadline--

    const event = allEvents.find(e => e.id === ultimatum.id)

    if (ultimatum.deadline <= 0) {
      // 时间到，检查条件
      const conditionMet = checkCondition(ultimatum.requirement)

      if (conditionMet) {
        // 条件满足，危机解除（自动选择第一个选项的效果）
        const firstChoice = event.choices[0]
        if (firstChoice && firstChoice.effects) {
          updateStats(firstChoice.effects)
          addLog(`✅ 【${event.title}】危机解除！${firstChoice.log}`)
        }
      } else {
        // 条件不满足，触发失败惩罚
        if (ultimatum.failure_effect) {
          updateStats(ultimatum.failure_effect)
        }
        addLog(`💀 ${ultimatum.failure_log}`)

        // 检查是否直接游戏结束
        if (ultimatum.failure_effect?.militaryLoyalty <= -100 ||
            ultimatum.failure_effect?.eliteSupport <= -100) {
          setTimeout(() => showGameOver('危机处理失败，政权崩溃！'), 100)
        }
      }

      completedUltimatums.push(ultimatum.id)
    } else {
      // 还在倒计时中，提示剩余时间
      addLog(`⏰ 【${event.title}】倒计时：还剩 ${ultimatum.deadline} 个月！`)
    }
  })

  // 移除已完成的危机
  gameState.activeUltimatums = gameState.activeUltimatums.filter(
    u => !completedUltimatums.includes(u.id)
  )
}

// 手动处理勒索事件选择
export function handleUltimatumChoice(event, choice) {
  // 检查条件
  const { canChoose } = checkChoiceRequire(choice)
  if (!canChoose) return { success: false }

  // 应用效果（过滤特殊字段）
  if (choice.effects) {
    const statEffects = { ...choice.effects }
    // 删除特殊字段，不传递给 updateStats
    delete statEffects.trigger_exit
    delete statEffects.next_president
    delete statEffects.time_jump
    updateStats(statEffects)
  }

  // 处理时间跳跃
  let timeJumpData = null
  if (choice.time_jump) {
    timeJumpData = {
      year: choice.time_jump.year,
      month: choice.time_jump.month,
      text: choice.time_jump.text || '历史的车轮滚滚向前...'
    }
  }

  // 添加日志
  if (choice.log) {
    addLog(choice.log)
  }

  // 处理总统退场 (勒索事件)
  let presidentExitData = null
  if (choice.effects && choice.effects.trigger_exit) {
    const exitType = choice.effects.trigger_exit
    const canEscape = exitType === 'assassination' && gameState.swissBank >= 800

    presidentExitData = {
      exitType: exitType,
      nextPresidentId: choice.effects.next_president || null,
      canEscape: canEscape, // Phase 20: 逃亡选项
      escapeCost: canEscape ? 800 : 0
    }
    addLog(`👑 总统退场：${exitType}`)
    if (canEscape) {
      addLog('💼 你的瑞士银行存款足够买通逃亡路线！')
    }
  }

  // 从活跃危机中移除
  const index = gameState.activeUltimatums.findIndex(u => u.id === event.id)
  if (index > -1) {
    gameState.activeUltimatums.splice(index, 1)
    addLog(`✅ 【${event.title}】危机解决！`)
  }

  return { success: true, timeJump: timeJumpData, presidentExit: presidentExitData }
}

// 检查固定时间事件（史实时间轴）
export function checkFixedEvents() {
  if (!gameState.scenario) {
    console.error('checkFixedEvents: scenario 未加载')
    return null
  }
  const allFixedEvents = gameState.scenario.fixed_events || []
  const currentDateStr = `${gameState.year}-${gameState.month}`

  // 漏洞 #1 修复：检查被跳过的固定事件，避免重复触发
  const skippedEvents = gameState.skippedFixedEvents || []

  // 查找匹配的固定事件
  const triggeredEvent = allFixedEvents.find(event => {
    if (!event.trigger_date) return false
    // 检查日期匹配
    if (event.trigger_date !== currentDateStr) return false
    // 检查是否已被跳过
    if (skippedEvents.includes(event.id)) return false
    if (event.require_item && !hasInventoryItem(event.require_item)) return false
    if (event.require_companion && !hasCompanion(event.require_companion)) return false
    if (!checkCondition(event.conditions)) return false
    return true
  })

  return triggeredEvent || null
}

// 获取下一个固定事件（用于序章推进命运）
export function getNextFixedEvent() {
  if (!gameState.scenario) return null

  const allFixedEvents = gameState.scenario.fixed_events || []
  const skippedEvents = gameState.skippedFixedEvents || []

  // 过滤出未来的事件，并按日期排序
  const futureEvents = allFixedEvents
    .filter(event => {
      if (!event.trigger_date) return false
      if (skippedEvents.includes(event.id)) return false
      if (event.require_item && !hasInventoryItem(event.require_item)) return false
      if (event.require_companion && !hasCompanion(event.require_companion)) return false
      if (!checkCondition(event.conditions)) return false
      const [eventYear, eventMonth] = event.trigger_date.split('-').map(Number)
      const currentYear = gameState.year
      const currentMonth = gameState.month
      // 只返回未来的事件
      return eventYear > currentYear || (eventYear === currentYear && eventMonth > currentMonth)
    })
    .sort((a, b) => {
      const [yearA, monthA] = a.trigger_date.split('-').map(Number)
      const [yearB, monthB] = b.trigger_date.split('-').map(Number)
      if (yearA !== yearB) return yearA - yearB
      return monthA - monthB
    })

  return futureEvents[0] || null
}

// 随机抽取一个事件
export function drawRandomEvent() {
  if (!gameState.scenario) {
    console.error('drawRandomEvent: scenario 未加载')
    return null
  }

  // 先检查是否有可激活的勒索事件（优先级高）
  const availableUltimatums = getAvailableUltimatums()
  if (availableUltimatums.length > 0 && Math.random() < 0.3) {
    // 30% 概率触发勒索事件
    const randomIndex = Math.floor(Math.random() * availableUltimatums.length)
    return availableUltimatums[randomIndex]
  }

  // 普通事件
  const available = getAvailableEvents()
  if (available.length === 0) return null
  return available[Math.floor(Math.random() * available.length)]
}

// 处理事件选择
export function handleEventChoice(event, choice) {
  // Phase 34: 如果是危机事件，使用特殊处理
  if (event.is_crisis) {
    return processCrisisChoice(choice)
  }

  // 如果是勒索事件且已经在活跃列表中，使用特殊处理
  if (event.is_ultimatum && gameState.activeUltimatums.some(u => u.id === event.id)) {
    return handleUltimatumChoice(event, choice)
  }

  // 如果是新触发的勒索事件，先激活它
  if (event.is_ultimatum) {
    activateUltimatum(event.id)
  }

  // 检查条件
  const { canChoose } = checkChoiceRequire(choice)
  if (!canChoose) return { success: false }

  // Phase 34: 处理移除物品（非危机事件也可以使用）
  if (choice.effects?.remove_item) {
    const itemId = choice.effects.remove_item
    const item = gameState.inventory.find(i => i.id === itemId)
    if (item) {
      removeItemFromInventory(itemId)
      addLog(`🎒 使用了物品: ${item.name}`)
    }
  }

  // Phase 43: 提取 next_event（如果有）
  const nextEventId = choice.effects?.next_event || null

  // 应用效果（过滤特殊字段）
  if (choice.effects) {
    const statEffects = { ...choice.effects }
    // 删除特殊字段，不传递给 updateStats
    delete statEffects.trigger_exit
    delete statEffects.next_president
    delete statEffects.time_jump
    delete statEffects.remove_item
    delete statEffects.next_event
    updateStats(statEffects)
  }

  // 处理时间跳跃
  let timeJumpData = null
  if (choice.time_jump) {
    timeJumpData = {
      year: choice.time_jump.year,
      month: choice.time_jump.month,
      text: choice.time_jump.text || '历史的车轮滚滚向前...'
    }
    // 执行时间跳跃（这里只返回信息，实际跳跃在 Vue 组件中处理以获得更好的用户体验）
  }

  // 添加日志
  if (choice.log) {
    addLog(choice.log)
  }

  // 处理总统退场 (普通事件)
  let presidentExitData = null
  if (choice.effects && choice.effects.trigger_exit) {
    const exitType = choice.effects.trigger_exit
    const canEscape = exitType === 'assassination' && gameState.swissBank >= 800

    presidentExitData = {
      exitType: exitType,
      nextPresidentId: choice.effects.next_president || null,
      canEscape: canEscape, // Phase 20: 逃亡选项
      escapeCost: canEscape ? 800 : 0
    }
    addLog(`👑 总统退场：${exitType}`)
    if (canEscape) {
      addLog('💼 你的瑞士银行存款足够买通逃亡路线！')
    }
  }

  // Phase 36: 处理推进人生阶段
  let stageAdvanced = false
  if (choice.effects && (choice.effects.advance_stage || choice.effects.stage_up)) {
    const newStage = advanceLifeStage()
    if (newStage) {
      stageAdvanced = true
      addLog(`🎭 人生阶段推进：进入「${newStage.name}」`)
    }
  }

  // Phase 37: 处理解锁技能
  let skillUnlocked = null
  if (choice.effects && choice.effects.unlock_skill) {
    const skillId = choice.effects.unlock_skill
    const unlockedSkill = unlockSkill(skillId)
    if (unlockedSkill) {
      skillUnlocked = unlockedSkill
    }
  }

  // Phase 37: 处理设置标志
  if (choice.effects && choice.effects.set_flag) {
    setFlag(choice.effects.set_flag, true)
  }

  return { success: true, timeJump: timeJumpData, presidentExit: presidentExitData, stageAdvanced, skillUnlocked, nextEvent: nextEventId }
}

// 注册 processUltimatums 到 gameStore
setProcessUltimatums(processUltimatums)
