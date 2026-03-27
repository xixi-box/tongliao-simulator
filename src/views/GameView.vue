<script setup>
import { ref, computed, watch } from 'vue'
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
  goHome,
  appointMinister,
  dismissMinister,
  refreshMinistersPool,
  enactPolicy,
  repealPolicy,
  getAvailablePolicies,
  timeJump,
  getPresidentSkills,
  getPresidentThemeColor,
  usePresidentSkill,
  isSkillOnCooldown,
  getSkillCooldown,
  purchaseBlackMarketItem,
  executeEscape,
  checkStateParalysis
} from '../stores/gameStore.js'
import { drawRandomEvent, handleEventChoice, checkChoiceRequire, processUltimatums, checkFixedEvents } from '../stores/eventEngine.js'
import { showFloatingText } from '../composables/useFloatingText.js'
import { isShaking, triggerScreenShake } from '../composables/useScreenShake.js'
import { dailyState, triggerNewsForTest, readNews } from '../stores/tongliaoDaily.js'
import { getFuzzyStat, formatFuzzyEffects, getFuzzyChange } from '../utils/fuzzyStats.js'
import FloatingTextLayer from '../components/FloatingTextLayer.vue'
import TimeJumpOverlay from '../components/TimeJumpOverlay.vue'
import PresidentExitOverlay from '../components/PresidentExitOverlay.vue'
import TongliaoDailyModal from '../components/TongliaoDailyModal.vue'
import PresidentSkillPanel from '../components/PresidentSkillPanel.vue'
import BlackMarketModal from '../components/BlackMarketModal.vue'
import EscapeOptionModal from '../components/EscapeOptionModal.vue'

const currentPresident = computed(() => getCurrentPresident())
const currentPresidentSkills = computed(() => getPresidentSkills())
const currentAP = computed(() => gameState.ap)
// Phase 21: 使用 getAvailablePolicies 来支持标签筛选
const availablePolicies = computed(() => getAvailablePolicies())
const showEventModal = ref(false)
const currentEvent = ref(null)
const showCoupModal = ref(false)
const coupInfo = ref(null)
const showRedOverlay = ref(false)
const activeDepartment = ref('cabinet') // 'cabinet', 'finance', 'defense', 'diplomacy'
const isFastForwarding = ref(false) // 快进中状态

// 时间跳跃状态
const showTimeJump = ref(false)
const timeJumpData = ref({
  startYear: 1971,
  targetYear: 1971,
  text: ''
})

// 总统退场状态
const showPresidentExit = ref(false)
const presidentExitData = ref({
  exitType: 'resignation',
  oldPresidentName: '',
  nextPresidentName: '',
  nextPresidentId: null
})

// 通辽日报状态
const showDailyModal = ref(false)

// Phase 20: 黑市状态
const showBlackMarket = ref(false)

// Phase 20: 逃亡选项状态
const showEscapeOption = ref(false)
const escapeData = ref({
  canEscape: false,
  exitType: 'assassination',
  nextPresidentId: null
})

// Phase 23: 国家瘫痪状态警告
const showParalysisWarning = ref(false)
const paralysisInfo = ref({
  reason: '',
  message: ''
})

// Phase 24: 新总统上任弹窗
const showTakeOfficeModal = ref(false)
const takeOfficeData = ref({
  presidentName: '',
  presidentTitle: '',
  presidentPortrait: '',
  themeColor: '',
  message: ''
})

// 监听日报状态变化
watch(() => dailyState.hasUnreadNews, (hasNews) => {
  if (hasNews && dailyState.currentNews) {
    showDailyModal.value = true
  }
})

// 当前选中的职位
const selectedPosition = ref(null) // 'defense', 'economy', 'foreign'
const positionNames = {
  defense: '国防部长',
  economy: '经济部长',
  foreign: '外交部长'
}

// 获取部长颜色
function getMinisterColor(minister) {
  if (!minister) return 'text-gray-400'
  const score = minister.ability + minister.loyalty
  if (score >= 16) return 'text-green-400' // 高能力高忠诚
  if (score >= 10) return 'text-yellow-400' // 中等
  return 'text-red-400' // 低能力或低忠诚
}

// 获取部长评价
function getMinisterRating(minister) {
  if (!minister) return '空缺'
  if (minister.ability >= 8 && minister.loyalty >= 8) return '⭐⭐⭐ 国之栋梁'
  if (minister.ability >= 8 && minister.loyalty <= 3) return '⚠️ 硬核狠人'
  if (minister.ability <= 3 && minister.loyalty >= 8) return '🐕 忠诚废物'
  if (minister.ability <= 3 && minister.loyalty <= 3) return '💀 又菜又反'
  if (minister.abstractness >= 8) return '🌀 极度抽象'
  return '😐 中庸之辈'
}

// Refs for floating text targets
const treasuryRef = ref(null)
const swissRef = ref(null)
const angerRef = ref(null)
const loyaltyRef = ref(null)
const supportRef = ref(null)
const usRelationRef = ref(null)
const suRelationRef = ref(null)

function getBarColorClass(value, type) {
  if (type === 'anger') {
    if (value >= 80) return 'bg-red-600'
    if (value >= 50) return 'bg-orange-500'
    return 'bg-yellow-500'
  }
  if (type === 'loyalty') {
    if (value >= 70) return 'bg-green-500'
    if (value >= 40) return 'bg-yellow-500'
    return 'bg-red-500'
  }
  return 'bg-blue-500'
}

// ========== 财政部操作 ==========
function collectTaxes() {
  if (gameState.ap < 1) return
  gameState.ap--
  gameState.treasury += 200
  gameState.civilianAnger = Math.min(100, gameState.civilianAnger + 15)
  gameState.eliteSupport = Math.max(0, gameState.eliteSupport - 5)

  if (treasuryRef.value) showFloatingText(treasuryRef.value, 200, 'treasury')
  if (angerRef.value) showFloatingText(angerRef.value, 15, 'anger')
  if (supportRef.value) showFloatingText(supportRef.value, -5, 'support')

  addLog('你下令横征暴敛，国库充盈了，但百姓苦不堪言。')
  checkEndConditions()
}

function embezzleMoney() {
  if (gameState.ap < 1 || gameState.treasury < 100) return
  gameState.ap--
  gameState.treasury -= 100
  gameState.swissBank += 150
  gameState.eliteSupport = Math.max(0, gameState.eliteSupport - 10)

  if (treasuryRef.value) showFloatingText(treasuryRef.value, -100, 'treasury')
  if (swissRef.value) showFloatingText(swissRef.value, 150, 'swiss')
  if (supportRef.value) showFloatingText(supportRef.value, -10, 'support')

  addLog('你把国库资金洗进了瑞士银行账户，权贵们对你更加不信任。')
  checkEndConditions()
}

// ========== 国防部操作 ==========
function rewardMilitary() {
  if (gameState.ap < 1 || gameState.treasury < 150) return
  gameState.ap--
  gameState.treasury -= 150
  gameState.militaryLoyalty = Math.min(100, gameState.militaryLoyalty + 20)

  if (treasuryRef.value) showFloatingText(treasuryRef.value, -150, 'treasury')
  if (loyaltyRef.value) showFloatingText(loyaltyRef.value, 20, 'loyalty')

  addLog('你给军队发放了双倍津贴，士兵们高呼总统万岁。')
  checkEndConditions()
}

function bloodyPurge() {
  if (gameState.ap < 2) return
  gameState.ap -= 2

  // 50% 概率恢复忠诚，50% 概率直接政变
  const roll = Math.random()
  if (roll > 0.5) {
    // 成功：恢复忠诚
    gameState.militaryLoyalty = Math.min(100, gameState.militaryLoyalty + 30)
    if (loyaltyRef.value) showFloatingText(loyaltyRef.value, 30, 'loyalty')
    addLog('血腥清洗成功！反对者被清除，军队重新效忠于你。')
  } else {
    // 失败：直接触发政变条件（大幅降低忠诚）
    gameState.militaryLoyalty = Math.max(0, gameState.militaryLoyalty - 40)
    if (loyaltyRef.value) showFloatingText(loyaltyRef.value, -40, 'loyalty')
    addLog('清洗失败！军队哗变，政变一触即发！')
    triggerScreenShake(600)
  }

  checkEndConditions()
}

// ========== 外交部操作 ==========
function denounceUS() {
  if (gameState.ap < 1) return
  gameState.ap--
  gameState.usRelation = Math.max(0, gameState.usRelation - 25)

  // 检查苏修是否已解体
  if (gameState.suRelationLocked) {
    // 苏联已解体，痛斥美帝不会增加苏联好感度
    addLog('你痛斥美帝霸权主义！但苏联已经没了，没人给你撑腰...')
  } else {
    gameState.suRelation = Math.min(100, gameState.suRelation + 20)
    if (suRelationRef.value) showFloatingText(suRelationRef.value, 20, 'relation')
    addLog('你痛斥美帝霸权主义！苏联对你的好感增加了。')
  }

  if (usRelationRef.value) showFloatingText(usRelationRef.value, -25, 'relation')
  checkEndConditions()
}

function denounceSU() {
  if (gameState.ap < 1) return

  // 检查苏修关系是否锁定（冷战结束）
  if (gameState.suRelationLocked) {
    addLog('❌ 苏联都没了，你去哪痛斥？')
    return
  }

  gameState.ap--
  gameState.suRelation = Math.max(0, gameState.suRelation - 25)
  gameState.usRelation = Math.min(100, gameState.usRelation + 20)

  if (suRelationRef.value) showFloatingText(suRelationRef.value, -25, 'relation')
  if (usRelationRef.value) showFloatingText(usRelationRef.value, 20, 'relation')

  addLog('你痛斥苏修帝国主义！美国对你的好感增加了。')
  checkEndConditions()
}

// ========== 回合控制 ==========
async function handleNextTurn(months = 1) {
  checkCoup()
  if (showCoupModal.value) return

  // 快进模式
  if (months > 1) {
    isFastForwarding.value = true

    for (let i = 0; i < months; i++) {
      // 执行单月（快进模式专用）
      const eventTriggered = await processFastForwardMonth()

      // 如果遇到历史事件，立即中断快进
      if (eventTriggered) {
        addLog(`⏸️ 快进中断：遭遇历史事件！`)
        break
      }

      // 检查游戏结束
      const gameOver = checkGameOver()
      if (gameOver.isOver) {
        showGameOver(gameOver.reason)
        isFastForwarding.value = false
        return
      }
    }

    isFastForwarding.value = false
    addLog(`✅ 快进结束`)
  } else {
    // 标准模式（1个月）- 直接调用 processSingleTurn，它会处理事件
    await processSingleTurn()
  }
}

// 快进单月处理（只被真实历史事件打断）
async function processFastForwardMonth() {
  // 使用 store 中的 nextTurn 执行单月
  nextTurn(1)

  // 短暂延迟让UI有响应时间
  await new Promise(resolve => setTimeout(resolve, 10))

  // 只检查真实历史事件（fixed_events），这是唯一可以打断快进的事件
  const fixedEvent = checkFixedEvents()
  if (fixedEvent) {
    currentEvent.value = fixedEvent
    showEventModal.value = true
    addLog(`🏛️ 历史时刻：${fixedEvent.title}`)
    return true // 打断快进
  }

  // 随机事件不触发弹窗，只在后台静默处理（模拟自动选择第一个选项）
  const randomEvent = drawRandomEvent()
  if (randomEvent) {
    // 随机事件不显示弹窗，直接应用效果
    if (randomEvent.choices && randomEvent.choices.length > 0) {
      const choice = randomEvent.choices[0]
      // 直接应用效果，不显示弹窗
      if (choice.effects) {
        updateStats(choice.effects)
      }
      if (choice.log) {
        addLog(`📰 ${randomEvent.title}：${choice.log}`)
      } else {
        addLog(`📰 ${randomEvent.title}`)
      }
    }
  }

  return false // 继续快进
}

// 标准单月处理（返回是否遇到事件）
async function processSingleTurn() {
  checkCoup()
  if (showCoupModal.value) return true

  // 使用 store 中的 nextTurn 执行单月
  nextTurn(1)

  // Phase 23: 检查国家瘫痪状态
  const paralysis = checkStateParalysis()
  if (paralysis.paralyzed) {
    showParalysisWarning.value = true
    paralysisInfo.value = {
      reason: paralysis.reason,
      message: paralysis.message
    }
  }

  checkCoup()
  if (showCoupModal.value) return true

  const gameOver = checkGameOver()
  if (gameOver.isOver) {
    showGameOver(gameOver.reason)
    return true
  }

  // 优先检查固定时间事件（史实时间轴）
  const fixedEvent = checkFixedEvents()
  if (fixedEvent) {
    currentEvent.value = fixedEvent
    showEventModal.value = true
    addLog(`🏛️ 历史时刻：${fixedEvent.title}`)
    return true
  }

  // 检查随机事件
  const event = drawRandomEvent()
  if (event) {
    currentEvent.value = event
    showEventModal.value = true
    return true
  }

  // 短暂延迟让UI有响应时间
  await new Promise(resolve => setTimeout(resolve, 50))

  return false
}

function selectEventChoice(choice) {
  const { canChoose } = checkChoiceRequire(choice)
  if (!canChoose) return

  const result = handleEventChoice(currentEvent.value, choice)
  showEventModal.value = false
  currentEvent.value = null

  // 处理总统退场
  if (result && result.presidentExit) {
    const { exitType, nextPresidentId, canEscape } = result.presidentExit

    // Phase 20: 如果可以逃亡，显示逃亡选项
    if (canEscape && exitType === 'assassination') {
      escapeData.value = {
        canEscape: true,
        exitType,
        nextPresidentId
      }
      showEscapeOption.value = true
      return // 等待用户选择
    }

    const oldPres = currentPresident.value
    const newPres = nextPresidentId ? gameState.scenario.presidents.find(p => p.id === nextPresidentId) : null

    // 设置退场数据并显示退场动画
    presidentExitData.value = {
      exitType: exitType || 'resignation',
      oldPresidentName: oldPres?.name || '',
      nextPresidentName: newPres?.name || '',
      nextPresidentId: nextPresidentId
    }
    showPresidentExit.value = true
    return // 等待退场动画完成后再继续
  }

  // 处理时间跳跃
  if (result && result.timeJump) {
    triggerTimeJump(result.timeJump.year, result.timeJump.month, result.timeJump.text)
  } else {
    checkEndConditions()
  }
}

function checkCoup() {
  const overthrow = checkPresidentOverthrow()
  if (overthrow && overthrow.triggered) {
    // 检查是否有下一任总统
    if (!overthrow.nextPresidentId) {
      // 没有下一任，直接游戏结束
      showGameOver(`${overthrow.oldPresident.name} 被推翻，但没有继任者。国家陷入无政府状态！`)
      return
    }

    const newPres = gameState.scenario.presidents.find(p => p.id === overthrow.nextPresidentId)
    if (newPres) {
      coupInfo.value = {
        oldPresident: overthrow.oldPresident,
        newPresident: newPres,
        coupLeader: overthrow.coupLeader,
        coupType: overthrow.coupType
      }
      triggerScreenShake(800)
      showRedOverlay.value = true
      showCoupModal.value = true
      addLog(`⚠️ ${overthrow.oldPresident.name} 政权不稳！政变一触即发！`)
      if (overthrow.coupLeader) {
        addLog(`🔪 政变发动者：${overthrow.coupLeader.name}（${overthrow.coupLeader.position || '国防部长'}）`)
      }
    }
  }
}

function handleTakeOver() {
  if (coupInfo.value) {
    const coupData = {
      coupLeader: coupInfo.value.coupLeader,
      coupType: coupInfo.value.coupType
    }
    const newPres = switchPresident(coupInfo.value.newPresident.id, coupData)
    if (newPres) {
      addLog(`🔥 ${coupInfo.value.oldPresident.name} 被推翻，${newPres.name} 接管政权！`)
      addLog(`💀 过渡惩罚：国库减半，平民怨气调整`)
    }
  }
  showCoupModal.value = false
  showRedOverlay.value = false
  coupInfo.value = null
}

function checkEndConditions() {
  checkCoup()
  if (showCoupModal.value) return

  const gameOver = checkGameOver()
  if (gameOver.isOver) {
    showGameOver(gameOver.reason)
    return
  }
}

// 触发时间跳跃（用于事件中的 time_jump 效果）
function triggerTimeJump(targetYear, targetMonth, text) {
  timeJumpData.value = {
    startYear: gameState.year,
    targetYear: targetYear,
    text: text || '历史的车轮滚滚向前...'
  }
  showTimeJump.value = true

  // 执行时间跳跃（后台计算）
  timeJump(targetYear, targetMonth, text)
}

// 时间跳跃完成回调
function onTimeJumpComplete() {
  showTimeJump.value = false
  // 时间跳跃完成后，继续游戏
  checkCoup()
  checkEndConditions()
}

// 总统退场完成回调
function onPresidentExitComplete() {
  showPresidentExit.value = false
  const { exitType, nextPresidentId } = presidentExitData.value

  if (nextPresidentId) {
    // 执行总统切换
    const newPres = switchPresident(nextPresidentId, { exitType })
    if (newPres) {
      addLog(`🔥 ${exitType === 'assassination' ? '前任总统被刺杀' : exitType === 'coup' ? '前任总统被推翻' : '前任总统辞职'}，${newPres.name} 接管政权！`)

      // Phase 24: 显示新总统上任弹窗
      const onTakeOffice = newPres.on_take_office
      if (onTakeOffice && onTakeOffice.message) {
        takeOfficeData.value = {
          presidentName: newPres.name,
          presidentTitle: newPres.title,
          presidentPortrait: newPres.portrait,
          themeColor: newPres.theme_color || '#FFD700',
          message: onTakeOffice.message
        }
        showTakeOfficeModal.value = true
      }
    }
  } else {
    // 没有继任者，游戏结束
    showGameOver(`总统${exitType === 'resignation' ? '辞职' : '被杀'}，国家陷入混乱！`)
  }
}

// 总统退场导致游戏结束
function onPresidentExitGameOver() {
  showPresidentExit.value = false
  const { exitType } = presidentExitData.value
  showGameOver(`总统${exitType === 'resignation' ? '辞职' : '被杀'}，国家陷入混乱！`)
}

// ========== Phase 20: 逃亡选项处理 ==========

// 选择逃亡
function onChooseEscape() {
  showEscapeOption.value = false

  // 执行逃亡
  const result = executeEscape()
  if (result.success) {
    // 显示逃亡结局
    showGameOver('你带着黑金成功逃亡海外，安享晚年！')
  }
}

// 选择死亡（放弃逃亡）
function onChooseDeath() {
  showEscapeOption.value = false

  // 正常处理总统退场
  const { nextPresidentId } = escapeData.value
  const oldPres = currentPresident.value
  const newPres = nextPresidentId ? gameState.scenario.presidents.find(p => p.id === nextPresidentId) : null

  presidentExitData.value = {
    exitType: 'assassination',
    oldPresidentName: oldPres?.name || '',
    nextPresidentName: newPres?.name || '',
    nextPresidentId: nextPresidentId
  }
  showPresidentExit.value = true
}

// 黑市购买处理
function handleBlackMarketPurchase(itemId) {
  const result = purchaseBlackMarketItem(itemId)
  if (result.success) {
    // 显示效果浮动文字
    if (result.effects) {
      Object.entries(result.effects).forEach(([key, value]) => {
        const refMap = {
          treasury: treasuryRef,
          swissBank: swissRef,
          civilianAnger: angerRef,
          militaryLoyalty: loyaltyRef,
          eliteSupport: supportRef,
          usRelation: usRelationRef,
          suRelation: suRelationRef
        }
        const ref = refMap[key]
        if (ref && ref.value) {
          showFloatingText(ref.value, value, key === 'civilianAnger' ? 'anger' : key === 'treasury' ? 'treasury' : 'loyalty')
        }
      })
    }
    checkEndConditions()
  }
}

function handleQuit() {
  if (confirm('确定要退出到主菜单吗？当前进度将丢失。')) {
    goHome()
  }
}

function testCoup() {
  gameState.civilianAnger = 90
  checkCoup()
}

function testDoeCoup() {
  gameState.usRelation = 15
  checkCoup()
}

// 测试军队勒索事件
function testMilitaryUltimatum() {
  gameState.militaryLoyalty = 25
  addLog('🧪 测试：军队忠诚已降至25，下回合可能触发军队最后通牒')
}

// 测试权贵勒索事件
function testEliteUltimatum() {
  gameState.eliteSupport = 15
  addLog('🧪 测试：权贵支持已降至15，下回合可能触发权贵逼宫')
}

// 测试美国勒索事件
function testUSUltimatum() {
  gameState.usRelation = 15
  gameState.suRelation = 40
  addLog('🧪 测试：美关系15，苏关系40，下回合可能触发美国最后警告')
}

// 测试时间跳跃
function testTimeJump() {
  triggerTimeJump(1997, 7, '1980年4月...多伊政变成功...随后是长达7年的军阀混战...无数平民在战火中流离失所...国家陷入无政府状态...')
}

// 测试总统退场动画
function testPresidentExit(type) {
  const oldPres = currentPresident.value
  const exitTypes = {
    assassination: { name: '遇刺测试', nextId: 'doe' },
    coup: { name: '政变测试', nextId: 'doe' },
    election: { name: '选举测试', nextId: null },
    resignation: { name: '辞职测试', nextId: null }
  }
  const config = exitTypes[type] || exitTypes.resignation
  const nextPres = config.nextId ? gameState.scenario.presidents.find(p => p.id === config.nextId) : null

  presidentExitData.value = {
    exitType: type,
    oldPresidentName: oldPres?.name || '测试总统',
    nextPresidentName: nextPres?.name || '',
    nextPresidentId: config.nextId
  }
  showPresidentExit.value = true
}

// 测试历史事件
function testHistoricalEvent() {
  // 获取所有历史事件
  const historicalEvents = gameState.scenario.fixed_events?.filter(e => e.is_historical)
  if (historicalEvents && historicalEvents.length > 0) {
    // 随机选择一个历史事件
    const randomEvent = historicalEvents[Math.floor(Math.random() * historicalEvents.length)]
    currentEvent.value = randomEvent
    showEventModal.value = true
    addLog(`🧪 测试历史事件：${randomEvent.title}`)
  } else {
    addLog('❌ 未找到历史事件')
  }
}

// 测试通辽日报
function testTongliaoDaily() {
  // 随机选择一个有新闻的日期
  const testDates = [
    { year: 1972, month: 2 },  // 尼克松访华
    { year: 1973, month: 10 }, // 赎罪日战争
    { year: 1975, month: 4 },  // 西贡陷落
    { year: 1979, month: 12 }, // 苏联入侵阿富汗
    { year: 1983, month: 3 },  // 星球大战计划
    { year: 1987, month: 12 }, // 中导条约
    { year: 1988, month: 2 },  // 苏联从阿富汗撤军
    { year: 1989, month: 11 }, // 柏林墙倒塌
    { year: 1991, month: 12 }, // 苏联解体
  ]
  const randomDate = testDates[Math.floor(Math.random() * testDates.length)]
  triggerNewsForTest(randomDate.year, randomDate.month)
  showDailyModal.value = true
  addLog(`🧪 测试通辽日报：${randomDate.year}年${randomDate.month}月`)
}

// 测试简报（fallback新闻）
function testFallbackNews() {
  // 使用一个没有特定新闻的日期来触发fallback
  triggerNewsForTest(1975, 6)  // 1975年6月没有特定新闻
  // 强制设置为fallback（因为1975-6可能恰好有新闻）
  if (dailyState.currentNews) {
    dailyState.currentNews.isFallback = true
  }
  showDailyModal.value = true
  addLog('🧪 测试简报：随机国际简讯')
}

// ========== Phase 18: 世界局势影响测试 ==========

// 测试情景 A：冷战结束
function testColdWarEnd() {
  // 触发苏联解体新闻
  triggerNewsForTest(1991, 12)
  showDailyModal.value = true
  addLog('🧪 测试冷战结束：苏联解体，世界格局剧变！')
}

// 测试情景 B：石油危机
function testOilCrisis() {
  // 触发石油危机新闻
  triggerNewsForTest(1973, 10)
  showDailyModal.value = true
  addLog('🧪 测试石油危机：全球经济遭受重创！')
}

// 测试情景 C：凡士通利润
function testFirestoneProfits() {
  // 模拟凡士通公司利润新闻效果
  gameState.eliteSupport = Math.min(100, gameState.eliteSupport + 20)
  addLog('🟣 【跨国资本】凡士通公司在你的国家大赚特赚，权贵阶层欢欣鼓舞！')
  addLog('权贵支持 +20')
}

// 血腥清洗政变发动者
function purgeCoupLeader(position) {
  const minister = gameState.cabinet[position]
  if (!minister || !minister.isCoupLeader) {
    addLog('该职位没有政变发动者！')
    return
  }
  if (gameState.ap < 2) {
    addLog('行动力不足，无法清洗！')
    return
  }

  gameState.ap -= 2

  // 50%概率成功清洗，50%概率被反杀
  const roll = Math.random()
  if (roll > 0.5) {
    // 成功清洗
    gameState.cabinet[position] = null
    gameState.ministersPool.push(minister)
    addLog(`🗡️ 你成功处决了 ${minister.name}！这个叛徒得到了应有的下场。`)
    triggerScreenShake(400)
  } else {
    // 清洗失败，被反杀
    gameState.militaryLoyalty = Math.max(0, gameState.militaryLoyalty - 30)
    addLog(`🔥 清洗失败！${minister.name} 先发制人，你的忠诚卫队遭到重创！`)
    triggerScreenShake(800)
    // 增加怨气
    gameState.civilianAnger = Math.min(100, gameState.civilianAnger + 15)
  }
}

function getLogType(log) {
  if (log.includes('---')) return 'month'
  if (log.includes('🟣')) return 'world'
  if (log.includes('🔥') || log.includes('💀')) return 'coup'
  if (log.includes('⚠️')) return 'warning'
  if (log.includes('清洗') || log.includes('效忠') || log.includes('痛斥')) return 'action'
  if (log.includes('国库') || log.includes('收税') || log.includes('贪污')) return 'finance'
  if (log.includes('政策')) return 'policy'
  return 'normal'
}

// 格式化政策效果显示
function formatUltimatumReq(req) {
  if (!req) return ''
  // 简单的格式化
  return req
    .replace(/treasury/g, '国库')
    .replace(/eliteSupport/g, '权贵支持')
    .replace(/militaryLoyalty/g, '军队忠诚')
    .replace(/>=/g, '≥')
    .replace(/<=/g, '≤')
    .replace(/&&/g, '且')
}

function formatPolicyEffect(effects) {
  if (!effects) return ''
  const effectTexts = []
  Object.entries(effects).forEach(([key, value]) => {
    const sign = value > 0 ? '+' : ''
    const nameMap = {
      treasury: '国库',
      civilianAnger: '怨气',
      militaryLoyalty: '军队忠诚',
      eliteSupport: '权贵支持',
      usRelation: '美关系',
      suRelation: '苏关系',
      abstractness: '抽象度'
    }
    effectTexts.push(`${nameMap[key] || key}${sign}${value}`)
  })
  return effectTexts.join(', ')
}

// ========== Phase 19: 总统技能处理 ==========
function onSkillUsed({ skill, result }) {
  // 显示技能效果浮动文字
  if (result.effects) {
    Object.entries(result.effects).forEach(([key, value]) => {
      const refMap = {
        treasury: treasuryRef,
        swissBank: swissRef,
        civilianAnger: angerRef,
        militaryLoyalty: loyaltyRef,
        eliteSupport: supportRef,
        usRelation: usRelationRef,
        suRelation: suRelationRef
      }
      const ref = refMap[key]
      if (ref && ref.value) {
        showFloatingText(ref.value, value, key === 'civilianAnger' ? 'anger' : key === 'treasury' ? 'treasury' : 'loyalty')
      }
    })
  }

  // 检查游戏结束条件
  checkEndConditions()
}
</script>

<template>
  <div class="min-h-screen bg-gray-900 text-gray-100 p-4" :class="{ 'screen-shake': isShaking }">
    <!-- Floating Text Layer -->
    <FloatingTextLayer />

    <!-- Red Overlay for Coup -->
    <Transition name="fade">
      <div v-if="showRedOverlay && !showCoupModal && !showTimeJump"
        class="fixed inset-0 z-40 bg-red-900/60 pointer-events-none"></div>
    </Transition>

    <!-- Blocking Overlay for Daily News -->
    <Transition name="fade">
      <div v-if="dailyState.hasUnreadNews && !showDailyModal"
        class="fixed inset-0 z-35 bg-black/70 backdrop-blur-sm flex items-center justify-center">
        <div class="text-center">
          <div class="text-6xl mb-4 animate-bounce">📰</div>
          <h2 class="text-2xl font-bold text-[#f5f0e6] mb-2">《通辽日报》新刊已到！</h2>
          <p class="text-gray-400 mb-6">请先阅读报纸才能继续操作</p>
          <button @click="showDailyModal = true"
            class="px-8 py-3 bg-[#8b4513] hover:bg-[#6b3410] text-[#f5f0e6] rounded-lg font-bold transition-colors shadow-lg animate-pulse">
            立即阅读
          </button>
        </div>
      </div>
    </Transition>

    <!-- Time Jump Overlay -->
    <TimeJumpOverlay
      :show="showTimeJump"
      :start-year="timeJumpData.startYear"
      :target-year="timeJumpData.targetYear"
      :text="timeJumpData.text"
      @complete="onTimeJumpComplete"
    />

    <!-- President Exit Overlay -->
    <PresidentExitOverlay
      :show="showPresidentExit"
      :exit-type="presidentExitData.exitType"
      :old-president-name="presidentExitData.oldPresidentName"
      :next-president-name="presidentExitData.nextPresidentName"
      :next-president-id="presidentExitData.nextPresidentId"
      @continue="onPresidentExitComplete"
      @gameOver="onPresidentExitGameOver"
    />

    <!-- Tongliao Daily Modal -->
    <TongliaoDailyModal
      :show="showDailyModal"
      @close="showDailyModal = false"
    />

    <!-- Phase 20: Black Market Modal -->
    <BlackMarketModal
      :show="showBlackMarket"
      :swiss-bank="gameState.swissBank"
      @close="showBlackMarket = false"
      @purchase="handleBlackMarketPurchase"
    />

    <!-- Phase 20: Escape Option Modal -->
    <EscapeOptionModal
      :show="showEscapeOption"
      :swiss-bank="gameState.swissBank"
      @escape="onChooseEscape"
      @die="onChooseDeath"
    />

    <!-- Phase 23: 国家瘫痪状态警告弹窗 -->
    <Transition name="modal">
      <div v-if="showParalysisWarning"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-red-900/80 backdrop-blur-sm">
        <div class="bg-gray-900 rounded-2xl border-4 border-red-600 max-w-md w-full shadow-2xl overflow-hidden">
          <!-- 头部 -->
          <div class="bg-gradient-to-r from-red-900/50 via-gray-900 to-red-900/50 p-6 border-b border-red-600/30 text-center">
            <div class="text-6xl mb-3 animate-pulse">⚠️</div>
            <h2 class="text-3xl font-black text-red-500 mb-2">国家瘫痪！</h2>
            <p class="text-red-300">总统躲在地堡里瑟瑟发抖...</p>
          </div>

          <!-- 内容 -->
          <div class="p-6 space-y-4">
            <div class="bg-red-900/20 border border-red-600/30 rounded-xl p-4">
              <p class="text-lg text-red-300 text-center font-bold">
                {{ paralysisInfo.message }}
              </p>
            </div>

            <div class="space-y-3">
              <div class="flex items-center gap-3 text-gray-300">
                <span class="text-2xl">💰</span>
                <span>国库每月额外流失 <span class="text-red-400 font-bold">-100</span>（被暴民/乱军抢劫）</span>
              </div>
              <div class="flex items-center gap-3 text-gray-300">
                <span class="text-2xl">⚡</span>
                <span>本月行动点数 <span class="text-red-400 font-bold">AP = 0</span></span>
              </div>
              <div class="flex items-center gap-3 text-gray-300">
                <span class="text-2xl">🏛️</span>
                <span>无法颁布任何政策或采取行政行动</span>
              </div>
            </div>

            <div class="bg-yellow-900/20 border border-yellow-600/30 rounded-lg p-3 mt-4">
              <p class="text-sm text-yellow-400 text-center">
                💡 提示：通过法案或等待历史事件将数值拉回安全线
              </p>
            </div>
          </div>

          <!-- 底部按钮 -->
          <div class="p-4 border-t border-gray-700 bg-gray-900/50">
            <button @click="showParalysisWarning = false"
              class="w-full py-3 bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white rounded-xl font-bold transition">
              确认（继续苟活...）
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Phase 24: 新总统上任全屏通告 -->
    <Transition name="modal">
      <div v-if="showTakeOfficeModal"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
        :style="{ backgroundColor: takeOfficeData.themeColor + '33' }">
        <div class="bg-gray-900 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border-4"
          :style="{ borderColor: takeOfficeData.themeColor }">
          <!-- 头部 -->
          <div class="p-8 text-center relative overflow-hidden"
            :style="{ background: 'linear-gradient(135deg, ' + takeOfficeData.themeColor + '44, ' + takeOfficeData.themeColor + '22)' }">
            <div class="absolute inset-0 opacity-20" style="background-image: repeating-linear-gradient(45deg, transparent, transparent 35px, rgba(255,255,255,.1) 35px, rgba(255,255,255,.1) 70px);"></div>
            <div class="relative z-10">
              <div class="text-6xl mb-4">👑</div>
              <h2 class="text-4xl font-black mb-2" :style="{ color: takeOfficeData.themeColor }">
                新总统上任
              </h2>
              <p class="text-gray-300 text-lg">权力交接完成</p>
            </div>
          </div>

          <!-- 内容 -->
          <div class="p-8">
            <!-- 总统信息 -->
            <div class="flex items-center gap-6 mb-6">
              <img v-if="takeOfficeData.presidentPortrait"
                :src="takeOfficeData.presidentPortrait"
                :alt="takeOfficeData.presidentName"
                class="w-24 h-24 rounded-full object-cover border-4 shadow-lg"
                :style="{ borderColor: takeOfficeData.themeColor }">
              <div class="flex-1">
                <h3 class="text-3xl font-bold text-white mb-1">{{ takeOfficeData.presidentName }}</h3>
                <p class="text-lg" :style="{ color: takeOfficeData.themeColor }">{{ takeOfficeData.presidentTitle }}</p>
              </div>
            </div>

            <!-- 上任消息 -->
            <div class="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
              <p class="text-xl text-gray-200 leading-relaxed text-center">
                {{ takeOfficeData.message }}
              </p>
            </div>

            <!-- 提示 -->
            <div class="mt-6 flex items-center justify-center gap-2 text-yellow-400">
              <span class="text-2xl">⚡</span>
              <span class="text-lg font-bold">新官上任三把火！</span>
              <span class="text-2xl">⚡</span>
            </div>
          </div>

          <!-- 底部按钮 -->
          <div class="p-6 border-t border-gray-700 bg-gray-900/50">
            <button @click="showTakeOfficeModal = false"
              class="w-full py-4 rounded-xl font-bold text-xl transition transform hover:scale-105 active:scale-95"
              :style="{ background: 'linear-gradient(135deg, ' + takeOfficeData.themeColor + ', ' + takeOfficeData.themeColor + '88)', color: '#000' }">
              开始统治 →
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Coup Modal -->
    <Transition name="coup-scale">
      <div v-if="showCoupModal && coupInfo"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
        <div class="bg-gray-900 rounded-2xl border-4 border-red-600 max-w-lg w-full shadow-2xl overflow-hidden">
          <div class="bg-gradient-to-r from-red-900 via-red-800 to-red-900 p-8 text-center relative overflow-hidden">
            <div class="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,0,0,0.3),transparent_70%)] animate-pulse"></div>
            <div class="text-7xl mb-4 animate-bounce relative z-10">💥</div>
            <h2 class="text-4xl font-black text-red-400 relative z-10">政变爆发！</h2>
            <p class="text-red-300 mt-2 relative z-10">政权更迭时刻</p>
          </div>
          <div class="p-8 text-center">
            <p class="text-2xl text-gray-300 mb-6">
              <span class="text-red-400 font-bold line-through">{{ coupInfo.oldPresident.name }}</span>
            </p>
            <div class="flex justify-center items-center gap-6 mb-6">
              <div class="text-center opacity-50">
                <div class="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center border-4 border-red-600 mb-2 grayscale">
                  <span class="text-4xl">💀</span>
                </div>
                <p class="text-sm text-gray-500">{{ coupInfo.oldPresident.name }}</p>
              </div>
              <div class="text-5xl text-red-500 animate-pulse">→</div>
              <div class="text-center">
                <div class="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center border-4 border-yellow-500 mb-2 animate-bounce shadow-lg shadow-yellow-500/30">
                  <span class="text-4xl">👑</span>
                </div>
                <p class="text-lg text-yellow-400 font-bold">{{ coupInfo.newPresident.name }}</p>
              </div>
            </div>
            <p class="text-xl text-gray-300 mb-2">
              <span class="text-yellow-400 font-bold">{{ coupInfo.newPresident.name }}</span>
              接管政权！
            </p>
            <div class="bg-red-900/30 border-2 border-red-600/50 rounded-xl p-5 mt-6">
              <p class="text-red-400 font-bold mb-3 text-lg">⚠️ 过渡惩罚</p>
              <div class="text-sm text-gray-400 space-y-2">
                <p class="flex items-center justify-center gap-2">
                  <span>💰</span>
                  <span>国库减半</span>
                </p>
                <p class="flex items-center justify-center gap-2">
                  <span>🔥</span>
                  <span>怨气调整（新总统蜜月期）</span>
                </p>
              </div>
            </div>
            <!-- 政变发动者警告 -->
            <div v-if="coupInfo.coupLeader" class="bg-yellow-900/30 border-2 border-yellow-600/50 rounded-xl p-5 mt-4">
              <p class="text-yellow-400 font-bold mb-3 text-lg">🔪 政变发动者</p>
              <p class="text-sm text-gray-300">
                {{ coupInfo.coupLeader.name }}（{{ coupInfo.coupLeader.position }}）发动政变推翻了前任，拥立你上台。
              </p>
              <p class="text-xs text-red-400 mt-2">
                ⚠️ 他留在了你的内阁里！随时可能再杀你一次，建议尽快清洗！
              </p>
            </div>
            <!-- 法案继承警告 -->
            <div v-if="gameState.activePolicies.length > 0" class="bg-orange-900/30 border-2 border-orange-600/50 rounded-xl p-5 mt-4">
              <p class="text-orange-400 font-bold mb-3 text-lg">📜 烂摊子继承</p>
              <p class="text-sm text-gray-300">
                前任留下的 {{ gameState.activePolicies.length }} 个法案还在生效中！
              </p>
              <p class="text-xs text-gray-400 mt-2">
                你需要消耗 AP 去废除这些烂法案...
              </p>
            </div>
          </div>
          <div class="p-6 pt-0">
            <button @click="handleTakeOver"
              class="w-full py-5 bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white rounded-xl font-bold text-xl transition shadow-xl shadow-red-900/50 transform hover:scale-105 active:scale-95">
              🏛️ 接管政权
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Event Modal -->
    <Transition name="modal">
      <div v-if="showEventModal && currentEvent"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        :class="{ 'sepia-overlay': currentEvent.is_historical }">
        <div class="rounded-2xl max-w-2xl w-full shadow-2xl relative overflow-hidden"
          :class="currentEvent.is_ultimatum ? 'bg-gray-800 border-4 border-red-600' : currentEvent.is_historical ? 'bg-gray-900 border-4 border-amber-600 historical-photo' : 'bg-gray-800 border-2 border-yellow-600/50'">
          <!-- 史实事件老照片滤镜层 -->
          <div v-if="currentEvent.is_historical" class="absolute inset-0 pointer-events-none z-0"
            style="background: linear-gradient(to bottom, rgba(139, 119, 101, 0.15) 0%, rgba(160, 140, 120, 0.1) 50%, rgba(139, 119, 101, 0.15) 100%);">
          </div>
          <div v-if="currentEvent.is_historical" class="absolute inset-0 pointer-events-none z-0 opacity-30"
            style="background-image: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px);">
          </div>

          <div class="p-6 rounded-t-2xl border-b relative z-10"
            :class="currentEvent.is_ultimatum ? 'bg-gradient-to-r from-red-900/50 to-red-800/50 border-red-600' : currentEvent.is_historical ? 'bg-gradient-to-r from-amber-900/40 to-yellow-900/40 border-amber-600' : 'bg-gradient-to-r from-yellow-600/20 to-orange-600/20 border-yellow-600/30'">
            <div class="flex items-center gap-3">
              <span class="text-3xl animate-pulse">{{ currentEvent.is_ultimatum ? '🚨' : currentEvent.is_historical ? '🏛️' : '📜' }}</span>
              <h2 class="text-2xl font-bold"
                :class="currentEvent.is_ultimatum ? 'text-red-400' : currentEvent.is_historical ? 'text-amber-200' : 'text-yellow-400'">
                {{ currentEvent.title }}
              </h2>
              <!-- 史实事件徽章 -->
              <span v-if="currentEvent.is_historical"
                class="px-2 py-1 bg-amber-700/50 border border-amber-500/50 rounded text-xs text-amber-200 font-bold">
                历史档案
              </span>
            </div>
            <p v-if="currentEvent.is_ultimatum" class="text-red-300 mt-2 text-sm font-bold">
              ⚠️ 勒索事件 - 需在 {{ currentEvent.deadline }} 个月内解决！
            </p>
            <p v-else-if="currentEvent.is_historical" class="text-amber-200 mt-2 text-sm font-bold">
              📅 {{ currentEvent.trigger_date }} — 真实历史事件
            </p>
            <p v-else class="text-gray-400 mt-2 text-sm">回合末事件</p>
          </div>
          <div class="p-6 relative z-10">
            <p class="text-lg leading-relaxed mb-6"
              :class="currentEvent.is_historical ? 'text-amber-100/90 sepia-text' : 'text-gray-200'">
              {{ currentEvent.description }}
            </p>
            <div v-if="currentEvent.is_ultimatum && currentEvent.requirement" class="mb-4 p-3 bg-red-900/30 rounded-lg border border-red-600/50">
              <p class="text-red-300 text-sm">
                <span class="font-bold">条件要求：</span>
                {{ formatUltimatumReq(currentEvent.requirement) }}
              </p>
            </div>
            <div class="space-y-3">
              <button v-for="(choice, index) in currentEvent.choices" :key="index"
                @click="selectEventChoice(choice)"
                :disabled="!checkChoiceRequire(choice).canChoose"
                class="w-full p-4 bg-gray-700 border-2 rounded-xl text-left transition-all group relative overflow-hidden"
                :class="[
                  checkChoiceRequire(choice).canChoose
                    ? 'hover:bg-gray-600 border-gray-600 hover:border-yellow-500/50 hover:shadow-lg hover:shadow-yellow-900/20'
                    : 'opacity-60 cursor-not-allowed border-gray-700 bg-gray-800/50'
                ]">
                <!-- 禁用遮罩 -->
                <div v-if="!checkChoiceRequire(choice).canChoose" class="absolute inset-0 bg-gray-900/30 flex items-center justify-center">
                  <span class="text-red-400 font-bold text-sm">🔒 {{ checkChoiceRequire(choice).reason }}</span>
                </div>
                <div class="flex items-start gap-3" :class="{ 'blur-sm': !checkChoiceRequire(choice).canChoose }">
                  <span class="text-xl font-bold transition-colors"
                    :class="checkChoiceRequire(choice).canChoose ? 'text-gray-500 group-hover:text-yellow-400' : 'text-gray-600'">
                    {{ ['A', 'B', 'C'][index] }}
                  </span>
                  <div class="flex-1">
                    <p class="font-semibold text-lg"
                      :class="checkChoiceRequire(choice).canChoose ? 'text-gray-200 group-hover:text-yellow-300' : 'text-gray-500'">
                      {{ choice.text }}
                    </p>
                    <!-- Phase 22: 模糊效果显示 -->
                    <p v-if="choice.effects" class="text-sm text-gray-400 mt-2">
                      效果: {{ formatFuzzyEffects(choice.effects) }}
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Header -->
    <header class="flex justify-between items-center mb-4">
      <div class="flex items-center gap-4">
        <button @click="handleQuit" class="text-gray-400 hover:text-white transition-colors text-sm hover:underline">
          ← 退出游戏
        </button>
        <h1 class="text-2xl font-bold text-yellow-500">🏛️ 通辽模拟器</h1>
      </div>

      <!-- 通辽日报提醒 -->
      <button v-if="dailyState.hasUnreadNews" @click="showDailyModal = true"
        class="mx-4 px-4 py-2 bg-[#8b4513] hover:bg-[#6b3410] text-[#f5f0e6] rounded-lg font-bold transition-all animate-pulse shadow-lg flex items-center gap-2 border-2 border-[#d4a574]">
        <span class="text-xl">📰</span>
        <span>《通辽日报》新刊已到！</span>
        <span class="bg-red-600 text-white text-xs px-2 py-0.5 rounded-full">NEW</span>
      </button>

      <!-- 危机警报区域 -->
      <div v-if="gameState.activeUltimatums.length > 0" class="flex-1 mx-4">
        <div v-for="ultimatum in gameState.activeUltimatums" :key="ultimatum.id"
          class="bg-red-900/80 border-2 border-red-500 rounded-lg p-2 mb-1 animate-pulse shadow-lg shadow-red-900/50">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="text-xl">🚨</span>
              <span class="text-red-200 font-bold text-sm">
                {{ gameState.scenario.events?.find(e => e.id === ultimatum.id)?.title }}
              </span>
            </div>
            <div class="text-right">
              <span class="text-red-300 text-xs font-bold">倒计时: {{ ultimatum.deadline }}个月</span>
              <div class="text-red-400 text-xs">
                需: {{ formatUltimatumReq(ultimatum.requirement) }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-6">
        <div class="text-xl">⚡ AP: <span class="text-green-400 font-bold">{{ gameState.ap }}</span>/2</div>
        <div class="text-gray-400 text-sm">{{ gameState.scenario.country_name }}</div>
      </div>
    </header>

    <!-- Main Grid -->
    <div class="max-w-7xl mx-auto grid grid-cols-12 gap-4">
      <!-- Left: President Info -->
      <aside class="col-span-3 bg-gray-800/80 rounded-2xl p-4 border border-gray-700 shadow-xl">
        <h2 class="text-lg font-bold mb-4 text-center border-b border-gray-700 pb-2">👤 当前统治者</h2>
        <!-- 总统头像 -->
        <div class="w-32 h-32 mx-auto mb-4 rounded-2xl flex items-center justify-center border-2 shadow-lg overflow-hidden"
          :style="{ borderColor: currentPresident?.theme_color || '#FFD700' }">
          <img
            v-if="currentPresident?.portrait"
            :src="currentPresident.portrait"
            :alt="currentPresident.name"
            class="w-full h-full object-cover"
          />
          <span v-else class="text-5xl">🎭</span>
        </div>
        <div class="text-center mb-4">
          <h3 class="text-xl font-bold text-yellow-400">{{ currentPresident?.name || '未知' }}</h3>
          <p class="text-sm text-gray-400">{{ currentPresident?.title || '' }}</p>
        </div>
        <div class="bg-gradient-to-br from-gray-700/50 to-gray-800/50 rounded-xl p-3 text-sm border border-gray-600/30">
          <p class="text-yellow-300 font-semibold mb-1">✨ 被动技能</p>
          <p class="text-gray-300">{{ currentPresident?.buff_desc || '无' }}</p>
        </div>
        <div class="mt-4 flex flex-wrap gap-2 justify-center">
          <span v-for="tag in currentPresident?.tags || []" :key="tag"
            class="px-3 py-1 bg-blue-600/30 text-blue-300 text-xs rounded-full border border-blue-500/30">
            {{ tag }}
          </span>
        </div>

        <!-- Phase 20: 黑市按钮 -->
        <div class="mt-4">
          <button @click="showBlackMarket = true"
            class="w-full py-3 bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-700 hover:to-gray-800 text-yellow-400 rounded-lg font-bold transition border-2 border-yellow-600/50 hover:border-yellow-500 shadow-lg flex items-center justify-center gap-2">
            <span class="text-xl">💀</span>
            <span>联系黑市</span>
            <span class="text-sm text-gray-500">(只收瑞士存款)</span>
          </button>
          <div class="text-center mt-1">
            <span class="text-xs text-gray-500">💼 私人金库: </span>
            <span class="text-xs text-yellow-400 font-bold">${{ gameState.swissBank }}</span>
          </div>
        </div>

        <!-- 测试政变按钮 -->
        <div class="mt-6 space-y-2">
          <div class="text-xs text-gray-500 text-center">测试功能</div>
          <button @click="testCoup"
            class="w-full py-2 bg-orange-600/80 hover:bg-orange-600 text-white rounded-lg font-semibold transition text-sm">
            🧪 测试政变
          </button>
          <button v-if="currentPresident?.id === 'doe'" @click="testDoeCoup"
            class="w-full py-2 bg-red-600/80 hover:bg-red-600 text-white rounded-lg font-semibold transition text-sm">
            🎯 测试多伊政变
          </button>
          <button @click="testMilitaryUltimatum"
            class="w-full py-2 bg-green-600/80 hover:bg-green-600 text-white rounded-lg font-semibold transition text-sm">
            🔫 测军队勒索
          </button>
          <button @click="testEliteUltimatum"
            class="w-full py-2 bg-yellow-600/80 hover:bg-yellow-600 text-white rounded-lg font-semibold transition text-sm">
            💼 测权贵勒索
          </button>
          <button @click="testUSUltimatum"
            class="w-full py-2 bg-blue-600/80 hover:bg-blue-600 text-white rounded-lg font-semibold transition text-sm">
            🦅 测美国勒索
          </button>
          <button @click="testTimeJump"
            class="w-full py-2 bg-purple-600/80 hover:bg-purple-600 text-white rounded-lg font-semibold transition text-sm">
            ⏩ 测时间跳跃
          </button>
          <div class="text-xs text-gray-500 text-center mt-2">测试退场动画</div>
          <button @click="testHistoricalEvent"
            class="w-full py-2 bg-amber-700/80 hover:bg-amber-600 text-white rounded-lg font-semibold transition text-sm">
            🏛️ 测历史事件
          </button>
          <div class="text-xs text-gray-500 text-center mt-2">测试历史事件</div>
          <button @click="testTongliaoDaily"
            class="w-full py-2 bg-[#8b4513]/80 hover:bg-[#8b4513] text-white rounded-lg font-semibold transition text-sm">
            📰 测通辽日报
          </button>
          <button @click="testFallbackNews"
            class="w-full py-2 bg-[#d4a574]/80 hover:bg-[#d4a574] text-[#5d3a1a] rounded-lg font-semibold transition text-sm">
            📄 测简报
          </button>
          <div class="text-xs text-gray-500 text-center mt-2">测试全球影响</div>
          <button @click="testColdWarEnd"
            class="w-full py-2 bg-purple-700/80 hover:bg-purple-600 text-white rounded-lg font-semibold transition text-sm">
            🏳️ 测冷战结束
          </button>
          <button @click="testOilCrisis"
            class="w-full py-2 bg-amber-800/80 hover:bg-amber-700 text-white rounded-lg font-semibold transition text-sm">
            🛢️ 测石油危机
          </button>
          <button @click="testFirestoneProfits"
            class="w-full py-2 bg-green-700/80 hover:bg-green-600 text-white rounded-lg font-semibold transition text-sm">
            🏭 测凡士通利润
          </button>
          <button @click="testPresidentExit('assassination')"
            class="w-full py-2 bg-red-800/80 hover:bg-red-700 text-white rounded-lg font-semibold transition text-sm">
            💥 测遇刺退场
          </button>
          <button @click="testPresidentExit('election')"
            class="w-full py-2 bg-blue-800/80 hover:bg-blue-700 text-white rounded-lg font-semibold transition text-sm">
            🗳️ 测选举退场
          </button>
          <button @click="testPresidentExit('resignation')"
            class="w-full py-2 bg-gray-700/80 hover:bg-gray-600 text-white rounded-lg font-semibold transition text-sm">
            📄 测辞职退场
          </button>
        </div>
      </aside>

      <!-- Center: Log Panel -->
      <main class="col-span-6 bg-gray-800/80 rounded-2xl p-4 border border-gray-700 shadow-xl">
        <h2 class="text-lg font-bold mb-4 border-b border-gray-700 pb-2">📜 事件日志</h2>
        <div class="h-96 overflow-y-auto space-y-2 pr-2">
          <TransitionGroup name="log-slide">
            <div v-for="(log, index) in gameState.logs" :key="log + index"
              class="p-3 rounded-xl text-sm transition-all"
              :class="[
                index === 0 ? 'ring-1' : '',
                getLogType(log) === 'month' ? 'bg-gray-700/50 text-gray-400 font-bold border-l-4 border-gray-500' :
                getLogType(log) === 'world' ? 'bg-purple-900/30 text-purple-300 border-l-4 border-purple-500 font-bold' :
                getLogType(log) === 'coup' ? 'bg-red-900/30 text-red-300 border-l-4 border-red-500 font-bold' :
                getLogType(log) === 'warning' ? 'bg-orange-900/30 text-orange-300 border-l-4 border-orange-500' :
                getLogType(log) === 'policy' ? 'bg-orange-900/30 text-orange-300 border-l-4 border-orange-500' :
                getLogType(log) === 'finance' ? 'bg-green-900/30 text-green-300 border-l-4 border-green-500' :
                getLogType(log) === 'action' ? 'bg-blue-900/30 text-blue-300 border-l-4 border-blue-500' :
                'bg-gray-700/30 text-gray-300 border-l-4 border-gray-600'
              ]">
              {{ log }}
            </div>
          </TransitionGroup>
          <div v-if="gameState.logs.length === 0" class="text-gray-500 text-center py-8">
            暂无日志...
          </div>
        </div>
      </main>

      <!-- Right: Department Actions -->
      <aside class="col-span-3 bg-gray-800/80 rounded-2xl p-4 border border-gray-700 shadow-xl">
        <h2 class="text-lg font-bold mb-4 text-center border-b border-gray-700 pb-2">⚡ 行动 / 👔 内阁</h2>

        <!-- President Skill Panel -->
        <PresidentSkillPanel
          :president="currentPresident"
          :skills="currentPresidentSkills"
          :current-a-p="currentAP"
          @skill-used="onSkillUsed"
        />

        <!-- Department Tabs -->
        <div class="flex gap-1 mb-4">
          <button
            @click="activeDepartment = 'cabinet'"
            :class="['flex-1 py-2 rounded-lg text-sm font-semibold transition', activeDepartment === 'cabinet' ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600']">
            👔
          </button>
          <button
            @click="activeDepartment = 'policies'"
            :class="['flex-1 py-2 rounded-lg text-sm font-semibold transition', activeDepartment === 'policies' ? 'bg-orange-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600']">
            📜
          </button>
          <button
            @click="activeDepartment = 'finance'"
            :class="['flex-1 py-2 rounded-lg text-sm font-semibold transition', activeDepartment === 'finance' ? 'bg-yellow-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600']">
            💰
          </button>
          <button
            @click="activeDepartment = 'defense'"
            :class="['flex-1 py-2 rounded-lg text-sm font-semibold transition', activeDepartment === 'defense' ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600']">
            🔫
          </button>
          <button
            @click="activeDepartment = 'diplomacy'"
            :class="['flex-1 py-2 rounded-lg text-sm font-semibold transition', activeDepartment === 'diplomacy' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600']">
            🌐
          </button>
        </div>

        <!-- Cabinet Management -->
        <div v-if="activeDepartment === 'cabinet'" class="space-y-3">
          <div class="bg-purple-900/20 border border-purple-700/30 rounded-lg p-3 mb-4">
            <h3 class="text-purple-400 font-bold text-sm mb-1">👔 内阁管理</h3>
            <p class="text-gray-500 text-xs">任命部长管理国家（每月自动生效）</p>
          </div>

          <!-- 当前内阁 -->
          <div class="space-y-2">
            <h4 class="text-gray-400 text-xs font-semibold">当前内阁</h4>

            <!-- 国防部长 -->
            <div class="p-3 bg-gray-700/50 rounded-lg border border-gray-600">
              <div class="flex justify-between items-center mb-2">
                <span class="text-green-400 text-sm">🔫 国防部长</span>
                <button v-if="gameState.cabinet.defense" @click="dismissMinister('defense')"
                  class="text-xs text-red-400 hover:text-red-300">撤换</button>
              </div>
              <div v-if="gameState.cabinet.defense" class="text-sm">
                <div class="flex justify-between items-center">
                  <span class="font-bold" :class="gameState.cabinet.defense.isCoupLeader ? 'text-red-400' : ''">
                    {{ gameState.cabinet.defense.name }}
                    <span v-if="gameState.cabinet.defense.isCoupLeader" class="text-red-500">🔪</span>
                  </span>
                  <span class="text-xs text-gray-400">{{ getMinisterRating(gameState.cabinet.defense) }}</span>
                </div>
                <div class="text-xs text-gray-500 mt-1">
                  能力:{{ gameState.cabinet.defense.ability }} 忠诚:{{ gameState.cabinet.defense.loyalty }} 抽象:{{ gameState.cabinet.defense.abstractness }}
                </div>
                <div v-if="gameState.cabinet.defense.isCoupLeader" class="mt-2 p-2 bg-red-900/30 border border-red-600/30 rounded text-xs text-red-300">
                  {{ gameState.cabinet.defense.coupDesc }}
                  <button @click="purgeCoupLeader('defense')" :disabled="gameState.ap < 2"
                    class="mt-2 w-full py-1 px-2 bg-red-700 hover:bg-red-600 disabled:bg-gray-700 text-white rounded text-xs font-bold transition">
                    🗡️ 血腥清洗 (-2AP)
                  </button>
                </div>
              </div>
              <button v-else @click="selectedPosition = 'defense'"
                :class="['w-full py-2 rounded text-sm', selectedPosition === 'defense' ? 'bg-green-600' : 'bg-gray-600 hover:bg-gray-500']">
                + 任命
              </button>
            </div>

            <!-- 经济部长 -->
            <div class="p-3 bg-gray-700/50 rounded-lg border border-gray-600">
              <div class="flex justify-between items-center mb-2">
                <span class="text-yellow-400 text-sm">💰 经济部长</span>
                <button v-if="gameState.cabinet.economy" @click="dismissMinister('economy')"
                  class="text-xs text-red-400 hover:text-red-300">撤换</button>
              </div>
              <div v-if="gameState.cabinet.economy" class="text-sm">
                <div class="flex justify-between items-center">
                  <span class="font-bold">{{ gameState.cabinet.economy.name }}</span>
                  <span class="text-xs text-gray-400">{{ getMinisterRating(gameState.cabinet.economy) }}</span>
                </div>
                <div class="text-xs text-gray-500 mt-1">
                  能力:{{ gameState.cabinet.economy.ability }} 忠诚:{{ gameState.cabinet.economy.loyalty }} 抽象:{{ gameState.cabinet.economy.abstractness }}
                </div>
              </div>
              <button v-else @click="selectedPosition = 'economy'"
                :class="['w-full py-2 rounded text-sm', selectedPosition === 'economy' ? 'bg-yellow-600' : 'bg-gray-600 hover:bg-gray-500']">
                + 任命
              </button>
            </div>

            <!-- 外交部长 -->
            <div class="p-3 bg-gray-700/50 rounded-lg border border-gray-600">
              <div class="flex justify-between items-center mb-2">
                <span class="text-blue-400 text-sm">🌐 外交部长</span>
                <button v-if="gameState.cabinet.foreign" @click="dismissMinister('foreign')"
                  class="text-xs text-red-400 hover:text-red-300">撤换</button>
              </div>
              <div v-if="gameState.cabinet.foreign" class="text-sm">
                <div class="flex justify-between items-center">
                  <span class="font-bold">{{ gameState.cabinet.foreign.name }}</span>
                  <span class="text-xs text-gray-400">{{ getMinisterRating(gameState.cabinet.foreign) }}</span>
                </div>
                <div class="text-xs text-gray-500 mt-1">
                  能力:{{ gameState.cabinet.foreign.ability }} 忠诚:{{ gameState.cabinet.foreign.loyalty }} 抽象:{{ gameState.cabinet.foreign.abstractness }}
                </div>
              </div>
              <button v-else @click="selectedPosition = 'foreign'"
                :class="['w-full py-2 rounded text-sm', selectedPosition === 'foreign' ? 'bg-blue-600' : 'bg-gray-600 hover:bg-gray-500']">
                + 任命
              </button>
            </div>
          </div>

          <!-- 人才池 -->
          <div v-if="selectedPosition" class="space-y-2 mt-4">
            <div class="flex justify-between items-center">
              <h4 class="text-gray-400 text-xs font-semibold">可选人才</h4>
              <span class="text-xs text-gray-500">选择一位任命</span>
            </div>
            <div class="max-h-40 overflow-y-auto space-y-2">
              <button v-for="minister in gameState.ministersPool" :key="minister.id"
                @click="appointMinister(selectedPosition, minister); selectedPosition = null"
                :disabled="gameState.ap < 1"
                class="w-full p-2 bg-gray-700/50 rounded border border-gray-600 hover:border-purple-500/50 disabled:opacity-50 disabled:cursor-not-allowed text-left transition">
                <div class="flex justify-between items-center">
                  <span class="font-semibold text-sm">{{ minister.name }}</span>
                  <span class="text-xs" :class="getMinisterColor(minister)">{{ minister.ability + minister.loyalty }}分</span>
                </div>
                <div class="text-xs text-gray-500 mt-1">
                  能力{{ minister.ability }} 忠诚{{ minister.loyalty }} 抽象{{ minister.abstractness }} | {{ getMinisterRating(minister) }}
                </div>
              </button>
              <div v-if="gameState.ministersPool.length === 0" class="text-center text-gray-500 text-sm py-4">
                暂无可用人才
              </div>
            </div>
            <button @click="selectedPosition = null" class="w-full py-2 text-sm text-gray-400 hover:text-white">
              取消
            </button>
          </div>

          <!-- 刷新人才 -->
          <button @click="refreshMinistersPool" :disabled="gameState.ap < 1"
            class="w-full py-2 px-4 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold transition">
            🔄 寻找新人才 (-1AP)
          </button>

          <!-- 内阁效果说明 -->
          <div class="bg-gray-900/50 rounded-lg p-3 text-xs text-gray-400 space-y-1">
            <p>🔫 <span class="text-green-400">国防部长</span>：影响军队忠诚，低忠诚会触发政变</p>
            <p>💰 <span class="text-yellow-400">经济部长</span>：每月国库+能力×20，低忠诚会贪污</p>
            <p>🌐 <span class="text-blue-400">外交部长</span>：影响化缘成功率和金额</p>
          </div>
        </div>

        <!-- Policies Management -->
        <div v-if="activeDepartment === 'policies'" class="space-y-3">
          <div class="bg-orange-900/20 border border-orange-700/30 rounded-lg p-3 mb-4">
            <h3 class="text-orange-400 font-bold text-sm mb-1">📜 国家政策</h3>
            <p class="text-gray-500 text-xs">颁布长期法案，每月自动生效</p>
          </div>

          <!-- 生效中的政策 -->
          <div v-if="gameState.activePolicies.length > 0" class="space-y-2 mb-4">
            <h4 class="text-gray-400 text-xs font-semibold">生效中</h4>
            <div v-for="policyId in gameState.activePolicies" :key="policyId"
              class="p-3 bg-orange-900/20 rounded-lg border border-orange-600/30">
              <div class="flex justify-between items-start">
                <div class="flex-1">
                  <div class="flex items-center gap-2">
                    <span v-if="gameState.scenario.policies?.find(p => p.id === policyId)?.icon" class="text-lg">
                      {{ gameState.scenario.policies?.find(p => p.id === policyId)?.icon }}
                    </span>
                    <p class="font-semibold text-orange-300 text-sm">
                      {{ gameState.scenario.policies?.find(p => p.id === policyId)?.name }}
                    </p>
                    <!-- Phase 21: 专属国策角标 -->
                    <span v-if="gameState.scenario.policies?.find(p => p.id === policyId)?.exclusive"
                      class="px-1.5 py-0.5 bg-yellow-600/50 text-yellow-300 text-[10px] rounded border border-yellow-500/50">
                      🏷️ 专属
                    </span>
                  </div>
                  <p class="text-xs text-gray-500 mt-1">
                    {{ formatPolicyEffect(gameState.scenario.policies?.find(p => p.id === policyId)?.monthly_effects
                       || gameState.scenario.policies?.find(p => p.id === policyId)?.monthly_effect) }}
                  </p>
                </div>
                <button @click="repealPolicy(policyId)" :disabled="gameState.ap < 1"
                  class="text-xs text-red-400 hover:text-red-300 disabled:text-gray-600">
                  废除
                </button>
              </div>
            </div>
          </div>

          <div v-else class="text-center text-gray-500 text-sm py-4">
            暂无生效政策
          </div>

          <!-- 可选政策 -->
          <div class="space-y-2">
            <h4 class="text-gray-400 text-xs font-semibold">可颁布</h4>
            <div class="max-h-48 overflow-y-auto space-y-2">
              <button v-for="policy in availablePolicies" :key="policy.id"
                @click="enactPolicy(policy.id)"
                :disabled="gameState.ap < policy.cost_ap"
                class="w-full p-3 bg-gray-700/50 rounded border border-gray-600 hover:border-orange-500/50 disabled:opacity-50 disabled:cursor-not-allowed text-left transition relative overflow-hidden">
                <!-- Phase 21: 专属国策左侧角标 -->
                <div v-if="policy.exclusive" class="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-yellow-500 to-orange-500"></div>
                <div class="flex justify-between items-center mb-1" :class="{ 'pl-2': policy.exclusive }">
                  <div class="flex items-center gap-2">
                    <span v-if="policy.icon" class="text-lg">{{ policy.icon }}</span>
                    <span class="font-semibold text-sm" :class="policy.exclusive ? 'text-yellow-300' : 'text-white'">{{ policy.name }}</span>
                    <!-- Phase 21: 专属标签 -->
                    <span v-if="policy.exclusive"
                      class="px-1.5 py-0.5 bg-yellow-600/30 text-yellow-400 text-[10px] rounded border border-yellow-500/30 flex items-center gap-1">
                      <span>🏷️</span>
                      <span>{{ policy.require_tag }}</span>
                    </span>
                  </div>
                  <span class="text-xs bg-gray-600 px-2 py-0.5 rounded">{{ policy.cost_ap }}AP</span>
                </div>
                <p class="text-xs text-gray-400 mb-1" :class="{ 'pl-2': policy.exclusive }">{{ policy.description }}</p>
                <p class="text-xs" :class="policy.exclusive ? 'text-orange-400 pl-2' : 'text-orange-400'">
                  <span v-if="policy.monthly_effects || policy.monthly_effect">
                    每月: {{ formatPolicyEffect(policy.monthly_effects || policy.monthly_effect) }}
                  </span>
                  <span v-if="policy.immediate_effects" class="ml-2 text-yellow-400">
                    即时: {{ formatPolicyEffect(policy.immediate_effects) }}
                  </span>
                </p>
                <!-- Phase 21: 特殊效果提示 -->
                <p v-if="policy.special_effects?.usRelationMin" class="text-xs text-blue-400 mt-1" :class="{ 'pl-2': policy.exclusive }">
                  🔒 特殊: 美关系不会低于 {{ policy.special_effects.usRelationMin }}
                </p>
              </button>
            </div>
          </div>
        </div>

        <!-- Finance Department -->
        <div v-if="activeDepartment === 'finance'" class="space-y-3">
          <div class="bg-yellow-900/20 border border-yellow-700/30 rounded-lg p-3 mb-4">
            <h3 class="text-yellow-400 font-bold text-sm mb-1">💰 财政部</h3>
            <p class="text-gray-500 text-xs">管理国库资金与个人财富</p>
          </div>

          <button @click="collectTaxes" :disabled="gameState.ap < 1"
            class="w-full py-3 px-4 bg-gradient-to-r from-yellow-700 to-yellow-600 hover:from-yellow-600 hover:to-yellow-500 disabled:from-gray-700 disabled:to-gray-600 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition flex items-center justify-between shadow-lg shadow-yellow-900/20">
            <span class="flex items-center gap-2"><span>💰</span><span>横征暴敛</span></span>
            <span class="text-xs opacity-70">-1AP</span>
          </button>
          <div class="text-xs text-gray-500 px-1">
            国库+200，怨气+15，权贵-5
          </div>

          <button @click="embezzleMoney" :disabled="gameState.ap < 1 || gameState.treasury < 100"
            class="w-full py-3 px-4 bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 disabled:from-gray-700 disabled:to-gray-600 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition flex items-center justify-between shadow-lg shadow-amber-900/20">
            <span class="flex items-center gap-2"><span>🏦</span><span>贪污洗钱</span></span>
            <span class="text-xs opacity-70">-1AP</span>
          </button>
          <div class="text-xs text-gray-500 px-1">
            国库-100，瑞士银行+150，权贵-10
          </div>
        </div>

        <!-- Defense Department -->
        <div v-if="activeDepartment === 'defense'" class="space-y-3">
          <div class="bg-green-900/20 border border-green-700/30 rounded-lg p-3 mb-4">
            <h3 class="text-green-400 font-bold text-sm mb-1">🔫 国防部</h3>
            <p class="text-gray-500 text-xs">管理军队忠诚度</p>
          </div>

          <button @click="rewardMilitary" :disabled="gameState.ap < 1 || gameState.treasury < 150"
            class="w-full py-3 px-4 bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 disabled:from-gray-700 disabled:to-gray-600 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition flex items-center justify-between shadow-lg shadow-green-900/20">
            <span class="flex items-center gap-2"><span>🎖️</span><span>双倍军饷</span></span>
            <span class="text-xs opacity-70">-1AP</span>
          </button>
          <div class="text-xs text-gray-500 px-1">
            国库-150，军队忠诚+20
          </div>

          <button @click="bloodyPurge" :disabled="gameState.ap < 2"
            class="w-full py-3 px-4 bg-gradient-to-r from-red-800 to-red-700 hover:from-red-700 hover:to-red-600 disabled:from-gray-700 disabled:to-gray-600 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition flex items-center justify-between shadow-lg shadow-red-900/20 border border-red-500/30">
            <span class="flex items-center gap-2"><span>⚔️</span><span>血腥清洗</span></span>
            <span class="text-xs opacity-70">-2AP ⚠️</span>
          </button>
          <div class="text-xs text-gray-500 px-1">
            50%军队+30 / 50%政变！
          </div>
        </div>

        <!-- Diplomacy Department -->
        <div v-if="activeDepartment === 'diplomacy'" class="space-y-3">
          <div class="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3 mb-4">
            <h3 class="text-blue-400 font-bold text-sm mb-1">🌐 外交部</h3>
            <p class="text-gray-500 text-xs">平衡大国关系</p>
          </div>

          <button @click="denounceUS" :disabled="gameState.ap < 1"
            class="w-full py-3 px-4 bg-gradient-to-r from-blue-800 to-blue-700 hover:from-blue-700 hover:to-blue-600 disabled:from-gray-700 disabled:to-gray-600 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition flex items-center justify-between shadow-lg shadow-blue-900/20">
            <span class="flex items-center gap-2"><span>🦅</span><span>痛斥美帝</span></span>
            <span class="text-xs opacity-70">-1AP</span>
          </button>
          <div class="text-xs text-gray-500 px-1">
            {{ gameState.suRelationLocked ? '美关系-25，苏联已解体无法支援' : '美关系-25，苏关系+20' }}
          </div>

          <button @click="denounceSU" :disabled="gameState.ap < 1 || gameState.suRelationLocked"
            class="w-full py-3 px-4 bg-gradient-to-r from-red-800 to-red-700 hover:from-red-700 hover:to-red-600 disabled:from-gray-700 disabled:to-gray-600 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition flex items-center justify-between shadow-lg shadow-red-900/20 relative group">
            <span class="flex items-center gap-2">
              <span>🐻</span>
              <span>{{ gameState.suRelationLocked ? '痛斥苏修（已失效）' : '痛斥苏修' }}</span>
            </span>
            <span class="text-xs opacity-70">-1AP</span>
            <!-- Tooltip -->
            <div v-if="gameState.suRelationLocked" class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
              苏联都没了，你去哪痛斥？
            </div>
          </button>
          <div class="text-xs text-gray-500 px-1">
            {{ gameState.suRelationLocked ? '苏修已解体，此功能永久禁用' : '苏关系-25，美关系+20' }}
          </div>
        </div>

        <!-- 时间控制台 (多倍速) -->
        <div class="border-t border-gray-700 my-4 pt-4">
          <div class="text-xs text-gray-500 mb-2 text-center">时间控制</div>
          <div class="grid grid-cols-3 gap-2">
            <button @click="handleNextTurn(1)"
              :disabled="dailyState.hasUnreadNews"
              class="py-3 px-2 bg-gradient-to-r from-purple-700 to-purple-600 hover:from-purple-600 hover:to-purple-500 disabled:from-gray-700 disabled:to-gray-600 disabled:text-gray-400 text-white rounded-lg font-bold transition transform hover:scale-[1.02] active:scale-[0.98] flex flex-col items-center justify-center gap-1 shadow-lg shadow-purple-900/20">
              <span class="text-lg">⏭️</span>
              <span class="text-xs">1个月</span>
            </button>
            <button @click="handleNextTurn(3)"
              :disabled="isFastForwarding || dailyState.hasUnreadNews"
              class="py-3 px-2 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-600 hover:to-blue-500 disabled:from-gray-700 disabled:to-gray-600 disabled:text-gray-400 text-white rounded-lg font-bold transition transform hover:scale-[1.02] active:scale-[0.98] flex flex-col items-center justify-center gap-1 shadow-lg shadow-blue-900/20">
              <span class="text-lg">⏩</span>
              <span class="text-xs">1季度</span>
            </button>
            <button @click="handleNextTurn(12)"
              :disabled="isFastForwarding || dailyState.hasUnreadNews"
              class="py-3 px-2 bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 disabled:from-gray-700 disabled:to-gray-600 disabled:text-gray-400 text-white rounded-lg font-bold transition transform hover:scale-[1.02] active:scale-[0.98] flex flex-col items-center justify-center gap-1 shadow-lg shadow-green-900/20">
              <span class="text-lg">⏩⏩</span>
              <span class="text-xs">1年</span>
            </button>
          </div>
          <div v-if="isFastForwarding" class="mt-2 text-center text-xs text-yellow-400 animate-pulse">
            快进中... 遇事件自动暂停
          </div>
          <div v-else-if="dailyState.hasUnreadNews" class="mt-2 text-center text-xs text-[#d4a574] animate-pulse">
            📰 请先阅读《通辽日报》才能继续
          </div>
        </div>
      </aside>

      <!-- Bottom: Stats Panel -->
      <section class="col-span-12 bg-gray-800/80 rounded-2xl p-6 border border-gray-700 shadow-xl">
        <div class="flex justify-between items-center mb-6 pb-4 border-b border-gray-700">
          <div class="flex items-center gap-8">
            <div class="text-2xl font-bold">📅 {{ gameState.year }}年{{ gameState.month }}月</div>
            <div ref="treasuryRef" class="text-xl">💰 国库: <span class="font-bold" :class="gameState.treasury < 0 ? 'text-red-400' : 'text-green-400'">{{ gameState.treasury }}</span></div>
            <div ref="swissRef" class="text-xl">🏦 瑞士银行: <span class="font-bold text-yellow-400">{{ gameState.swissBank }}</span></div>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-8">
          <div class="space-y-4">
            <!-- 军队忠诚 -->
            <div ref="loyaltyRef" class="group relative">
              <div class="flex justify-between text-sm mb-2">
                <span class="text-gray-400">🎖️ 军队忠诚</span>
                <span :class="getFuzzyStat('militaryLoyalty', gameState.militaryLoyalty).color" class="font-bold cursor-help" :title="getFuzzyStat('militaryLoyalty', gameState.militaryLoyalty).desc">
                  {{ getFuzzyStat('militaryLoyalty', gameState.militaryLoyalty).text }}
                </span>
              </div>
              <div class="h-5 bg-gray-700 rounded-full overflow-hidden shadow-inner">
                <div class="h-full transition-all duration-700 ease-out" :class="getBarColorClass(gameState.militaryLoyalty, 'loyalty')" :style="{ width: gameState.militaryLoyalty + '%' }"></div>
              </div>
            </div>
            <!-- 平民怨气 -->
            <div ref="angerRef" class="group relative">
              <div class="flex justify-between text-sm mb-2">
                <span class="text-gray-400">🔥 平民怨气</span>
                <span :class="getFuzzyStat('civilianAnger', gameState.civilianAnger).color" class="font-bold cursor-help" :title="getFuzzyStat('civilianAnger', gameState.civilianAnger).desc">
                  {{ getFuzzyStat('civilianAnger', gameState.civilianAnger).text }}
                </span>
              </div>
              <div class="h-5 bg-gray-700 rounded-full overflow-hidden shadow-inner">
                <div class="h-full transition-all duration-700 ease-out" :class="getBarColorClass(gameState.civilianAnger, 'anger')" :style="{ width: gameState.civilianAnger + '%' }"></div>
              </div>
            </div>
          </div>
          <div class="space-y-4">
            <!-- 权贵支持 -->
            <div ref="supportRef" class="group relative">
              <div class="flex justify-between text-sm mb-2">
                <span class="text-gray-400">👔 权贵支持</span>
                <span :class="getFuzzyStat('eliteSupport', gameState.eliteSupport).color" class="font-bold cursor-help" :title="getFuzzyStat('eliteSupport', gameState.eliteSupport).desc">
                  {{ getFuzzyStat('eliteSupport', gameState.eliteSupport).text }}
                </span>
              </div>
              <div class="h-5 bg-gray-700 rounded-full overflow-hidden shadow-inner">
                <div class="h-full bg-purple-500 transition-all duration-700 ease-out shadow-lg shadow-purple-500/30" :style="{ width: gameState.eliteSupport + '%' }"></div>
              </div>
            </div>
            <!-- 抽象度 -->
            <div class="group relative">
              <div class="flex justify-between text-sm mb-2">
                <span class="text-gray-400">🌀 抽象度</span>
                <span :class="getFuzzyStat('abstractness', gameState.abstractness).color" class="font-bold cursor-help" :title="getFuzzyStat('abstractness', gameState.abstractness).desc">
                  {{ getFuzzyStat('abstractness', gameState.abstractness).text }}
                </span>
              </div>
              <div class="h-5 bg-gray-700 rounded-full overflow-hidden shadow-inner">
                <div class="h-full bg-pink-500 transition-all duration-700 ease-out shadow-lg shadow-pink-500/30" :style="{ width: gameState.abstractness + '%' }"></div>
              </div>
            </div>
          </div>
          <div class="space-y-4">
            <!-- 美国好感 -->
            <div ref="usRelationRef" class="group relative">
              <div class="flex justify-between text-sm mb-2">
                <span class="text-gray-400">🦅 美国好感</span>
                <span :class="getFuzzyStat('usRelation', gameState.usRelation).color" class="font-bold cursor-help" :title="getFuzzyStat('usRelation', gameState.usRelation).desc">
                  {{ getFuzzyStat('usRelation', gameState.usRelation).text }}
                </span>
              </div>
              <div class="h-5 bg-gray-700 rounded-full overflow-hidden shadow-inner">
                <div class="h-full bg-blue-500 transition-all duration-700 ease-out shadow-lg shadow-blue-500/30" :style="{ width: gameState.usRelation + '%' }"></div>
              </div>
            </div>
            <!-- 苏联好感 -->
            <div ref="suRelationRef" class="group relative">
              <div class="flex justify-between text-sm mb-2">
                <span class="text-gray-400" :class="{ 'text-gray-600': gameState.suRelationLocked }">🐻 苏联好感</span>
                <span v-if="gameState.suRelationLocked" class="text-gray-500 italic">已解体</span>
                <span v-else :class="getFuzzyStat('suRelation', gameState.suRelation).color" class="font-bold cursor-help" :title="getFuzzyStat('suRelation', gameState.suRelation).desc">
                  {{ getFuzzyStat('suRelation', gameState.suRelation).text }}
                </span>
              </div>
              <div class="h-5 bg-gray-700 rounded-full overflow-hidden shadow-inner" :class="{ 'opacity-30': gameState.suRelationLocked }">
                <div v-if="!gameState.suRelationLocked" class="h-full bg-red-500 transition-all duration-700 ease-out shadow-lg shadow-red-500/30" :style="{ width: gameState.suRelation + '%' }"></div>
                <div v-else class="h-full bg-gray-600 flex items-center justify-center">
                  <span class="text-xs text-gray-400">💀 苏联已解体</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* Screen Shake Animation */
.screen-shake {
  animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both infinite;
}

@keyframes shake {
  10%, 90% { transform: translate3d(-2px, 0, 0); }
  20%, 80% { transform: translate3d(4px, 0, 0); }
  30%, 50%, 70% { transform: translate3d(-8px, 0, 0); }
  40%, 60% { transform: translate3d(8px, 0, 0); }
}

/* Log Slide Animation */
.log-slide-enter-active,
.log-slide-leave-active {
  transition: all 0.4s ease;
}

.log-slide-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}

.log-slide-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

/* Modal Animations */
.modal-enter-active,
.modal-leave-active {
  transition: all 0.3s ease;
}

.modal-enter-from {
  opacity: 0;
  transform: scale(0.9);
}

.modal-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

/* Coup Scale Animation */
.coup-scale-enter-active {
  transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.coup-scale-leave-active {
  transition: all 0.3s ease;
}

.coup-scale-enter-from {
  opacity: 0;
  transform: scale(0.5);
}

.coup-scale-leave-to {
  opacity: 0;
  transform: scale(1.1);
}

/* Red Overlay Fade */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Custom Scrollbar */
::-webkit-scrollbar { width: 8px; }
::-webkit-scrollbar-track { background: #374151; border-radius: 4px; }
::-webkit-scrollbar-thumb { background: #6b7280; border-radius: 4px; }
::-webkit-scrollbar-thumb:hover { background: #9ca3af; }

/* Historical Event Sepia Styling */
.sepia-overlay {
  position: relative;
}

.sepia-overlay::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, rgba(139, 119, 101, 0.2) 0%, rgba(160, 130, 100, 0.15) 50%, rgba(139, 119, 101, 0.2) 100%);
  pointer-events: none;
  z-index: 5;
  mix-blend-mode: overlay;
}

.historical-photo {
  position: relative;
  background: linear-gradient(135deg, #1a1612 0%, #2d2418 50%, #1a1612 100%);
}

.historical-photo::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(139, 119, 101, 0.03) 2px, rgba(139, 119, 101, 0.03) 4px);
  pointer-events: none;
  z-index: 1;
}

.sepia-text {
  text-shadow: 0 0 10px rgba(217, 119, 6, 0.3);
  letter-spacing: 0.02em;
}
</style>
