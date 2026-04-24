import { reactive } from 'vue'
import { normalizeScenarioData } from '../utils/scenarioNormalizer.js'
import { createMinisterFromTemplate, getMinisterPoolTarget } from '../utils/ministers.js'

// 前向声明（避免循环依赖）
let processUltimatumsFunc = null
let checkDailyNewsFunc = null

export function setProcessUltimatums(func) {
  processUltimatumsFunc = func
}

export function setCheckDailyNews(func) {
  checkDailyNewsFunc = func
}

// 游戏视图状态
export const viewState = reactive({
  currentView: 'home', // 'home', 'playing', 'gameover'
  selectedScenario: null,
  mapMode: null
})

// 游戏核心状态
export const gameState = reactive({
  // 时间
  year: 1971,
  month: 7,

  // 行动力
  ap: 2,

  // 核心属性
  treasury: 1000,
  swissBank: 100,

  // 三方忠诚/怨气 (0-100)
  militaryLoyalty: 60,
  eliteSupport: 90,
  civilianAnger: 60,

  // 外部好感 (0-100)
  usRelation: 85,
  suRelation: 10,

  // Phase 44: 特色属性
  abstractness: 10,

  // Phase 34: 英雄模式专属 - 死神注视度（危险等级）
  dangerLevel: 0,

  // Phase 35: 英雄模式专属 - 执念/宿命系统
  obsession: null,

  // Phase 36: 英雄模式专属 - 人生阶段系统
  currentStageIndex: 0,
  prologueEventIndex: 0,  // 当前序章事件索引

  // Phase 37: 英雄模式专属 - 技能解锁与标志
  unlockedSkills: [],  // 已解锁的技能ID列表
  flags: {},  // 游戏标志 { flagName: true }

  // Phase 42: 英雄模式专属 - 体力与状态系统
  stamina: 100,  // 体力值 (0-100)，替代AP
  conditions: [], // 个人状态数组 ['健康', '生病', '负伤', '极度亢奋']等
  overworkWarning: false, // 过劳警告标记

  // 海牙法庭相关（隐藏属性）
  hagueWanted: 0,
  bloodDiamondTriggered: false,

  // 世界局势影响（全局修正器）
  suRelationLocked: false,      // 苏修关系是否锁定（冷战结束后）
  treasuryMultiplier: 1,        // 国库收入倍率
  treasuryMultiplierMonths: 0,  // 倍率剩余月数

  // 当前总统
  currentPresidentId: 'tolbert',

  // 游戏日志
  logs: [],

  // 游戏剧本数据（动态加载，默认为 null）
  scenario: null,

  // 游戏结束信息
  gameOverInfo: null,

  // 内阁系统
  cabinet: {
    defense: null,    // 国防部长
    economy: null,    // 经济部长
    foreign: null     // 外交部长
  },

  // 可用人才池
  ministersPool: [],
  ministerTemplates: [],
  ministerPoolTarget: 5,
  ministerGenerationCount: 0,

  // 生效中的政策
  activePolicies: [],

  // Phase 33: 英雄模式专属 - 行囊与随从系统
  inventory: [],  // [{ id, name, icon, type, passive, desc, acquiredAt }]
  companions: [], // [{ id, name, icon, desc, portrait }]

  // 总统技能冷却状态
  skillCooldowns: {},  // { skillId: turnsRemaining }

  // 活跃危机/勒索列表
  activeUltimatums: [],

  // 漏洞 #3 修复：待触发的延迟事件队列
  pendingEvents: [],

  // 漏洞 #1 修复：被跳过的固定事件记录
  skippedFixedEvents: [],

  // 漏洞 #5 修复：强制触发的固定事件
  forcedFixedEvents: []
})

// 获取当前总统
export function getCurrentPresident() {
  if (!gameState.scenario?.presidents) return null
  return gameState.scenario.presidents.find(p => p.id === gameState.currentPresidentId)
}

// 添加日志
export function addLog(message) {
  const timeStr = `${gameState.year}年${gameState.month}月`
  gameState.logs.unshift(`[${timeStr}] ${message}`)
  if (gameState.logs.length > 50) {
    gameState.logs.pop()
  }
}

// 获取当前游戏模式 ('country' | 'hero')
export function getGameMode() {
  return gameState.scenario?.mode || 'country'
}

// ==================== Phase 36: 人生阶段系统 ====================

/**
 * 获取当前人生阶段
 * @returns {Object|null} 当前阶段配置
 */
export function getCurrentLifeStage() {
  const stages = gameState.scenario?.life_stages
  if (!stages || stages.length === 0) return null
  return stages[gameState.currentStageIndex] || null
}

/**
 * 获取当前时间尺度 ('years' | 'months')
 * @returns {string}
 */
export function getTimeScale() {
  const stage = getCurrentLifeStage()
  return stage?.time_scale || 'months'
}

/**
 * 检查是否在序章阶段（time_scale === 'years'）
 * @returns {boolean}
 */
export function isInPrologue() {
  return getTimeScale() === 'years'
}

/**
 * 获取当前序章事件
 * @returns {Object|null}
 */
export function getCurrentPrologueEvent() {
  if (!isInPrologue()) return null
  const stage = getCurrentLifeStage()
  const eventIds = stage?.auto_trigger_events
  if (!eventIds || eventIds.length === 0) return null

  const currentEventId = eventIds[gameState.prologueEventIndex]
  if (!currentEventId) return null

  const events = gameState.scenario?.prologue_events
  if (!events) return null

  return events.find(e => e.id === currentEventId) || null
}

/**
 * 检查是否还有更多序章事件
 * @returns {boolean}
 */
export function hasMorePrologueEvents() {
  if (!isInPrologue()) return false
  const stage = getCurrentLifeStage()
  const eventIds = stage?.auto_trigger_events
  if (!eventIds) return false
  return gameState.prologueEventIndex < eventIds.length
}

/**
 * 推进到下一个序章事件
 * @returns {Object|null} 下一个事件
 */
export function advancePrologueEvent() {
  if (!hasMorePrologueEvents()) return null
  gameState.prologueEventIndex++
  return getCurrentPrologueEvent()
}

/**
 * 推进到下一个人生阶段
 * @returns {Object|null} 新阶段
 */
export function advanceLifeStage() {
  const stages = gameState.scenario?.life_stages
  if (!stages || gameState.currentStageIndex >= stages.length - 1) return null

  gameState.currentStageIndex++
  gameState.prologueEventIndex = 0  // 重置序章事件索引

  const newStage = stages[gameState.currentStageIndex]

  // 更新游戏时间到新区间的开始
  if (newStage.start_year) {
    gameState.year = newStage.start_year
  }
  if (newStage.start_month) {
    gameState.month = newStage.start_month
  }

  // 添加日志
  addLog(`【人生转折】进入新阶段：${newStage.name}`)

  // Phase 37: 阶段推进后检查新技能解锁
  checkAndUnlockNewSkills()

  return newStage
}

// 获取 stats_mapping（支持动态属性映射 - Phase 30）
export function getStatsMapping() {
  return gameState.scenario?.stats_mapping || null
}

// 获取属性显示名称（支持动态映射）
export function getStatDisplayName(key) {
  const mapping = getStatsMapping()
  if (mapping) {
    // 在 stats_mapping 中查找对应的 key
    for (const [_, config] of Object.entries(mapping)) {
      if (config.key === key) {
        return config.name
      }
    }
  }
  // 默认映射
  const defaultNames = {
    treasury: '国库',
    swissBank: '瑞士银行',
    militaryLoyalty: '军队忠诚',
    eliteSupport: '权贵支持',
    civilianAnger: '平民怨气',
    usRelation: '美关系',
    suRelation: '苏关系',
    abstractness: '抽象度'
  }
  return defaultNames[key] || key
}

// 获取属性图标（支持动态映射 - Phase 30）
export function getStatIcon(key) {
  const mapping = getStatsMapping()
  if (mapping) {
    for (const [_, config] of Object.entries(mapping)) {
      if (config.key === key) {
        return config.icon || '📊'
      }
    }
  }
  // 默认图标
  const defaultIcons = {
    treasury: '💰',
    swissBank: '🏦',
    militaryLoyalty: '🎖️',
    eliteSupport: '🍷',
    civilianAnger: '🔥',
    usRelation: '🦅',
    suRelation: '☭',
    abstractness: '🎭'
  }
  return defaultIcons[key] || '📊'
}

// 获取状态条配置（颜色、反转等）
export function getStatBarConfig(key) {
  const mapping = getStatsMapping()
  if (mapping) {
    for (const [_, config] of Object.entries(mapping)) {
      if (config.key === key) {
        return {
          reverseColor: config.reverse_color || false,
          isCurrency: config.is_currency || false,
          description: config.description || ''
        }
      }
    }
  }
  return { reverseColor: false, isCurrency: false, description: '' }
}

// 更新属性值（支持动态映射 - Phase 30）
export function updateStats(effects) {
  Object.entries(effects).forEach(([key, value]) => {
    // Phase 33: 处理添加物品
    if (key === 'add_item' && value) {
      addItemToInventory(value)
      return
    }

    if (key === 'add_companion' && value) {
      addCompanion(value)
      return
    }

    if (key === 'remove_companion' && value) {
      removeCompanion(value)
      return
    }

    // Phase 37: 处理设置标志
    if (key === 'set_flag' && value) {
      setFlag(value, true)
      return
    }

    // Phase 37: 处理解锁技能
    if (key === 'unlock_skill' && value) {
      unlockSkill(value)
      return
    }
    if (key === 'obsession' && gameState.obsession) {
      applyObsessionDelta(value)
      return
    }

    // Phase 36: 处理推进人生阶段（在事件处理后会调用 advanceLifeStage）
    if (key === 'advance_stage') {
      // 这个效果在事件处理后被识别，由事件引擎调用 advanceLifeStage
      return
    }

    // 如果苏联已解体，忽略对苏关系的修改
    if (key === 'suRelation' && gameState.suRelationLocked) {
      return
    }
    if (gameState[key] !== undefined && typeof gameState[key] === 'number') {
      gameState[key] += value

      // 动态确定需要限制范围的属性（通常是0-100的状态值）
      const statKeys = ['militaryLoyalty', 'eliteSupport', 'civilianAnger', 'usRelation', 'suRelation']
      // 从 stats_mapping 中提取所有 key
      const mapping = getStatsMapping()
      if (mapping) {
        Object.values(mapping).forEach(config => {
          if (!statKeys.includes(config.key)) {
            statKeys.push(config.key)
          }
        })
      }

      if (statKeys.includes(key)) {
        gameState[key] = Math.max(0, Math.min(100, gameState[key]))
      }
    }
  })
}

// 检查游戏结束（Phase 23：移除旧致死判定，只保留国库破产；Phase 30：支持动态游戏结束条件）
export function checkGameOver() {
  const mode = getGameMode()
  const statsMapping = getStatsMapping()

  // Phase 30: 狠人模式特殊判定
  if (mode === 'hero' && statsMapping) {
    // 诺顿一世：市民认可度低于30被关进精神病院
    const recognitionKey = statsMapping.stat_1?.key || 'civilianAnger'
    const recognition = gameState[recognitionKey]
    const reverseColor = statsMapping.stat_1?.reverse_color || false

    // 如果 reverse_color 为 true，越高越好，所以低于30失败
    if (reverseColor && recognition < 30) {
      return { isOver: true, reason: '市民认可度太低，你被当成疯子关进了精神病院！' }
    }
    // 如果没有 reverse_color，越低越好，所以高于95失败
    if (!reverseColor && recognition > 95) {
      return { isOver: true, reason: '市民怨气爆发，你被愤怒的群众赶下了台！' }
    }
  }

  // Phase 23: 移除 V1 版本的致死判定，现在由 fixed_events 控制总统更替
  // 只保留国库破产判定
  if (gameState.treasury < -500) {
    return { isOver: true, reason: '国库破产，国家陷入混乱！' }
  }
  return { isOver: false }
}

// 检查国家/个人瘫痪状态（Phase 30：支持动态映射）
export function checkStateParalysis() {
  const mode = getGameMode()
  const statsMapping = getStatsMapping()

  let isParalyzed = false
  let reasonKey = ''
  let reasonMessage = ''

  if (mode === 'hero' && statsMapping) {
    // 狠人模式：根据 stat_1 和 stat_2 判定
    const stat1Key = statsMapping.stat_1?.key || 'civilianAnger'
    const stat2Key = statsMapping.stat_2?.key || 'militaryLoyalty'
    const stat1Reverse = statsMapping.stat_1?.reverse_color || false
    const stat2Reverse = statsMapping.stat_2?.reverse_color || false

    const stat1Value = gameState[stat1Key]
    const stat2Value = gameState[stat2Key]

    // stat_1: 如果没有 reverse，>95 是坏事；如果有 reverse，<5 是坏事
    if ((!stat1Reverse && stat1Value >= 95) || (stat1Reverse && stat1Value <= 5)) {
      isParalyzed = true
      reasonKey = stat1Key
      const stat1Name = statsMapping.stat_1?.name || '核心状态'
      reasonMessage = `⚠️ ${stat1Name}崩溃！你陷入了彻底的绝望和混乱！`
    }

    // stat_2: 如果没有 reverse，<5 是坏事；如果有 reverse，>95 是坏事（妄想过度）
    if ((!stat2Reverse && stat2Value <= 5) || (stat2Reverse && stat2Value >= 95)) {
      isParalyzed = true
      reasonKey = stat2Key
      const stat2Name = statsMapping.stat_2?.name || '精神状态'
      reasonMessage = `⚠️ ${stat2Name}崩溃！你完全失去了自我！`
    }
  } else {
    // 国家模式：原有逻辑
    isParalyzed = gameState.civilianAnger >= 95 || gameState.militaryLoyalty <= 5
    reasonKey = gameState.civilianAnger >= 95 ? 'civilianAnger' : 'militaryLoyalty'
    reasonMessage = gameState.civilianAnger >= 95
      ? '⚠️ 国家处于无政府瘫痪状态！暴民控制了街道！'
      : '⚠️ 国家处于无政府瘫痪状态！军队拒绝听从命令！'
  }

  if (isParalyzed) {
    return {
      paralyzed: true,
      reason: reasonKey,
      message: reasonMessage
    }
  }

  return { paralyzed: false }
}

/**
 * Phase 35: 获取执念进度百分比
 * @returns {number} 0-100 的进度百分比
 */
export function getObsessionProgress() {
  if (!gameState.obsession) return 0
  return Math.min(100, Math.max(0, (gameState.obsession.current / gameState.obsession.max) * 100))
}

function cloneStructuredData(data) {
  return data ? JSON.parse(JSON.stringify(data)) : data
}

function createDefaultObsessionStages() {
  return [
    {
      id: 'probing',
      name: '试探期',
      min_percent: 0,
      description: '你还在试探这条路是否值得赌上自己。'
    },
    {
      id: 'obsessed',
      name: '沉迷期',
      min_percent: 25,
      description: '你开始享受扮演这个传说，退路正在消失。'
    },
    {
      id: 'paranoid',
      name: '偏执期',
      min_percent: 55,
      description: '你越来越像自己笔下的神话，代价也越来越真。'
    },
    {
      id: 'destiny',
      name: '宿命期',
      min_percent: 85,
      description: '你已经没有回头路，只能把神话演到最后。'
    }
  ]
}

function normalizeObsessionConfig(obsession) {
  if (!obsession) return null

  const normalized = cloneStructuredData(obsession)
  normalized.current = normalized.current ?? 0
  normalized.max = normalized.max ?? 100
  normalized.name = normalized.name || '执念'
  normalized.description = normalized.description || '你正在把自己活成一个越来越窄的传说。'
  normalized.stages = Array.isArray(normalized.stages) && normalized.stages.length > 0
    ? normalized.stages
    : createDefaultObsessionStages()

  normalized.stages = normalized.stages
    .map((stage, index) => ({
      id: stage.id || `stage_${index}`,
      name: stage.name || `阶段 ${index + 1}`,
      min_percent: stage.min_percent ?? Math.round((index / Math.max(1, normalized.stages.length)) * 100),
      description: stage.description || '',
      monthly_effects: stage.monthly_effects || null
    }))
    .sort((a, b) => a.min_percent - b.min_percent)

  return normalized
}

export function getCurrentObsessionStage() {
  if (!gameState.obsession?.stages?.length) return null

  const progress = getObsessionProgress()
  let currentStage = gameState.obsession.stages[0]

  gameState.obsession.stages.forEach(stage => {
    if (progress >= stage.min_percent) {
      currentStage = stage
    }
  })

  return currentStage
}

export function getCurrentObsessionStageIndex() {
  const currentStage = getCurrentObsessionStage()
  if (!currentStage || !gameState.obsession?.stages) return -1
  return gameState.obsession.stages.findIndex(stage => stage.id === currentStage.id)
}

function applyObsessionDelta(delta, logPrefix = '👑 【执念推进】') {
  if (!gameState.obsession || !delta) return

  const previousStage = getCurrentObsessionStage()
  gameState.obsession.current = Math.max(
    0,
    Math.min(gameState.obsession.max, gameState.obsession.current + delta)
  )

  const currentStage = getCurrentObsessionStage()
  addLog(`${logPrefix}${gameState.obsession.name} ${delta > 0 ? '+' : ''}${delta} (当前: ${Math.round(getObsessionProgress())}%)`)

  if (currentStage && previousStage?.id !== currentStage.id) {
    addLog(`🩸 【执念转段】你进入了「${currentStage.name}」: ${currentStage.description}`)
    checkAndUnlockNewSkills()
  }
}

/**
 * Phase 35: 检查是否可以完成传奇结局
 * @returns {boolean}
 */
export function canCompleteLegendaryEnding() {
  if (!gameState.obsession) return false
  return gameState.obsession.current >= gameState.obsession.max
}

/**
 * Phase 35: 完成传奇结局
 * @returns {Object} 结局信息
 */
export function completeLegendaryEnding() {
  if (!canCompleteLegendaryEnding()) {
    return { success: false, message: '执念进度尚未达到100%' }
  }

  const ending = gameState.scenario?.legendary_ending
  if (!ending) {
    return { success: false, message: '未定义传奇结局' }
  }

  return {
    success: true,
    ending: ending,
    title: ending.title,
    description: ending.description,
    epilogue: ending.epilogue
  }
}

// ==================== Phase 37: 技能解锁系统 ====================

/**
 * 初始化技能解锁状态
 * 游戏启动时自动解锁满足初始条件的技能（如 unlock_condition === 'always'）
 */
function initializeSkillUnlocks() {
  const president = getCurrentPresident()
  if (!president || !president.active_skills) return

  let unlockedCount = 0
  president.active_skills.forEach(skill => {
    // 如果技能已经标记为未锁定，或者满足解锁条件，则解锁
    if (skill.is_locked === false || checkSkillUnlockCondition(skill)) {
      if (!gameState.unlockedSkills.includes(skill.id)) {
        gameState.unlockedSkills.push(skill.id)
        unlockedCount++
      }
    }
  })

  if (unlockedCount > 0) {
    console.log(`[SkillInit] 初始解锁了 ${unlockedCount} 个技能`)
  }
}

/**
 * 检查并解锁新技能
 * 在阶段推进、标志设置等时机调用
 */
function checkAndUnlockNewSkills() {
  const president = getCurrentPresident()
  if (!president || !president.active_skills) return

  let unlockedCount = 0
  president.active_skills.forEach(skill => {
    // 如果技能未解锁，但满足解锁条件，则解锁
    if (!gameState.unlockedSkills.includes(skill.id) && checkSkillUnlockCondition(skill)) {
      gameState.unlockedSkills.push(skill.id)
      addLog(`✨ 【技能觉醒】${skill.name}！`)
      unlockedCount++
    }
  })

  return unlockedCount
}

/**
 * 检查技能是否已解锁
 * @param {string} skillId - 技能ID
 * @returns {boolean}
 */
export function isSkillUnlocked(skillId) {
  return gameState.unlockedSkills.includes(skillId)
}

/**
 * 解锁技能
 * @param {string} skillId - 技能ID
 * @returns {Object|null} 解锁的技能信息
 */
export function unlockSkill(skillId) {
  if (isSkillUnlocked(skillId)) return null

  const president = getCurrentPresident()
  if (!president || !president.active_skills) return null

  const skill = president.active_skills.find(s => s.id === skillId)
  if (!skill) return null

  gameState.unlockedSkills.push(skillId)
  addLog(`✨ 【技能觉醒】${skill.name}！`)

  return skill
}

/**
 * 检查技能解锁条件
 * @param {Object} skill - 技能配置
 * @returns {boolean}
 */
export function checkSkillUnlockCondition(skill) {
  // Phase V3: 优先检查 require_stage 字段
  if (skill.require_stage !== undefined) {
    return gameState.currentStageIndex >= skill.require_stage
  }

  // 兼容旧版 unlock_condition 字符串
  if (!skill || !skill.unlock_condition) return true
  if (skill.unlock_condition === 'always') return true

  const condition = skill.unlock_condition

  // 检查组合条件 (&& 连接)
  if (condition.includes('&&')) {
    const parts = condition.split('&&').map(p => p.trim())
    return parts.every(part => checkSingleCondition(part))
  }

  // 检查单一条件
  return checkSingleCondition(condition)
}

/**
 * 检查单一解锁条件
 * @param {string} condition - 条件字符串
 * @returns {boolean}
 */
function checkSingleCondition(condition) {
  // currentStageIndex >= X (0-based index)
  if (condition.startsWith('currentStageIndex >= ')) {
    const requiredIndex = parseInt(condition.match(/\d+/)[0])
    return gameState.currentStageIndex >= requiredIndex
  }

  // stage >= X (1-based stage number)
  if (condition.startsWith('stage >= ')) {
    const requiredStage = parseInt(condition.match(/\d+/)[0])
    return gameState.currentStageIndex + 1 >= requiredStage
  }

  // has_flag: 'xxx'
  if (condition.startsWith('has_flag:')) {
    const match = condition.match(/["'](.+)["']/)
    if (!match) return false
    return !!gameState.flags[match[1]]
  }

  // obsession >= X
  if (condition.startsWith('obsession >= ')) {
    if (!gameState.obsession) return false
    const requiredObsession = parseInt(condition.match(/\d+/)[0])
    return (gameState.obsession.current / gameState.obsession.max) * 100 >= requiredObsession
  }

  if (condition.startsWith('obsessionStageIndex >= ')) {
    const requiredIndex = parseInt(condition.match(/\d+/)[0])
    return getCurrentObsessionStageIndex() >= requiredIndex
  }

  if (condition.startsWith('has_companion:')) {
    const match = condition.match(/["'](.+)["']/)
    if (!match) return false
    return hasCompanion(match[1])
  }

  // 属性条件如: militaryLoyalty >= 30
  const statMatch = condition.match(/^(\w+)\s*>=?\s*(\d+)$/)
  if (statMatch) {
    const [, statKey, value] = statMatch
    const currentValue = gameState[statKey] || 0
    return currentValue >= parseInt(value)
  }

  return false
}

/**
 * 获取当前可用的技能列表（已解锁的）
 * @returns {Array}
 */
export function getAvailableSkills() {
  const president = getCurrentPresident()
  if (!president || !president.active_skills) return []

  return president.active_skills.filter(skill => {
    // 如果已经标记为已解锁，直接返回
    if (skill.is_locked === false) return true
    // 检查是否在已解锁列表中
    if (gameState.unlockedSkills.includes(skill.id)) return true
    // 检查解锁条件
    return checkSkillUnlockCondition(skill)
  })
}

/**
 * 设置游戏标志
 * @param {string} flagName - 标志名称
 * @param {any} value - 标志值
 */
export function setFlag(flagName, value = true) {
  gameState.flags[flagName] = value

  // Phase 37: 设置标志后检查新技能解锁（某些技能依赖标志解锁）
  checkAndUnlockNewSkills()
}

/**
 * 检查游戏标志
 * @param {string} flagName - 标志名称
 * @returns {boolean}
 */
export function hasFlag(flagName) {
  return !!gameState.flags[flagName]
}

// ==================== Phase 38: 年龄与健康系统 ====================

/**
 * 计算当前年龄
 * @returns {number}
 */
export function getCurrentAge() {
  const birthYear = gameState.scenario?.birth_year
  if (!birthYear) return 0
  return gameState.year - birthYear
}

/**
 * 获取当前立绘 (根据年龄和人生阶段)
 * @returns {string}
 */
export function getCurrentPortrait() {
  const age = getCurrentAge()
  const agePortraits = gameState.scenario?.age_portraits

  if (agePortraits) {
    if (age >= 70 && agePortraits.elderly) return agePortraits.elderly
    if (age >= 55 && agePortraits.old) return agePortraits.old
    if (age >= 35 && agePortraits.middle) return agePortraits.middle
    if (agePortraits.young) return agePortraits.young
  }

  // 回退到 life_stages 的立绘
  const stage = getCurrentLifeStage()
  if (stage?.portrait) return stage.portrait

  // 默认立绘
  return gameState.scenario?.portrait || '/heroes/default.jpg'
}

/**
 * 获取年龄阶段描述
 * @returns {string}
 */
export function getAgePhase() {
  const age = getCurrentAge()
  if (age >= 70) return '暮年'
  if (age >= 60) return '老年'
  if (age >= 40) return '中年'
  if (age >= 25) return '壮年'
  return '青年'
}

/**
 * 检查技能是否因衰老被禁用
 * @param {Object} skill - 技能配置
 * @returns {boolean}
 */
export function isSkillDisabledByAging(skill) {
  if (!skill.aging_disable) return false
  const age = getCurrentAge()
  return age >= skill.aging_disable
}

/**
 * 获取衰老相关的 Debuff 描述
 * @returns {Array}
 */
export function getAgingDebuffs() {
  const age = getCurrentAge()
  const debuffs = []

  if (age >= 80) {
    debuffs.push({
      icon: '👴',
      title: '耄耋之年',
      desc: '健康值每回合额外下降，部分体力技能永久禁用'
    })
  } else if (age >= 70) {
    debuffs.push({
      icon: '🦯',
      title: '古稀之年',
      desc: '精力恢复速度减半，健康值缓慢下降'
    })
  } else if (age >= 60) {
    debuffs.push({
      icon: '🧓',
      title: '花甲之年',
      desc: '部分高强度活动开始受限'
    })
  }

  return debuffs
}

/**
 * 应用衰老效果（在 nextTurn 中调用）
 */
export function applyAgingEffects() {
  const age = getCurrentAge()
  const mode = getGameMode()

  if (mode !== 'hero') return

  // 60岁以上：健康缓慢下降
  if (age >= 60) {
    gameState.health = Math.max(0, gameState.health - 1)
  }

  // 70岁以上：健康下降加快，精力恢复减半
  if (age >= 70) {
    gameState.health = Math.max(0, gameState.health - 1)
  }

  // 80岁以上：健康快速下降
  if (age >= 80) {
    gameState.health = Math.max(0, gameState.health - 2)
  }

  // 健康值过低影响精力
  if (gameState.health < 50) {
    gameState.energy = Math.max(0, gameState.energy - 5)
  }
}

// ==================== Phase 42: 体力与状态系统 ====================

/**
 * 处理体力恢复（每回合调用）
 */
export function processStaminaRecovery() {
  const mode = getGameMode()
  if (mode !== 'hero') return

  let recoveryAmount = 40 // 基础恢复量

  // 根据状态调整恢复量
  if (hasCondition('生病')) {
    recoveryAmount = Math.floor(recoveryAmount * 0.5) // 生病恢复减半
    addLog('🤒 【生病】体力恢复减半')
  }
  if (hasCondition('负伤')) {
    recoveryAmount = Math.floor(recoveryAmount * 0.7) // 负伤恢复减少30%
    addLog('🩹 【负伤】体力恢复受阻')
  }
  if (hasCondition('极度亢奋')) {
    recoveryAmount = Math.floor(recoveryAmount * 1.3) // 亢奋恢复增加30%
    addLog('⚡ 【极度亢奋】体力超常恢复')
  }

  // 应用恢复
  const oldStamina = gameState.stamina
  gameState.stamina = Math.min(100, gameState.stamina + recoveryAmount)
  const actualRecovery = gameState.stamina - oldStamina

  if (actualRecovery > 0) {
    addLog(`💚 体力恢复 +${actualRecovery} (当前: ${gameState.stamina})`)
  }

  // 清理已过期状态
  processConditionExpiration()
}

export function getHeroMaxStamina() {
  return 100
}

export function getHeroSkillStaminaCost(skill) {
  if (!skill) return 0
  const baseCost = skill.stamina_cost ?? skill.cost_ap ?? 0
  const extraCost = skill.extra_stamina_cost || 0
  return Math.max(0, Math.min(getHeroMaxStamina(), baseCost + extraCost))
}

/**
 * 检查是否有指定状态
 * @param {string} conditionName
 * @returns {boolean}
 */
export function hasCondition(conditionName) {
  return gameState.conditions.includes(conditionName)
}

/**
 * 添加状态
 * @param {string} conditionName
 * @param {number} duration - 持续回合数（可选）
 */
export function addCondition(conditionName, duration = null) {
  if (!gameState.conditions.includes(conditionName)) {
    gameState.conditions.push(conditionName)

    // 如果有过期时间，记录
    if (duration) {
      if (!gameState.conditionExpiry) gameState.conditionExpiry = {}
      gameState.conditionExpiry[conditionName] = duration
    }

    // 状态获取日志
    const conditionLogs = {
      '生病': '🤒 你生病了！体力恢复减半，请及时就医或使用药品。',
      '负伤': '🩹 你受了伤！行动受限，需要休养。',
      '极度亢奋': '⚡ 你进入极度亢奋状态！体力恢复加快，但要注意身体...',
      '健康': '💚 你感觉身体状态良好。'
    }
    addLog(conditionLogs[conditionName] || `获得状态：${conditionName}`)
  }
}

/**
 * 移除状态
 * @param {string} conditionName
 */
export function removeCondition(conditionName) {
  const index = gameState.conditions.indexOf(conditionName)
  if (index > -1) {
    gameState.conditions.splice(index, 1)
    if (gameState.conditionExpiry) {
      delete gameState.conditionExpiry[conditionName]
    }

    const recoveryLogs = {
      '生病': '💊 你的病好了！恢复正常的体力恢复速度。',
      '负伤': '🏥 你的伤口愈合了！可以正常行动了。',
      '极度亢奋': '😌 你从亢奋状态中平静下来。'
    }
    addLog(recoveryLogs[conditionName] || `状态解除：${conditionName}`)
  }
}

/**
 * 处理状态过期
 */
function processConditionExpiration() {
  if (!gameState.conditionExpiry) return

  for (const [condition, turns] of Object.entries(gameState.conditionExpiry)) {
    gameState.conditionExpiry[condition]--
    if (gameState.conditionExpiry[condition] <= 0) {
      removeCondition(condition)
    }
  }
}

/**
 * 检查过劳（低体力强行结束回合）
 * @returns {boolean} 是否触发过劳生病
 */
export function checkOverwork() {
  if (gameState.stamina >= 20) return false

  // 体力低于20，有70%概率生病
  const roll = Math.random()
  if (roll < 0.7) {
    addCondition('生病', 3) // 生病3回合
    gameState.treasury -= 100 // 看病花钱
    addLog('💸 看病花费 -100')
    return true
  } else {
    addLog('⚠️ 你感到极度疲惫，但勉强撑过去了...')
    return false
  }
}

/**
 * 消耗体力
 * @param {number} amount
 * @returns {boolean} 是否成功消耗
 */
export function consumeStamina(amount) {
  if (gameState.stamina < amount) {
    addLog(`体力不足！需要 ${amount} 点体力，当前只有 ${gameState.stamina} 点。`)
    return false
  }

  gameState.stamina -= amount
  addLog(`💪 消耗 ${amount} 点体力 (剩余: ${gameState.stamina})`)

  // 低体力警告
  if (gameState.stamina < 20 && !gameState.overworkWarning) {
    gameState.overworkWarning = true
    addLog('⚠️ 警告：体力过低！继续行动可能生病！')
  }

  return true
}

/**
 * 使用药品恢复状态
 * @param {string} itemId
 */
export function useMedicine(itemId) {
  const item = gameState.inventory.find(i => i.id === itemId)
  if (!item || item.type !== 'medicine') {
    addLog('这不是药品！')
    return false
  }

  // 移除生病状态
  if (hasCondition('生病')) {
    removeCondition('生病')
  }
  if (hasCondition('负伤')) {
    removeCondition('负伤')
  }

  // 恢复体力
  if (item.effects?.stamina) {
    gameState.stamina = Math.min(100, gameState.stamina + item.effects.stamina)
    addLog(`💊 使用${item.name}，体力恢复 +${item.effects.stamina}`)
  }

  // 消耗物品
  removeItemFromInventory(itemId)
  return true
}

// 检查总统被推翻（Phase 23：现在只由 fixed_events 控制，此函数保留用于兼容）
export function checkPresidentOverthrow() {
  // Phase 23: 总统更替现在只由 fixed_events（历史时间轴）控制
  // 数值崩盘不再直接导致政变，而是触发国家瘫痪状态
  // 保留此函数以便未来扩展
  return null
}

// 切换总统（Phase 24：支持新官上任效果）
export function switchPresident(newPresidentId, coupInfo = null) {
  const newPresident = gameState.scenario.presidents.find(p => p.id === newPresidentId)
  if (newPresident) {
    const oldPresident = getCurrentPresident()
    gameState.currentPresidentId = newPresidentId

    // Phase 24: 执行新总统上任效果
    const onTakeOffice = newPresident.on_take_office
    if (onTakeOffice) {
      // 应用数值效果
      if (onTakeOffice.effects) {
        Object.entries(onTakeOffice.effects).forEach(([key, value]) => {
          if (gameState[key] !== undefined && typeof gameState[key] === 'number') {
            gameState[key] = value
            // 限制范围
            if (['militaryLoyalty', 'eliteSupport', 'civilianAnger', 'usRelation', 'suRelation'].includes(key)) {
              gameState[key] = Math.max(0, Math.min(100, gameState[key]))
            }
          }
        })
      }

      // 清空前朝法案
      if (onTakeOffice.clear_policies) {
        if (gameState.activePolicies.length > 0) {
          addLog(`🧹 新总统上台，废除了前朝的 ${gameState.activePolicies.length} 个法案！`)
          gameState.activePolicies = []
        }
      }

      // 解散前朝内阁
      if (onTakeOffice.clear_cabinet) {
        if (gameState.cabinet.defense || gameState.cabinet.economy || gameState.cabinet.foreign) {
          addLog(`👋 新总统上台，前朝内阁全部逃亡或被处决！`)
          gameState.cabinet = { defense: null, economy: null, foreign: null }
        }
      }

      // 添加上任消息
      if (onTakeOffice.message) {
        addLog(`👑 【新总统上任】${onTakeOffice.message}`)
      }
    } else {
      // 如果没有配置 on_take_office，使用默认过渡
      gameState.treasury = Math.floor(gameState.treasury / 2)
      if (gameState.civilianAnger > 80) {
        gameState.civilianAnger = Math.max(50, gameState.civilianAnger - 30)
      } else {
        gameState.civilianAnger = Math.min(100, gameState.civilianAnger + 20)
      }

      // 法案继承（默认行为）
      if (gameState.activePolicies.length > 0) {
        const policyNames = gameState.activePolicies.map(pid => {
          const policy = gameState.scenario.policies?.find(p => p.id === pid)
          return policy?.name || pid
        }).join('、')
        addLog(`📜 你继承了前任留下的法案：${policyNames}`)
        addLog(`💀 这些烂法案还在生效，消耗 AP 去废除它们吧！`)
      }
    }

    // 如果指定了政变发动者，将其标记为拥立功臣
    if (coupInfo && coupInfo.coupLeader) {
      // 检查国防部长是否是政变发动者
      if (gameState.cabinet.defense && gameState.cabinet.defense.id === coupInfo.coupLeader.id) {
        gameState.cabinet.defense.isCoupLeader = true
        gameState.cabinet.defense.coupDesc = `🔪 正是他发动政变推翻了 ${oldPresident?.name}，拥立你上台的`
        addLog(`⚠️ 你的国防部长 ${gameState.cabinet.defense.name} 正是政变发动者！他随时可能再杀你一次...`)
      }
    }

    return newPresident
  }
  return null
}

// 重置游戏（支持动态属性映射 - Phase 30）
export function resetGame() {
  // 如果没有设置剧本，使用默认空值（这种情况不应该发生，但作为保护）
  if (!gameState.scenario) {
    console.error('未加载剧本数据！')
    return
  }

  const initialStats = gameState.scenario.initial_stats
  const firstPresident = gameState.scenario.presidents?.[0]
  const mode = getGameMode()

  gameState.year = gameState.scenario.start_year
  gameState.month = gameState.scenario.start_month
  gameState.ap = 2

  // Phase 30: 支持动态属性映射初始化
  // 先设置默认值
  gameState.treasury = initialStats?.treasury || 1000
  gameState.swissBank = initialStats?.swissBank || 100
  gameState.militaryLoyalty = initialStats?.militaryLoyalty || 60
  gameState.eliteSupport = initialStats?.eliteSupport || 90
  gameState.civilianAnger = initialStats?.civilianAnger || 60
  gameState.usRelation = initialStats?.usRelation || 85
  gameState.suRelation = initialStats?.suRelation || 10
  gameState.abstractness = initialStats?.abstractness || 10

  // 如果有 stats_mapping，根据映射初始化额外属性
  const statsMapping = gameState.scenario.stats_mapping
  if (statsMapping) {
    Object.values(statsMapping).forEach(config => {
      if (config.key && initialStats[config.key] !== undefined) {
        gameState[config.key] = initialStats[config.key]
      }
    })
  }

  gameState.suRelationLocked = false
  gameState.treasuryMultiplier = 1
  gameState.treasuryMultiplierMonths = 0
  // Phase 34: 重置危险等级
  gameState.dangerLevel = 0
  // Phase 35: 重置执念系统
  gameState.obsession = normalizeObsessionConfig(initialStats?.obsession)
  // Phase 36: 重置人生阶段系统
  gameState.currentStageIndex = 0
  gameState.prologueEventIndex = 0

  // Phase 37: 重置技能系统与标志
  gameState.unlockedSkills = []
  gameState.flags = {}

  // Phase 42: 重置体力与状态系统
  gameState.stamina = 100
  gameState.conditions = []
  gameState.overworkWarning = false

  // Phase 38: 重置健康与精力 (保留用于兼容性)
  gameState.health = 100
  gameState.energy = 100

  // 如果剧本定义了人生阶段，使用第一阶段的起始时间
  const lifeStages = gameState.scenario.life_stages
  if (lifeStages && lifeStages.length > 0) {
    const firstStage = lifeStages[0]
    if (firstStage.start_year) {
      gameState.year = firstStage.start_year
    }
    if (firstStage.start_month) {
      gameState.month = firstStage.start_month
    }
  }
  // 动态设置第一个总统 ID
  gameState.currentPresidentId = firstPresident?.id || 'president_1'
  gameState.logs = []
  gameState.gameOverInfo = null

  // Phase 30: 根据模式处理内阁/行囊
  if (mode === 'hero') {
    // 狠人模式：隐藏内阁，显示人物关系
    gameState.cabinet = { defense: null, economy: null, foreign: null }
    // 狠人模式的人才池改为"人物关系"
    gameState.ministersPool = gameState.scenario.ministers_pool || []
    gameState.ministerTemplates = []
    gameState.ministerPoolTarget = 0
    gameState.ministerGenerationCount = 0
  } else {
    // 国家模式：正常内阁
    gameState.cabinet = { defense: null, economy: null, foreign: null }
    initMinistersPool()
  }

  // 重置政策
  gameState.activePolicies = []
  // 重置技能冷却
  gameState.skillCooldowns = {}
  // Phase 33: 重置行囊
  gameState.inventory = []
  gameState.companions = []
  // 重置危机
  gameState.activeUltimatums = []
  // 漏洞 #3 修复：重置延迟事件队列
  gameState.pendingEvents = []
  // 漏洞 #5 修复：重置强制触发的固定事件
  gameState.forcedFixedEvents = []
  // 漏洞 #1 修复：重置被跳过的固定事件记录
  gameState.skippedFixedEvents = []

  // Phase 37: 初始化技能解锁状态（自动解锁满足初始条件的技能）
  initializeSkillUnlocks()

  const countryName = gameState.scenario?.country_name || '这个奇葩小国'
  const heroName = gameState.scenario?.hero_name
  if (mode === 'hero' && heroName) {
    addLog(`游戏开始！你现在是${heroName}，统治着${countryName}。`)
    const obsessionStage = getCurrentObsessionStage()
    if (obsessionStage) {
      addLog(`👑 你当前处于「${obsessionStage.name}」: ${obsessionStage.description}`)
    }
  } else {
    addLog(`游戏开始！你现在是${countryName}的统治者。`)
  }
}

// 开始游戏（支持动态传入剧本数据）
export function startGame(scenarioData) {
  const normalizedScenario = normalizeScenarioData(scenarioData)
  viewState.selectedScenario = normalizedScenario.scenario_id || normalizedScenario.id
  gameState.scenario = normalizedScenario
  resetGame()
  viewState.currentView = 'playing'
}

// 返回首页
export function goHome() {
  viewState.currentView = 'home'
  viewState.selectedScenario = null
}

// 显示游戏结束画面
export function showGameOver(reason) {
  // Phase 44: 区分英雄模式和国家模式
  const isHeroMode = gameState.scenario?.mode === 'hero'

  if (isHeroMode) {
    // 英雄模式：生成墓志铭信息
    gameState.gameOverInfo = {
      reason: reason,
      year: gameState.year,
      month: gameState.month,
      mode: 'hero',
      survivedMonths: (gameState.year - gameState.scenario.start_year) * 12 + (gameState.month - gameState.scenario.start_month),
      obsession: Math.round(getObsessionProgress()),
      isWin: false
    }
    viewState.currentView = 'gameover'
    return
  }

  // 国家模式原有逻辑
  // 海牙法庭判定
  let finalReason = reason
  let endingType = 'normal'

  if (gameState.abstractness > 100 && gameState.bloodDiamondTriggered) {
    // 海牙法庭结局
    finalReason = `${reason}\n\n你虽然流亡到了尼日利亚，但几年后仍被国际刑警抓捕，在海牙法庭被判处 50 年监禁！这就是血钻军阀的宿命...`
    endingType = 'hague'
  } else if (gameState.swissBank < 100) {
    endingType = 'poor'
  } else if (gameState.swissBank > 5000) {
    endingType = 'wealthy'
  }

  gameState.gameOverInfo = {
    reason: finalReason,
    year: gameState.year,
    month: gameState.month,
    treasury: gameState.treasury,
    swissBank: gameState.swissBank,
    survivedMonths: (gameState.year - gameState.scenario.start_year) * 12 + (gameState.month - gameState.scenario.start_month),
    endingType: endingType,
    hagueWanted: gameState.hagueWanted,
    abstractness: gameState.abstractness,
    mode: 'country'
  }
  viewState.currentView = 'gameover'
}

// 下一回合，支持多倍速
export function nextTurn(months = 1) {
  for (let i = 0; i < months; i++) {
    // 单月结算
    processSingleMonth()
  }
}

// 单月处理（内部函数）
function processSingleMonth() {
  const isHeroMode = gameState.scenario?.mode === 'hero'

  // Phase 44: 英雄模式与国家模式分别处理月度结算
  if (isHeroMode) {
    processHeroMonth()
  } else {
    processCountryMonth()
  }

  // 减少倍率剩余月数
  if (gameState.treasuryMultiplierMonths > 0) {
    gameState.treasuryMultiplierMonths--
    if (gameState.treasuryMultiplierMonths === 0) {
      gameState.treasuryMultiplier = 1
      addLog('✅ 石油危机影响结束，国库收入恢复正常。')
    }
  }

  // 减少技能冷却
  Object.keys(gameState.skillCooldowns).forEach(skillId => {
    if (gameState.skillCooldowns[skillId] > 0) {
      gameState.skillCooldowns[skillId]--
    }
  })

  // Phase 38: 应用衰老效果
  applyAgingEffects()

  // Phase 33: 减少行囊物品冷却
  reduceInventoryCooldowns()

  // 处理生效中的政策（国家模式）或随从效果（英雄模式）
  processActivePolicies()

  // 国家特质放在政策之后结算，和时间跳跃保持一致
  if (!isHeroMode) {
    applyCountryTraitMonthlyEffects()
    processCabinetMonthly()
    replenishMinistersPool()
  }

  // Phase 33: 处理行囊被动效果
  processInventoryPassiveEffects()

  // 漏洞 #3 修复：处理延迟触发的事件队列
  processPendingEvents()

  // 处理危机倒计时
  if (processUltimatumsFunc) {
    processUltimatumsFunc()
  }

  // 推进时间
  gameState.month++
  if (gameState.month > 12) {
    gameState.month = 1
    gameState.year++
  }

  // 检查日报新闻
  if (checkDailyNewsFunc) {
    checkDailyNewsFunc()
  }

  // 每回合开始前恢复行动力
  gameState.ap = 2
}

// Phase 44: 国家模式月度结算
function processCountryMonth() {
  gameState.treasury -= 50

  const president = getCurrentPresident()
  const multiplier = gameState.treasuryMultiplier || 1

  if (president?.id === 'tolbert') {
    // 建制派精英：每月国库+50，但平民怨气+2
    const income = Math.round(50 * multiplier)
    gameState.treasury += income
    gameState.civilianAnger = Math.min(100, gameState.civilianAnger + 2)
    if (multiplier !== 1) {
      addLog(`美国援助到账：国库 +${income}（受经济危机影响），平民怨气 +2`)
    } else {
      addLog('美国援助到账：国库 +50，平民怨气 +2')
    }
  }
  if (president?.id === 'doe') {
    // 原住民复仇：冷战期间美国好感>50则获得CIA黑金
    if (gameState.usRelation > 50) {
      const income = Math.round(200 * multiplier)
      gameState.treasury += income
      gameState.swissBank += Math.round(50 * multiplier)
      if (multiplier !== 1) {
        addLog(`CIA黑金到账：国库 +${income}，瑞士银行 +${Math.round(50 * multiplier)}（受经济危机影响）`)
      } else {
        addLog('CIA黑金到账：国库 +200，瑞士银行 +50')
      }
    }
  }
  if (president?.id === 'taylor') {
    // 恐怖统治：血钻贸易收入，但可能被制裁
    const income = Math.round(300 * multiplier)
    gameState.treasury += income
    gameState.swissBank += Math.round(100 * multiplier)
    if (multiplier !== 1) {
      addLog(`血钻贸易收入：国库 +${income}，瑞士银行 +${Math.round(100 * multiplier)}（受经济危机影响）`)
    } else {
      addLog('血钻贸易收入：国库 +300，瑞士银行 +100')
    }
  }

}

// Phase 44: 英雄模式月度结算
function processHeroMonth() {
  // 英雄模式：每月基础消耗较低，根据状态恢复体力
  const conditions = gameState.conditions || []

  // 基础体力恢复：40点
  let staminaRecovery = 40

  // 根据状态调整恢复量
  if (conditions.includes('生病')) {
    staminaRecovery = 10
  } else if (conditions.includes('负伤')) {
    staminaRecovery = 20
  } else if (conditions.includes('极度亢奋')) {
    staminaRecovery = 60
  }

  // 恢复体力
  gameState.stamina = Math.min(100, (gameState.stamina || 0) + staminaRecovery)

  const obsessionStage = getCurrentObsessionStage()
  if (obsessionStage?.monthly_effects) {
    updateStats(obsessionStage.monthly_effects)
  }

  gameState.companions.forEach(companion => {
    if (companion.monthly_effects) {
      updateStats(companion.monthly_effects)
    }
  })

  // 月度日志（可选）
  if (conditions.includes('生病')) {
    addLog('🤒 你生病了，体力恢复缓慢...')
  }
}

// 时间跳跃（用于历史过渡期）
export function timeJump(targetYear, targetMonth, transitionText) {
  const startYear = gameState.year
  const startMonth = gameState.month

  // 计算经过的月数
  const monthsPassed = (targetYear - startYear) * 12 + (targetMonth - startMonth)

  if (monthsPassed <= 0) return false

  // 漏洞 #1 修复：检测并记录被跳过的fixed_events
  const skippedFixedEvents = []
  const allFixedEvents = gameState.scenario.fixed_events || []

  for (let i = 0; i < monthsPassed; i++) {
    const checkYear = startYear + Math.floor((startMonth + i - 1) / 12)
    const checkMonth = ((startMonth + i - 1) % 12) + 1
    const dateStr = `${checkYear}-${checkMonth}`

    const skippedEvent = allFixedEvents.find(event => event.trigger_date === dateStr)
    if (skippedEvent) {
      skippedFixedEvents.push({
        id: skippedEvent.id,
        title: skippedEvent.title,
        date: dateStr
      })
    }
  }

  if (skippedFixedEvents.length > 0) {
    addLog(`⏭️ 时间跳跃跳过了 ${skippedFixedEvents.length} 个历史事件：`)
    skippedFixedEvents.forEach(event => {
      addLog(`   - [${event.date}] ${event.title}`)
    })
    addLog(`📜 这些事件已成为历史的尘埃...`)

    // 将被跳过的事件ID记录到游戏状态，防止后续触发
    if (!gameState.skippedFixedEvents) gameState.skippedFixedEvents = []
    skippedFixedEvents.forEach(event => {
      if (!gameState.skippedFixedEvents.includes(event.id)) {
        gameState.skippedFixedEvents.push(event.id)
      }
    })
  }

  // 执行时间跳跃（只结算国库等关键属性，跳过事件）
  for (let i = 0; i < monthsPassed; i++) {
    gameState.treasury -= 50 // 基础消耗

    // 总统被动收入
    const president = getCurrentPresident()
    if (president?.id === 'tolbert') {
      gameState.treasury += 50
      gameState.civilianAnger = Math.min(100, gameState.civilianAnger + 2)
    }
    if (president?.id === 'doe') {
      if (gameState.usRelation > 50) {
        gameState.treasury += 200
        gameState.swissBank += 50
      }
    }
    if (president?.id === 'taylor') {
      gameState.treasury += 300
      gameState.swissBank += 100
    }

    // 政策效果
    processActivePolicies()

    // 国家特质在政策之后结算，和正常回合保持一致
    applyCountryTraitMonthlyEffects({ quiet: true })

    // 内阁结算
    processCabinetMonthly()

    // 漏洞 #3 修复：处理延迟事件（时间跳跃期间也处理）
    processPendingEvents()

    // 危机倒计时（不触发失败惩罚，简化处理）
    if (processUltimatumsFunc) {
      processUltimatumsFunc()
    }

    // 月份推进
    gameState.month++
    if (gameState.month > 12) {
      gameState.month = 1
      gameState.year++
    }
  }

  gameState.ap = 2
  addLog(`--- ${gameState.year}年${gameState.month}月 ---`)
  if (transitionText) {
    addLog(`📜 ${transitionText}`)
  }

  return true
}

const COUNTRY_TRAIT_DEFS = {
  '鸟粪暴发户': {
    monthlyEffects: { treasury: 80, abstractness: 3, eliteSupport: 1 },
    actionBonuses: { treasury: 40, aid: 5 },
    summary: '磷酸盐继续吐钱，但国家越来越像一场大型挥霍。'
  },
  '被骗提款机': {
    monthlyEffects: { treasury: 30, civilianAnger: 3, eliteSupport: -1 },
    actionBonuses: { aid: 80, usChange: 2 },
    summary: '外部援助源源不断，但总会有一层中间人抽成。'
  },
  '支票外交': {
    monthlyEffects: { treasury: 15, usRelation: -2, suRelation: -1 },
    actionBonuses: { aid: 40 },
    summary: '外交靠开票据续命，关系好坏都和钱有关。'
  },
  '雇佣兵天堂': {
    monthlyEffects: { militaryLoyalty: 3, treasury: -25, civilianAnger: 2 },
    actionBonuses: { military: 8 },
    summary: '军队愿意听话，但前提是工资不能拖。'
  },
  '法兰西后院': {
    monthlyEffects: { eliteSupport: 4, civilianAnger: 3 },
    actionBonuses: { aid: 35 },
    summary: '外部宗主的影子一直在场。'
  },
  '初中生治国': {
    monthlyEffects: { civilianAnger: 6, militaryLoyalty: -3, abstractness: 2 },
    summary: '决策速度有了，决策质量没有。'
  },
  '政变如喝水': {
    monthlyEffects: { militaryLoyalty: -5, civilianAnger: 4, eliteSupport: -2 },
    actionBonuses: { military: 8 },
    summary: '军方换人像换天气，稳定本身就是奢侈品。'
  },
  '香草群岛': {
    monthlyEffects: { treasury: 35, eliteSupport: 3 },
    summary: '旅游和香草出口能撑住账面。'
  },
  '宇宙强国': {
    monthlyEffects: { abstractness: 5, eliteSupport: 2, treasury: 10 },
    summary: '口号规模很大，现实承载力很小。'
  },
  '八百城管平天下': {
    monthlyEffects: { militaryLoyalty: 5, civilianAnger: -4 },
    summary: '秩序靠高压维持，街面暂时安静。'
  },
  '神医治百病': {
    monthlyEffects: { civilianAnger: -5, abstractness: 3, eliteSupport: 1 },
    summary: '舆情和病痛都靠神医压一压。'
  },
  '虚空输出': {
    monthlyEffects: { abstractness: 7, treasury: -20, usRelation: -1 },
    summary: '输出全靠嘴，账单全靠别国买单。'
  },
  '五常公敌': {
    monthlyEffects: { usRelation: -6, treasury: -30, suRelation: -3 },
    actionBonuses: { aid: -50 },
    summary: '制裁和冷脸是常态，外交空间很窄。'
  },
  '狂野大帐篷': {
    monthlyEffects: { eliteSupport: 2, militaryLoyalty: -1, abstractness: 5 },
    summary: '帐篷越大，派系越多。'
  },
  '赛博避风港': {
    monthlyEffects: { treasury: 50, usRelation: -3, abstractness: 2 },
    summary: '灰色中转和网络生意都能赚钱。'
  },
  '全员恶人': {
    monthlyEffects: { civilianAnger: 5, militaryLoyalty: 2, eliteSupport: -2 },
    actionBonuses: { military: 10 },
    summary: '所有人都能抢一口，所有人也都能翻脸。'
  },
  '欧洲明灯': {
    monthlyEffects: { abstractness: 7, usRelation: -2, suRelation: -2 },
    summary: '封闭自洽，外部关系自然会越来越差。'
  },
  '碉堡狂魔': {
    monthlyEffects: { treasury: -50, militaryLoyalty: 3, abstractness: 2 },
    summary: '碉堡能撑住边界，但也在吃财政。'
  },
  '退群达人': {
    monthlyEffects: { usRelation: -5, suRelation: -5, abstractness: 3 },
    summary: '主动退群之后，别人也懒得拉你入群。'
  },
  '全民无神论': {
    monthlyEffects: { eliteSupport: -2, civilianAnger: -1, abstractness: 4 },
    summary: '意识形态极简，社会动员也跟着极简。'
  },
  '庞氏骗局': {
    monthlyEffects: { treasury: 70, civilianAnger: 4, abstractness: 6 },
    summary: '资金链还能转，但离崩盘也更近。'
  },
  '美裔特权': {
    monthlyEffects: { usRelation: 4, eliteSupport: 2 },
    actionBonuses: { aid: 35 },
    summary: '美国关系还能加一点缓冲。'
  },
  '凡士通橡胶农场': {
    monthlyEffects: { treasury: 60, usRelation: 2 },
    actionBonuses: { aid: 25 },
    summary: '橡胶链条还在输血。'
  },
  '血钻天堂': {
    monthlyEffects: { treasury: 80, civilianAnger: 6, abstractness: 6 },
    summary: '黑金很香，代价也很硬。'
  },
  '石油土豪': {
    monthlyEffects: { treasury: 100, eliteSupport: 2 },
    summary: '石油收入仍是国家的生命线。'
  },
  '泛阿拉伯狂热': {
    monthlyEffects: { usRelation: -3, abstractness: 4, eliteSupport: -1 },
    summary: '外部冲突会不断放大。'
  },
  '国际搅屎棍': {
    monthlyEffects: { usRelation: -4, suRelation: -3, abstractness: 3 },
    summary: '四处惹事，关系自然越来越差。'
  }
}

function adjustCountryStat(key, delta) {
  if (!delta || !gameState || typeof gameState[key] !== 'number') return

  gameState[key] += delta

  if (['militaryLoyalty', 'eliteSupport', 'civilianAnger', 'usRelation', 'suRelation'].includes(key)) {
    gameState[key] = Math.max(0, Math.min(100, gameState[key]))
  }
}

function getCountryTags() {
  return gameState.scenario?.tags || []
}

function getCountryActionBonus(action) {
  const bonus = {
    treasury: 0,
    military: 0,
    aid: 0,
    usChange: 0,
    suChange: 0
  }

  getCountryTags().forEach(tag => {
    const trait = COUNTRY_TRAIT_DEFS[tag]
    if (!trait?.actionBonuses) return

    if (trait.actionBonuses.treasury) bonus.treasury += trait.actionBonuses.treasury
    if (trait.actionBonuses.military) bonus.military += trait.actionBonuses.military
    if (trait.actionBonuses.aid) bonus.aid += trait.actionBonuses.aid
    if (trait.actionBonuses.usChange) bonus.usChange += trait.actionBonuses.usChange
    if (trait.actionBonuses.suChange) bonus.suChange += trait.actionBonuses.suChange
  })

  return bonus[action] || 0
}

function applyCountryTraitMonthlyEffects({ quiet = false } = {}) {
  if (gameState.scenario?.mode === 'hero') return

  const tags = getCountryTags()
  const notes = []

  tags.forEach(tag => {
    const trait = COUNTRY_TRAIT_DEFS[tag]
    if (!trait) return

    if (trait.monthlyEffects) {
      Object.entries(trait.monthlyEffects).forEach(([key, value]) => adjustCountryStat(key, value))
    }

    if (trait.summary) {
      notes.push(trait.summary)
    }
  })

  if (!quiet && notes.length > 0) {
    const preview = [...new Set(notes)].slice(0, 2).join('；')
    addLog(`🗺️ 国家特质：${preview}${notes.length > 2 ? '…' : ''}`)
  }
}

function mergePolicyEffects(target, effects, multiplier = 1) {
  if (!effects) return

  Object.entries(effects).forEach(([key, value]) => {
    if (typeof value !== 'number') return
    const scaledValue = Math.round(value * multiplier)
    if (scaledValue === 0) return
    target[key] = (target[key] || 0) + scaledValue
  })
}

function getCabinetPositionName(position) {
  const names = {
    defense: '国防部长',
    economy: '经济部长',
    foreign: '外交部长'
  }
  return names[position] || position
}

function buildPolicyMonthlyEffects(policy) {
  const combinedEffects = {}
  const synergyNotes = []

  mergePolicyEffects(combinedEffects, policy.monthly_effects)

  Object.entries(policy.minister_synergy || {}).forEach(([position, config]) => {
    const minister = gameState.cabinet[position]
    if (!minister || !config) return
    if (config.min_ability && minister.ability < config.min_ability) return
    if (config.min_loyalty && minister.loyalty < config.min_loyalty) return

    mergePolicyEffects(combinedEffects, config.base_effects)
    mergePolicyEffects(combinedEffects, config.effects_per_ability, minister.ability)
    mergePolicyEffects(combinedEffects, config.effects_per_loyalty, minister.loyalty)

    if (config.note) {
      synergyNotes.push(`${getCabinetPositionName(position)}${minister.name}${config.note}`)
    }
  })

  return { combinedEffects, synergyNotes }
}

// 收税
export function collectTaxes() {
  if (gameState.ap < 1) return false
  gameState.ap--
  gameState.treasury += 200 + getCountryActionBonus('treasury')
  gameState.civilianAnger = Math.min(100, gameState.civilianAnger + 15)
  gameState.eliteSupport = Math.max(0, gameState.eliteSupport - 5)
  addLog('你下令横征暴敛，国库充盈了，但百姓苦不堪言。')
  return true
}

// 劳军
export function rewardMilitary() {
  if (gameState.ap < 1) return false
  gameState.ap--
  gameState.treasury -= 150
  gameState.militaryLoyalty = Math.min(100, gameState.militaryLoyalty + 20 + getCountryActionBonus('military'))
  addLog('你给军队发放了双倍津贴，士兵们高呼总统万岁。')
  return true
}

// 化缘
export function begForAid() {
  if (gameState.ap < 1) return false

  // 检查苏修关系是否锁定（冷战结束）
  if (gameState.suRelationLocked) {
    addLog('❌ 苏联都没了，你去哪要饭？')
    return false
  }

  gameState.ap--

  const foreign = gameState.cabinet.foreign
  let baseAmount = 100
  let usChange = 10
  let suChange = -10
  baseAmount += getCountryActionBonus('aid')
  usChange += getCountryActionBonus('usChange')
  suChange += getCountryActionBonus('suChange')

  // 外交部长加成
  if (foreign) {
    // 能力增加基础金额
    baseAmount += foreign.ability * 10  // 最高+100

    // 暴击：额外获得
    const critChance = foreign.ability * 0.05  // 最高50%暴击
    if (Math.random() < critChance) {
      baseAmount *= 2
      addLog(`🎯 外交部长 ${foreign.name} 谈判大成功！获得双倍援助！`)
    }
  }

  const target = Math.random() > 0.5 ? 'us' : 'su'
  if (target === 'us') {
    gameState.usRelation = Math.min(100, gameState.usRelation + usChange)
    gameState.suRelation = Math.max(0, gameState.suRelation + suChange)
    gameState.treasury += baseAmount
    addLog(`你向美国低头，获得了援助。美关系+${usChange}，苏关系${suChange}，国库+${baseAmount}`)
  } else {
    // 如果苏联已解体，不能向苏联示好
    if (gameState.suRelationLocked) {
      // 随机转向美国或其他援助来源
      gameState.usRelation = Math.min(100, gameState.usRelation + usChange)
      gameState.treasury += baseAmount
      addLog(`你想向苏联示好，但苏联已经解体了！只好转而向美国低头。美关系+${usChange}，国库+${baseAmount}`)
    } else {
      gameState.suRelation = Math.min(100, gameState.suRelation + usChange)
      gameState.usRelation = Math.max(0, gameState.usRelation + suChange)
      gameState.treasury += baseAmount
      addLog(`你向苏联示好，获得了援助。苏关系+${usChange}，美关系${suChange}，国库+${baseAmount}`)
    }
  }
  return true
}

// ==================== 内阁系统 ====================

function getMinisterTemplates() {
  return gameState.ministerTemplates || []
}

function getUsedMinisterNames() {
  const used = new Set()
  ;(gameState.ministersPool || []).forEach(minister => used.add(minister.name))
  Object.values(gameState.cabinet || {}).forEach(minister => {
    if (minister?.name) used.add(minister.name)
  })
  return used
}

function generateMinisterFromTemplates() {
  const templates = getMinisterTemplates()
  if (templates.length === 0 || !gameState.scenario) return null

  const sequence = gameState.ministerGenerationCount || 0
  const template = templates[sequence % templates.length]
  const minister = createMinisterFromTemplate(template, gameState.scenario, sequence, getUsedMinisterNames())
  gameState.ministerGenerationCount = sequence + 1
  return minister
}

function trimMinistersPoolToTarget() {
  const target = gameState.ministerPoolTarget || 5
  if ((gameState.ministersPool || []).length <= target) return
  gameState.ministersPool = gameState.ministersPool.slice(0, target)
}

function replenishMinistersPool(log = true) {
  const target = gameState.ministerPoolTarget || 5
  let added = 0

  while ((gameState.ministersPool || []).length < target) {
    const minister = generateMinisterFromTemplates()
    if (!minister) break
    gameState.ministersPool.push(minister)
    added++
  }

  if (log && added > 0) {
    addLog(`🧾 本月有 ${added} 名新人物进入人才池。`)
  }

  return added
}

// 初始化人才池
export function initMinistersPool() {
  const templates = gameState.scenario?.ministers_pool || []
  gameState.ministerTemplates = [...templates]
  gameState.ministerPoolTarget = getMinisterPoolTarget(templates)
  gameState.ministerGenerationCount = 0
  gameState.ministersPool = []
  replenishMinistersPool(false)
}

// 刷新人才池（从名臣池中随机补充）
export function refreshMinistersPool() {
  gameState.ministersPool = []
  replenishMinistersPool(false)
  addLog('新的人才进入了你的视野...')
}

// 检查部长是否已被任命
function isMinisterAppointed(ministerId) {
  return Object.values(gameState.cabinet).some(m => m && m.id === ministerId)
}

// 任命部长
export function appointMinister(position, minister) {
  if (gameState.ap < 1) {
    addLog('行动力不足，无法任命部长！')
    return false
  }

  gameState.ap--

  // 如果有现任部长，将其返回人才池
  if (gameState.cabinet[position]) {
    gameState.ministersPool.push(gameState.cabinet[position])
  }

  // 任命新部长
  gameState.cabinet[position] = minister

  // 从人才池移除
  const index = gameState.ministersPool.findIndex(m => m.id === minister.id)
  if (index > -1) {
    gameState.ministersPool.splice(index, 1)
  }

  const positionNames = {
    defense: '国防部长',
    economy: '经济部长',
    foreign: '外交部长'
  }

  addLog(`你任命了 ${minister.name} 担任${positionNames[position]}（能力:${minister.ability} 忠诚:${minister.loyalty}）`)
  trimMinistersPoolToTarget()
  return true
}

// 撤换部长
export function dismissMinister(position) {
  if (gameState.ap < 1) {
    addLog('行动力不足，无法撤换部长！')
    return false
  }

  if (!gameState.cabinet[position]) {
    addLog('该职位目前没有部长！')
    return false
  }

  gameState.ap--

  const minister = gameState.cabinet[position]
  gameState.cabinet[position] = null
  gameState.ministersPool.push(minister)
  trimMinistersPoolToTarget()

  const positionNames = {
    defense: '国防部长',
    economy: '经济部长',
    foreign: '外交部长'
  }

  addLog(`你撤换了 ${minister.name} 的${positionNames[position]}职务`)
  return true
}

// 每月内阁结算
export function processCabinetMonthly() {
  const { defense, economy, foreign } = gameState.cabinet

  // 国防部长结算
  if (defense) {
    if (defense.monthly_effects) {
      updateStats(defense.monthly_effects)
    }
    // 能力影响军队忠诚：每月变动 = (ability - 5)
    const loyaltyChange = defense.ability - 5
    if (loyaltyChange !== 0) {
      gameState.militaryLoyalty = Math.max(0, Math.min(100, gameState.militaryLoyalty + loyaltyChange))
      if (Math.abs(loyaltyChange) >= 2) {
        addLog(`国防部长 ${defense.name} ${loyaltyChange > 0 ? '提振了' : '损害了'}军心（军队忠诚${loyaltyChange > 0 ? '+' : ''}${loyaltyChange}）`)
      }
    }

    // 低忠诚警告
    if (defense.loyalty < 3) {
      addLog(`⚠️ 国防部长 ${defense.name} 忠诚度极低，军队中流传着密谋的谣言...`)
      // 增加政变概率：暂时用怨气增加来模拟
      gameState.civilianAnger = Math.min(100, gameState.civilianAnger + 5)
    }

    // 普林斯·约翰逊特殊效果：背叛者
    if (defense.id === 'prince_johnson') {
      const betrayalRoll = Math.random()
      if (betrayalRoll < 0.3) {
        // 30% 概率背叛
        addLog(`🔪 普林斯·约翰逊背叛了你！他率领亲信部队发动了兵变！`)
        gameState.militaryLoyalty = Math.max(0, gameState.militaryLoyalty - 15)
        gameState.civilianAnger = Math.min(100, gameState.civilianAnger + 10)
        triggerScreenShake && triggerScreenShake(600)
      } else if (betrayalRoll < 0.6) {
        // 30% 概率警告
        addLog(`⚠️ 普林斯·约翰逊在军队中散布谣言，质疑你的领导...`)
        gameState.militaryLoyalty = Math.max(0, gameState.militaryLoyalty - 5)
      }
    }
  }

  // 经济部长结算
  if (economy) {
    if (economy.monthly_effects) {
      updateStats(economy.monthly_effects)
    }
    // 能力影响国库：每月自动增加 = ability * 20
    let income = economy.ability * 20

    // 应用石油危机倍率
    if (gameState.treasuryMultiplier && gameState.treasuryMultiplier !== 1) {
      const originalIncome = income
      income = Math.round(income * gameState.treasuryMultiplier)
      if (originalIncome !== income) {
        addLog(`⚠️ 受到全球经济危机影响，经济部长 ${economy.name} 的财政收入从 ${originalIncome} 降至 ${income}（${Math.round(gameState.treasuryMultiplier * 100)}%）`)
      }
    }

    gameState.treasury += income
    addLog(`经济部长 ${economy.name} 管理下，国库增加了 ${income}`)

    // 低忠诚贪污
    if (economy.loyalty < 4) {
      const embezzleAmount = Math.min(gameState.treasury, (4 - economy.loyalty) * 50)
      gameState.treasury -= embezzleAmount
      addLog(`💀 经济部长 ${economy.name} 贪污了 ${embezzleAmount}！（忠诚度太低）`)

      // 极低的忠诚还会偷瑞士银行
      if (economy.loyalty < 2 && gameState.swissBank > 0) {
        const stealAmount = Math.min(gameState.swissBank, 100)
        gameState.swissBank -= stealAmount
        addLog(`🔥 ${economy.name} 竟然从你的瑞士银行账户偷走了 ${stealAmount}！`)
      }
    }
  }

  // 外交部长结算（影响化缘成功率，在 begForAid 中处理）
  if (foreign) {
    if (foreign.monthly_effects) {
      updateStats(foreign.monthly_effects)
    }
    if (foreign.loyalty < 3) {
      addLog(`⚠️ 外交部长 ${foreign.name} 似乎在与外国势力暗中勾结...`)
    }
  }
}

// 获取外交部长化缘加成
export function getForeignAidBonus() {
  const foreign = gameState.cabinet.foreign
  if (!foreign) return { successRate: 1, critRate: 0 }

  // 能力影响成功率和暴击率
  const successRate = 0.8 + (foreign.ability * 0.02)  // 能力10时100%成功
  const critRate = foreign.ability * 0.05  // 能力10时50%暴击

  return { successRate, critRate }
}

// ==================== 政策系统 ====================

// 处理生效中的政策（支持月度效果和特殊效果 - Phase 21）
export function processActivePolicies() {
  if (gameState.activePolicies.length === 0) return

  const allPolicies = gameState.scenario.policies || []

  gameState.activePolicies.forEach(policyId => {
    const policy = allPolicies.find(p => p.id === policyId)
    if (!policy) return

    const { combinedEffects, synergyNotes } = buildPolicyMonthlyEffects(policy)
    if (Object.keys(combinedEffects).length > 0) {
      updateStats(combinedEffects)
      const synergySuffix = synergyNotes.length > 0
        ? `；${synergyNotes[0]}${synergyNotes.length > 1 ? '等联动生效' : ''}`
        : ''
      addLog(`📜 政策【${policy.name}】生效: ${formatPolicyEffect(combinedEffects)}${synergySuffix}`)
    }

    // 处理特殊效果（Phase 21：全面倒向凡士通的美关系下限）
    if (policy.special_effects?.usRelationMin !== undefined) {
      const minRelation = policy.special_effects.usRelationMin
      if (gameState.usRelation < minRelation) {
        gameState.usRelation = minRelation
        addLog(`🌿 【${policy.name}】特殊效果：美关系维持在 ${minRelation} 以上`)
      }
    }
  })
}

// 格式化政策效果显示（Phase 30：支持动态属性名称）
function formatPolicyEffect(effects) {
  const effectTexts = []
  Object.entries(effects).forEach(([key, value]) => {
    const sign = value > 0 ? '+' : ''
    // Phase 30: 使用动态属性名称
    const name = getStatDisplayName(key)
    effectTexts.push(`${name}${sign}${value}`)
  })
  return effectTexts.join(', ')
}

// 漏洞 #3 修复：处理延迟触发的事件队列
function processPendingEvents() {
  if (!gameState.pendingEvents || gameState.pendingEvents.length === 0) return

  const triggeredEvents = []
  const remainingEvents = []

  gameState.pendingEvents.forEach(pending => {
    // 检查是否到达触发时间
    const currentDate = gameState.year * 12 + gameState.month
    const triggerDate = pending.triggerYear * 12 + pending.triggerMonth

    if (currentDate >= triggerDate) {
      triggeredEvents.push(pending)
    } else {
      remainingEvents.push(pending)
    }
  })

  // 更新待处理事件列表（只保留未触发的）
  gameState.pendingEvents = remainingEvents

  // 触发事件
  triggeredEvents.forEach(pending => {
    if (pending.activateFlag) {
      setFlag(pending.activateFlag, true)
    }

    // 查找事件定义
    const event = gameState.scenario.random_events?.find(e => e.id === pending.eventId)
    if (event) {
      addLog(`⏰ 【${pending.source}】的连锁反应生效！触发事件：${event.title}`)
      // 激活勒索事件或加入活跃危机列表
      if (!gameState.activeUltimatums) gameState.activeUltimatums = []
      gameState.activeUltimatums.push({
        id: pending.eventId,
        deadline: event.deadline || 3,
        requirement: event.requirement,
        failure_effect: event.failure_effect,
        failure_log: event.failure_log
      })
    } else {
      // 如果是 fixed_event，直接触发
      const fixedEvent = gameState.scenario.fixed_events?.find(e => e.id === pending.eventId)
      if (fixedEvent) {
        addLog(`⏰ 【${pending.source}】的连锁反应生效！触发事件：${fixedEvent.title}`)
        // Fixed events 通过时间轴自动触发，这里添加一个标记或特殊处理
        // 由于 fixed events 是基于时间自动触发的，我们可以在 gameState 中添加一个标记
        if (!gameState.forcedFixedEvents) gameState.forcedFixedEvents = []
        gameState.forcedFixedEvents.push(pending.eventId)
      }
    }
  })
}

// 颁布政策（支持即时效果和触发事件 - Phase 21）
export function enactPolicy(policyId) {
  const allPolicies = gameState.scenario.policies || []
  const policy = allPolicies.find(p => p.id === policyId)

  if (!policy) {
    addLog('政策不存在！')
    return false
  }

  if (gameState.activePolicies.includes(policyId)) {
    addLog(`政策【${policy.name}】已在生效中！`)
    return false
  }

  if (gameState.ap < policy.cost_ap) {
    addLog('行动力不足，无法颁布政策！')
    return false
  }

  gameState.ap -= policy.cost_ap
  gameState.activePolicies.push(policyId)

  // 应用即时效果（Phase 21：种植园国有化等）
  if (policy.immediate_effects) {
    updateStats(policy.immediate_effects)
    addLog(`💥 【${policy.name}】即时效果触发！`)
  }

  // 触发后续事件（Phase 21：CIA制裁倒计时）
  if (policy.triggers?.event) {
    // 延迟触发事件
    const delay = policy.triggers.delay || 0
    if (delay > 0) {
      addLog(`⚠️ 【${policy.name}】将在 ${delay} 个月后触发连锁反应...`)
      // 漏洞 #3 修复：正确计算目标日期（考虑跨年）
      if (!gameState.pendingEvents) gameState.pendingEvents = []
      let targetMonth = gameState.month + delay
      let targetYear = gameState.year
      while (targetMonth > 12) {
        targetMonth -= 12
        targetYear++
      }
      gameState.pendingEvents.push({
        eventId: policy.triggers.event,
        triggerMonth: targetMonth,
        triggerYear: targetYear,
        source: policy.name,
        activateFlag: policy.triggers.activate_flag || null
      })
    } else {
      addLog(`⚠️ 【${policy.name}】触发了连锁事件！`)
    }
  }

  // 检查是否为专属国策
  if (policy.exclusive) {
    addLog(`📜 【专属国策】你颁布了【${policy.name}】！这是${policy.require_tag}国家独有的玩法！`)
  } else {
    addLog(`📜 你颁布了【${policy.name}】，每月将产生持续效果！`)
  }
  return true
}

// 废除政策
export function repealPolicy(policyId) {
  const index = gameState.activePolicies.indexOf(policyId)
  if (index === -1) {
    addLog('该政策未生效！')
    return false
  }

  if (gameState.ap < 1) {
    addLog('行动力不足，无法废除政策！')
    return false
  }

  gameState.ap -= 1
  const allPolicies = gameState.scenario.policies || []
  const policy = allPolicies.find(p => p.id === policyId)

  gameState.activePolicies.splice(index, 1)
  addLog(`🚫 你废除了【${policy?.name || policyId}】！`)
  return true
}

// 获取可用政策（支持国家标签筛选 - Phase 21）
export function getAvailablePolicies() {
  const allPolicies = gameState.scenario.policies || []
  const countryTags = gameState.scenario.tags || []

  return allPolicies.filter(p => {
    // 检查是否已激活
    if (gameState.activePolicies.includes(p.id)) return false

    // 检查是否需要特定国家标签
    if (p.require_tag && !countryTags.includes(p.require_tag)) {
      return false
    }

    return true
  })
}

// 获取国家标签专属政策（用于UI显示 - Phase 21）
export function getExclusivePolicies() {
  const allPolicies = gameState.scenario.policies || []
  return allPolicies.filter(p => p.exclusive && p.require_tag)
}

// ==================== 总统专属技能系统 ====================

// 获取当前总统的专属技能
export function getPresidentSkills() {
  const president = getCurrentPresident()
  if (!president || !president.active_skills) return []
  return president.active_skills
}

// 获取总统主题色
export function getPresidentThemeColor() {
  const president = getCurrentPresident()
  return president?.theme_color || '#FFD700'
}

// 检查技能是否在冷却中
export function isSkillOnCooldown(skillId) {
  return (gameState.skillCooldowns[skillId] || 0) > 0
}

// 获取技能冷却剩余回合
export function getSkillCooldown(skillId) {
  return gameState.skillCooldowns[skillId] || 0
}

// 使用总统专属技能
export function usePresidentSkill(skillId) {
  const president = getCurrentPresident()
  if (!president || !president.active_skills) {
    addLog('当前总统没有专属技能！')
    return { success: false, message: '当前总统没有专属技能' }
  }

  const skill = president.active_skills.find(s => s.id === skillId)
  if (!skill) {
    addLog('技能不存在！')
    return { success: false, message: '技能不存在' }
  }

  // Phase 37: 检查技能是否已解锁
  if (!isSkillUnlocked(skillId) && !checkSkillUnlockCondition(skill)) {
    addLog(`【${skill.name}】尚未觉醒！${skill.lock_desc || '需要满足特定条件才能解锁。'}`)
    return { success: false, message: '技能尚未觉醒' }
  }

  if (skill.require && !checkSkillCondition(skill.require)) {
    addLog(`【${skill.name}】当前条件不满足，无法使用！`)
    return { success: false, message: '技能条件不满足' }
  }

  // 检查冷却
  if (isSkillOnCooldown(skillId)) {
    const remaining = getSkillCooldown(skillId)
    addLog(`【${skill.name}】正在冷却中，还剩 ${remaining} 回合！`)
    return { success: false, message: `技能冷却中，还剩 ${remaining} 回合` }
  }

  // Phase 42: 在狠人模式下，消耗体力而非AP
  const mode = getGameMode()
  if (mode === 'hero') {
    const staminaCost = getHeroSkillStaminaCost(skill)
    if (gameState.stamina < staminaCost) {
      addLog(`体力不足！需要 ${staminaCost} 点体力，当前只有 ${gameState.stamina} 点。`)
      return { success: false, message: '体力不足' }
    }
    // 消耗体力
    gameState.stamina -= staminaCost
    addLog(`💪 消耗 ${staminaCost} 点体力 (剩余: ${gameState.stamina})`)
  } else {
    // 国家模式：使用传统AP
    if (gameState.ap < skill.cost_ap) {
      addLog(`行动力不足！需要 ${skill.cost_ap} AP，当前只有 ${gameState.ap} AP。`)
      return { success: false, message: '行动力不足' }
    }
    gameState.ap -= skill.cost_ap
  }

  // 应用效果
  if (skill.effects) {
    updateStats(skill.effects)
  }

  // Phase 35: 处理执念进度增加（独立于 effects 的 obsession 处理）
  if (skill.obsession_gain && gameState.obsession) {
    applyObsessionDelta(skill.obsession_gain)
  }

  // 设置冷却
  if (skill.cooldown && skill.cooldown > 0) {
    gameState.skillCooldowns[skillId] = skill.cooldown
  }

  // 添加日志
  if (skill.log) {
    addLog(`👑 【${skill.name}】${skill.log}`)
  } else {
    addLog(`👑 你使用了【${skill.name}】！`)
  }

  return { success: true, effects: skill.effects || {}, skill }
}

// 检查技能条件
function checkSkillCondition(requireStr) {
  if (!requireStr) return true

  // 解析条件字符串，如 "usRelation > 40"
  const match = requireStr.match(/(\w+)\s*([>=<]+)\s*(\d+)/)
  if (!match) return true

  const [, stat, operator, value] = match
  const currentValue = gameState[stat]
  const targetValue = parseInt(value)

  switch (operator.trim()) {
    case '>': return currentValue > targetValue
    case '>=': return currentValue >= targetValue
    case '<': return currentValue < targetValue
    case '<=': return currentValue <= targetValue
    case '==': return currentValue === targetValue
    default: return true
  }
}

// ==================== 黑市系统 (Phase 20) ====================

// 黑市商品配置
const BLACK_MARKET_ITEMS = {
  mercenaries: {
    id: 'mercenaries',
    name: '聘请南非雇佣兵',
    cost: 500,
    description: '全副武装的南非白人老兵，开着雌鹿直升机',
    effect: { militaryLoyalty: 80 }, // 设为80，不是加80
    log: '你用私人金库雇佣了全副武装的南非白人老兵，他们开着雌鹿直升机瞬间镇压了叛乱势头！',
    setValue: true // 标记为设置值而不是增加值
  },
  shills: {
    id: 'shills',
    name: '购买暗网水军洗白',
    cost: 300,
    description: '专业团队控制舆论，全网删帖控评',
    effect: { civilianAnger: -40 },
    log: '暗网水军开始全网删帖控评，平民怨气有所下降。',
    setValue: false
  },
  cia: {
    id: 'cia',
    name: '给 CIA 高管塞钱',
    cost: 400,
    description: '通过中间人向兰利的大人物递上信封',
    effect: { usRelation: 50 },
    log: '信封通过中间人递到了兰利，CIA对你的态度明显缓和。',
    setValue: false
  }
}

/**
 * 获取黑市商品列表
 * @returns {Array} 商品列表
 */
export function getBlackMarketItems() {
  return Object.values(BLACK_MARKET_ITEMS).map(item => ({
    ...item,
    canAfford: gameState.swissBank >= item.cost
  }))
}

/**
 * 购买黑市商品
 * @param {string} itemId - 商品ID
 * @returns {Object} 购买结果
 */
export function purchaseBlackMarketItem(itemId) {
  const item = BLACK_MARKET_ITEMS[itemId]
  if (!item) {
    return { success: false, message: '商品不存在' }
  }

  // 检查存款
  if (gameState.swissBank < item.cost) {
    addLog(`💀 黑市商人："穷鬼，没钱别来烦我！"`)
    return { success: false, message: '瑞士银行存款不足' }
  }

  // 扣除存款
  gameState.swissBank -= item.cost

  // 应用效果
  if (item.setValue) {
    // 直接设置值（如军队忠诚设为80）
    Object.entries(item.effect).forEach(([key, value]) => {
      gameState[key] = Math.max(0, Math.min(100, value))
    })
  } else {
    // 增加值
    updateStats(item.effect)
  }

  // 添加日志
  addLog(`💀 【黑市交易】${item.log}`)
  addLog(`💼 瑞士银行存款 -${item.cost}，剩余 ${gameState.swissBank}`)

  return { success: true, item, effects: item.effect }
}

/**
 * 检查是否可以逃亡
 * @returns {boolean}
 */
export function canEscape() {
  return gameState.swissBank >= 800
}

/**
 * 执行逃亡
 * @returns {Object} 逃亡结果
 */
export function executeEscape() {
  if (!canEscape()) {
    return { success: false, message: '存款不足，无法逃亡' }
  }

  const escapeCost = 800
  const remainingMoney = gameState.swissBank - escapeCost

  // 扣除逃亡费用
  gameState.swissBank = remainingMoney

  // 记录逃亡信息
  const escapeInfo = {
    cost: escapeCost,
    remainingMoney,
    year: gameState.year,
    month: gameState.month,
    presidentName: getCurrentPresident()?.name || '总统'
  }

  addLog(`✈️ 【逃亡】${escapeInfo.presidentName} 花费 $${escapeCost} 买通了逃亡航线！`)
  addLog(`🏦 带着剩余的 $${remainingMoney} 流亡海外...`)

  return {
    success: true,
    escapeInfo,
    ending: 'exile' // 流亡结局
  }
}

// ==================== Phase 33: 行囊与随从系统 (Hero Mode) ====================

function resolveCompanionTemplate(companionRef) {
  if (!companionRef) return null
  if (typeof companionRef === 'object' && companionRef.id) return companionRef

  const companionId = typeof companionRef === 'string' ? companionRef : companionRef?.id
  const scenarioCompanion = gameState.scenario?.companions?.find(companion => companion.id === companionId)
  if (scenarioCompanion) return scenarioCompanion

  const poolCompanion = gameState.scenario?.ministers_pool?.find(companion => companion.id === companionId)
  return poolCompanion || null
}

export function hasCompanion(companionId) {
  return gameState.companions.some(companion => companion.id === companionId)
}

export function addCompanion(companionRef) {
  const companion = resolveCompanionTemplate(companionRef)
  if (!companion?.id) {
    return { success: false, message: '无效的羁绊对象' }
  }

  if (hasCompanion(companion.id)) {
    return { success: false, message: '羁绊已存在' }
  }

  const companionData = {
    ...cloneStructuredData(companion),
    joinedAt: {
      year: gameState.year,
      month: gameState.month
    }
  }

  gameState.companions.push(companionData)
  addLog(`👥 【结识羁绊】${companionData.name}：${companionData.desc || '此人决定与你同行。'}`)
  return { success: true, companion: companionData }
}

export function removeCompanion(companionRef) {
  const companionId = typeof companionRef === 'string' ? companionRef : companionRef?.id
  const index = gameState.companions.findIndex(companion => companion.id === companionId)
  if (index === -1) {
    return { success: false, message: '羁绊不存在' }
  }

  const [removed] = gameState.companions.splice(index, 1)
  addLog(`💔 【羁绊断裂】${removed.name} 离开了你。`)
  return { success: true, companion: removed }
}

/**
 * 添加物品到行囊
 * @param {Object} item - 物品数据 { id, name, icon, type, passive?, desc }
 */
export function addItemToInventory(item) {
  if (!item || !item.id) {
    console.error('Invalid item:', item)
    return { success: false, message: '无效的物品' }
  }

  // 检查是否已存在相同物品
  const existingIndex = gameState.inventory.findIndex(i => i.id === item.id)
  if (existingIndex !== -1) {
    addLog(`🎒 【行囊】你获得了另一个 ${item.name}！`)
    return { success: false, message: '物品已存在' }
  }

  // 添加到行囊
  const inventoryItem = {
    ...item,
    acquiredAt: {
      year: gameState.year,
      month: gameState.month
    }
  }
  gameState.inventory.push(inventoryItem)

  addLog(`🎒 【获得物品】${item.icon} ${item.name}：${item.desc}`)

  return { success: true, item: inventoryItem }
}

/**
 * 从行囊中移除物品
 * @param {string} itemId - 物品ID
 */
export function removeItemFromInventory(itemId) {
  const index = gameState.inventory.findIndex(i => i.id === itemId)
  if (index === -1) {
    return { success: false, message: '物品不在行囊中' }
  }

  const item = gameState.inventory[index]
  gameState.inventory.splice(index, 1)

  addLog(`🗑️ 【失去物品】你失去了 ${item.icon} ${item.name}`)
  return { success: true, item }
}

/**
 * 获取行囊中所有物品
 * @returns {Array}
 */
export function getInventory() {
  return gameState.inventory || []
}

/**
 * 处理行囊物品的被动效果（每月结算）
 * Phase 33: 像政策一样每月自动生效
 */
export function processInventoryPassiveEffects() {
  if (!gameState.inventory || gameState.inventory.length === 0) return

  const mode = getGameMode()
  if (mode !== 'hero') return // 只有英雄模式使用行囊系统

  gameState.inventory.forEach(item => {
    if (!item.passive) return

    // 应用被动效果
    Object.entries(item.passive).forEach(([key, value]) => {
      if (gameState[key] !== undefined && typeof gameState[key] === 'number') {
        const oldValue = gameState[key]
        gameState[key] += value

        // 限制范围
        if (['militaryLoyalty', 'eliteSupport', 'civilianAnger', 'usRelation', 'suRelation'].includes(key)) {
          gameState[key] = Math.max(0, Math.min(100, gameState[key]))
        }

        // 只有变化较大时才显示日志
        if (Math.abs(value) >= 2) {
          const statName = getStatDisplayName(key)
          const sign = value > 0 ? '+' : ''
          addLog(`🎒 【${item.name}】效果：${statName}${sign}${value}`)
        }
      }
    })
  })
}

/**
 * 使用行囊中的物品（主动效果）
 * @param {string} itemId - 物品ID
 */
export function useInventoryItem(itemId) {
  const item = gameState.inventory.find(i => i.id === itemId)
  if (!item) {
    return { success: false, message: '物品不存在' }
  }

  // 检查是否有主动使用效果
  if (!item.active_effect) {
    return { success: false, message: '该物品没有主动使用效果' }
  }

  // 检查冷却
  if (item.cooldown_remaining && item.cooldown_remaining > 0) {
    return { success: false, message: `物品冷却中，还剩 ${item.cooldown_remaining} 回合` }
  }

  // 应用主动效果
  if (item.active_effect.effects) {
    updateStats(item.active_effect.effects)
  }

  // 设置冷却
  if (item.active_effect.cooldown) {
    item.cooldown_remaining = item.active_effect.cooldown
  }

  addLog(`🎒 【使用物品】${item.icon} ${item.name}：${item.active_effect.log || '物品效果已生效'}`)

  // 如果是消耗品，使用后移除
  if (item.consumable) {
    removeItemFromInventory(itemId)
  }

  return { success: true, item }
}

/**
 * 减少行囊物品的冷却时间（每回合调用）
 */
export function reduceInventoryCooldowns() {
  if (!gameState.inventory) return

  gameState.inventory.forEach(item => {
    if (item.cooldown_remaining && item.cooldown_remaining > 0) {
      item.cooldown_remaining--
    }
  })
}

// ==================== Phase 34: 死神轮盘与危机系统 ====================

/**
 * 执行轮盘判定（生死一瞬间）
 * @param {Object} rouletteConfig - { death_chance, survive_log, death_log, effects? }
 * @returns {Object} { survived: boolean, log: string }
 */
export function executeRoulette(rouletteConfig) {
  const { death_chance, survive_log, death_log, effects = {} } = rouletteConfig

  // 随机数判定
  const roll = Math.random()
  const survived = roll > death_chance

  if (survived) {
    // 存活
    addLog(`🎲 【生死轮盘】你活下来了！（掷出 ${(roll * 100).toFixed(1)}%，需要 >${(death_chance * 100).toFixed(1)}%）`)
    if (survive_log) {
      addLog(`✅ ${survive_log}`)
    }
    // 应用存活效果
    if (effects.survive) {
      updateStats(effects.survive)
    }
    return { survived: true, log: survive_log }
  } else {
    // 死亡
    addLog(`🎲 【生死轮盘】命运之轮停在了死亡！（掷出 ${(roll * 100).toFixed(1)}%）`)
    if (death_log) {
      addLog(`💀 ${death_log}`)
    }
    return { survived: false, log: death_log }
  }
}

/**
 * 检查是否拥有指定物品
 * @param {string} itemId - 物品ID
 * @returns {boolean}
 */
export function hasInventoryItem(itemId) {
  return gameState.inventory.some(item => item.id === itemId)
}

/**
 * 获取危险等级颜色
 * @returns {string} CSS颜色类
 */
export function getDangerLevelColor() {
  const danger = gameState.dangerLevel || 0
  if (danger >= 80) return 'text-red-600'
  if (danger >= 60) return 'text-orange-500'
  if (danger >= 40) return 'text-yellow-500'
  return 'text-green-500'
}

/**
 * 检查危险等级警告状态
 * @returns {boolean}
 */
export function isDangerWarning() {
  return (gameState.dangerLevel || 0) >= 80
}

/**
 * 处理危机事件选择
 * @param {Object} choice - 玩家选择
 * @returns {Object} 处理结果
 */
export function processCrisisChoice(choice) {
  if (!choice) return { success: false }

  // Phase 34: 检查物品需求
  if (choice.require_item) {
    if (!hasInventoryItem(choice.require_item)) {
      return {
        success: false,
        message: `需要物品: ${choice.require_item}`,
        blocked: true
      }
    }
  }

  const result = { success: true, survived: true }

  // Phase 34: 处理轮盘判定
  if (choice.effects?.trigger_roulette) {
    const roulette = choice.effects.trigger_roulette
    const rouletteResult = executeRoulette(roulette)
    result.roulette = rouletteResult

    if (!rouletteResult.survived) {
      result.survived = false
      result.gameOver = true
      result.reason = roulette.death_log || '壮志未酬身先死'
      return result
    }
  }

  // Phase 34: 处理移除物品
  if (choice.effects?.remove_item) {
    const itemId = choice.effects.remove_item
    const item = gameState.inventory.find(i => i.id === itemId)
    if (item) {
      removeItemFromInventory(itemId)
      result.removedItem = item
    }
  }

  // 应用其他效果
  const effects = { ...choice.effects }
  delete effects.trigger_roulette
  delete effects.remove_item

  if (Object.keys(effects).length > 0) {
    updateStats(effects)
    result.effects = effects
  }

  // 添加日志
  if (choice.log) {
    addLog(choice.log)
  }

  return result
}
