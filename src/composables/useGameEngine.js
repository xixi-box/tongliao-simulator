import { ref, computed } from 'vue'
import {
  gameState,
  viewState,
  getCurrentPresident,
  addLog,
  updateStats,
  checkGameOver,
  checkPresidentOverthrow,
  switchPresident,
  resetGame,
  nextTurn,
  showGameOver,
  getPresidentSkills,
  getPresidentThemeColor,
  usePresidentSkill,
  isSkillOnCooldown,
  getSkillCooldown,
  purchaseBlackMarketItem,
  executeEscape,
  checkStateParalysis,
  canCompleteLegendaryEnding,
  completeLegendaryEnding,
  getCurrentLifeStage,
  isInPrologue,
  getCurrentPrologueEvent,
  hasMorePrologueEvents,
  advancePrologueEvent,
  advanceLifeStage,
  getTimeScale,
  getAvailableSkills,
  checkSkillUnlockCondition,
  getCurrentAge,
  getCurrentPortrait,
  getAgePhase,
  getAgingDebuffs,
  hasCondition,
  addCondition,
  removeCondition,
  consumeStamina,
  checkOverwork
} from '../stores/gameStore.js'
import { drawRandomEvent, handleEventChoice, checkChoiceRequire, processUltimatums, checkFixedEvents, getNextFixedEvent } from '../stores/eventEngine.js'
import { showFloatingText } from '../composables/useFloatingText.js'
import { triggerScreenShake } from '../composables/useScreenShake.js'

/**
 * Phase 39: 游戏引擎核心逻辑 Composable
 * 提取所有与 UI 无关的核心游戏逻辑
 */
export function useGameEngine() {
  // ========== 计算属性 ==========
  const currentPresident = computed(() => getCurrentPresident())
  const currentPresidentSkills = computed(() => getPresidentSkills())
  const currentAP = computed(() => gameState.ap)
  const currentYear = computed(() => gameState.year)
  const currentMonth = computed(() => gameState.month)
  const currentAge = computed(() => {
    const birthYear = gameState.scenario?.birth_year
    if (!birthYear) return 0
    return gameState.year - birthYear
  })
  const gameMode = computed(() => gameState.scenario?.mode || 'country')
  const isHeroMode = computed(() => gameMode.value === 'hero')
  const isCountryMode = computed(() => gameMode.value === 'country')
  const currentStamina = computed(() => gameState.stamina) // Phase 42: 体力值

  // ========== 状态 ==========
  const isProcessing = ref(false)
  const lastEventResult = ref(null)

  // ========== 核心游戏循环 ==========

  /**
   * 处理下一回合（支持多倍速）
   * @param {number} months - 推进月数
   * @returns {Promise<Object>} 处理结果
   */
  async function processNextTurn(months = 1) {
    if (isProcessing.value) return { success: false, reason: 'processing' }

    isProcessing.value = true
    let eventTriggered = false
    let eventData = null

    try {
      // 快进模式
      if (months > 1) {
        for (let i = 0; i < months; i++) {
          const result = await processSingleMonth(true)
          if (result.eventTriggered) {
            eventTriggered = true
            eventData = result.eventData
            addLog('⏸️ 快进中断：遭遇历史事件！')
            break
          }
          if (result.gameOver) {
            return { success: false, gameOver: true, reason: result.reason }
          }
        }
      } else {
        // 标准模式
        const result = await processSingleMonth(false)
        eventTriggered = result.eventTriggered
        eventData = result.eventData
      }

      return {
        success: true,
        eventTriggered,
        eventData,
        gameState: { ...gameState }
      }
    } finally {
      isProcessing.value = false
    }
  }

  /**
   * 单月处理
   * @param {boolean} isFastForward - 是否快进模式
   * @returns {Object} 处理结果
   */
  async function processSingleMonth(isFastForward = false) {
    // 检查政变
    const overthrow = checkPresidentOverthrow()
    if (overthrow?.triggered) {
      return { eventTriggered: true, eventData: { type: 'coup', data: overthrow } }
    }

    // 推进回合
    nextTurn(1)

    // 短暂延迟让UI有响应时间
    await new Promise(resolve => setTimeout(resolve, isFastForward ? 10 : 50))

    // Phase 36: 优先检查序章事件（如果在 years 阶段）
    if (isInPrologue()) {
      const prologueEvent = getCurrentPrologueEvent()
      if (prologueEvent) {
        addLog(`📜 序章：${prologueEvent.title}`)
        return {
          eventTriggered: true,
          eventData: { type: 'event', event: prologueEvent }
        }
      }
    }

    // 检查固定时间事件（史实时间轴）
    const fixedEvent = checkFixedEvents()
    if (fixedEvent) {
      addLog(`🏛️ 历史时刻：${fixedEvent.title}`)
      return {
        eventTriggered: true,
        eventData: { type: 'event', event: fixedEvent }
      }
    }

    // 快进模式：只检查史实事件
    if (isFastForward) {
      return { eventTriggered: false }
    }

    // 检查随机事件
    const randomEvent = drawRandomEvent()
    if (randomEvent) {
      return {
        eventTriggered: true,
        eventData: { type: 'event', event: randomEvent }
      }
    }

    // 检查游戏结束
    const gameOver = checkGameOver()
    if (gameOver.isOver) {
      return { gameOver: true, reason: gameOver.reason }
    }

    // Phase 23: 检查国家瘫痪状态
    const paralysis = checkStateParalysis()
    if (paralysis.paralyzed) {
      return {
        eventTriggered: true,
        eventData: { type: 'paralysis', data: paralysis }
      }
    }

    return { eventTriggered: false }
  }

  /**
   * 处理事件选择
   * @param {Object} event - 当前事件
   * @param {Object} choice - 玩家选择
   * @returns {Object} 处理结果
   */
  async function processEventChoice(event, choice) {
    const { canChoose } = checkChoiceRequire(choice)
    if (!canChoose) {
      return { success: false, reason: 'cannot_choose' }
    }

    const result = handleEventChoice(event, choice)

    // 处理总统退场
    if (result?.presidentExit) {
      return {
        success: true,
        result,
        type: 'president_exit',
        exitData: result.presidentExit
      }
    }

    // 处理时间跳跃
    if (result?.timeJump) {
      return {
        success: true,
        result,
        type: 'time_jump',
        jumpData: result.timeJump
      }
    }

    // Phase 37: 处理技能觉醒
    if (result?.skillUnlocked) {
      return {
        success: true,
        result,
        type: 'skill_awaken',
        skill: result.skillUnlocked
      }
    }

    // Phase 36: 处理人生阶段推进
    if (result?.stageAdvanced) {
      return {
        success: true,
        result,
        type: 'stage_advanced'
      }
    }

    return { success: true, result, type: 'normal' }
  }

  /**
   * 使用技能
   * @param {string} skillId - 技能ID
   * @returns {Object} 使用结果
   */
  function processSkillUse(skillId) {
    const result = usePresidentSkill(skillId)
    return result
  }

  /**
   * 触发下一序章事件
   * @returns {Object|null} 事件数据
   */
  function triggerNextPrologue() {
    if (!isInPrologue()) return null

    // Phase 45: 序章阶段优先检查并跳转到下一个 fixed_event
    const nextFixedEvent = getNextFixedEvent()
    if (nextFixedEvent) {
      // 跳到该事件的日期
      const [targetYear, targetMonth] = nextFixedEvent.trigger_date.split('-').map(Number)
      gameState.year = targetYear
      gameState.month = targetMonth
      addLog(`⏳ 岁月流转... ${targetYear}年${targetMonth}月`)
      return { type: 'event', event: nextFixedEvent }
    }

    // 如果没有更多 fixed_events，检查 prologue_events
    const prologueEvent = getCurrentPrologueEvent()
    if (prologueEvent) {
      return { type: 'event', event: prologueEvent }
    }

    // 没有更多序章事件，推进阶段
    if (!hasMorePrologueEvents()) {
      const newStage = advanceLifeStage()
      if (newStage) {
        return { type: 'stage_advanced', stage: newStage }
      }
    }

    return null
  }

  /**
   * 完成传奇结局
   * @returns {Object} 结局结果
   */
  function triggerLegendaryEnding() {
    return completeLegendaryEnding()
  }

  /**
   * 重置游戏
   */
  function restartGame() {
    resetGame()
  }

  /**
   * 返回主页
   */
  function backToHome() {
    viewState.currentView = 'home'
  }

  // ========== 导出 ==========
  return {
    // 状态
    gameState,
    viewState,
    isProcessing,
    lastEventResult,

    // 计算属性
    currentPresident,
    currentPresidentSkills,
    currentAP,
    currentStamina, // Phase 42
    currentYear,
    currentMonth,
    currentAge,
    gameMode,
    isHeroMode,
    isCountryMode,

    // 核心方法
    processNextTurn,
    processEventChoice,
    processSkillUse,
    triggerNextPrologue,
    triggerLegendaryEnding,
    restartGame,
    backToHome,

    // 工具方法
    addLog,
    showFloatingText,
    triggerScreenShake,
    showGameOver,

    // Phase 36+ 特性
    isInPrologue,
    getCurrentLifeStage,
    hasMorePrologueEvents,
    advancePrologueEvent,
    advanceLifeStage,
    getTimeScale,

    // Phase 37+ 特性
    getAvailableSkills,
    checkSkillUnlockCondition,
    isSkillOnCooldown,
    getSkillCooldown,

    // Phase 38+ 特性
    getCurrentAge,
    getCurrentPortrait,
    getAgePhase,
    getAgingDebuffs,

    // Phase 42+ 特性: 体力与状态系统
    hasCondition,
    addCondition,
    removeCondition,
    consumeStamina,
    checkOverwork,

    // 其他
    purchaseBlackMarketItem,
    executeEscape,
    canCompleteLegendaryEnding,
    checkStateParalysis,
    checkChoiceRequire
  }
}
