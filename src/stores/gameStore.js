import { reactive } from 'vue'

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
  selectedScenario: null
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

  // 特色属性
  abstractness: 10,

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

  // 生效中的政策
  activePolicies: [],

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

// 更新属性值
export function updateStats(effects) {
  Object.entries(effects).forEach(([key, value]) => {
    // 如果苏联已解体，忽略对苏关系的修改
    if (key === 'suRelation' && gameState.suRelationLocked) {
      return
    }
    if (gameState[key] !== undefined && typeof gameState[key] === 'number') {
      gameState[key] += value
      if (['militaryLoyalty', 'eliteSupport', 'civilianAnger', 'usRelation', 'suRelation'].includes(key)) {
        gameState[key] = Math.max(0, Math.min(100, gameState[key]))
      }
    }
  })
}

// 检查游戏结束（Phase 23：移除旧致死判定，只保留国库破产）
export function checkGameOver() {
  // Phase 23: 移除 V1 版本的致死判定，现在由 fixed_events 控制总统更替
  // 只保留国库破产判定
  if (gameState.treasury < -500) {
    return { isOver: true, reason: '国库破产，国家陷入混乱！' }
  }
  return { isOver: false }
}

// 检查国家瘫痪状态（Phase 23）
export function checkStateParalysis() {
  const isParalyzed = gameState.civilianAnger >= 95 || gameState.militaryLoyalty <= 5

  if (isParalyzed) {
    return {
      paralyzed: true,
      reason: gameState.civilianAnger >= 95 ? 'civilianAnger' : 'militaryLoyalty',
      message: gameState.civilianAnger >= 95
        ? '⚠️ 国家处于无政府瘫痪状态！暴民控制了街道！'
        : '⚠️ 国家处于无政府瘫痪状态！军队拒绝听从命令！'
    }
  }

  return { paralyzed: false }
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

// 重置游戏
export function resetGame() {
  // 如果没有设置剧本，使用默认空值（这种情况不应该发生，但作为保护）
  if (!gameState.scenario) {
    console.error('未加载剧本数据！')
    return
  }

  const initialStats = gameState.scenario.initial_stats
  const firstPresident = gameState.scenario.presidents?.[0]

  gameState.year = gameState.scenario.start_year
  gameState.month = gameState.scenario.start_month
  gameState.ap = 2
  gameState.treasury = initialStats?.treasury || 1000
  gameState.swissBank = initialStats?.swissBank || 100
  gameState.militaryLoyalty = initialStats?.militaryLoyalty || 60
  gameState.eliteSupport = initialStats?.eliteSupport || 90
  gameState.civilianAnger = initialStats?.civilianAnger || 60
  gameState.usRelation = initialStats?.usRelation || 85
  gameState.suRelation = initialStats?.suRelation || 10
  gameState.abstractness = initialStats?.abstractness || 10
  gameState.suRelationLocked = false
  gameState.treasuryMultiplier = 1
  gameState.treasuryMultiplierMonths = 0
  // 动态设置第一个总统 ID
  gameState.currentPresidentId = firstPresident?.id || 'president_1'
  gameState.logs = []
  gameState.gameOverInfo = null
  // 重置内阁
  gameState.cabinet = { defense: null, economy: null, foreign: null }
  // 重置政策
  gameState.activePolicies = []
  // 重置技能冷却
  gameState.skillCooldowns = {}
  // 重置危机
  gameState.activeUltimatums = []
  // 漏洞 #3 修复：重置延迟事件队列
  gameState.pendingEvents = []
  // 漏洞 #5 修复：重置强制触发的固定事件
  gameState.forcedFixedEvents = []
  // 漏洞 #1 修复：重置被跳过的固定事件记录
  gameState.skippedFixedEvents = []
  // 初始化人才池
  initMinistersPool()
  const countryName = gameState.scenario?.country_name || '这个奇葩小国'
  addLog(`游戏开始！你现在是${countryName}的统治者。`)
}

// 开始游戏（支持动态传入剧本数据）
export function startGame(scenarioData) {
  viewState.selectedScenario = scenarioData.scenario_id || scenarioData.id
  gameState.scenario = scenarioData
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
    abstractness: gameState.abstractness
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

  // 处理生效中的政策
  processActivePolicies()

  // 漏洞 #3 修复：处理延迟触发的事件队列
  processPendingEvents()

  // 处理危机倒计时
  if (processUltimatumsFunc) {
    processUltimatumsFunc()
  }

  // 内阁月度结算
  processCabinetMonthly()

  // 漏洞 #2 修复：先推进月份，然后基于新月份的状态检查paralysis
  gameState.month++
  if (gameState.month > 12) {
    gameState.month = 1
    gameState.year++
  }

  addLog(`--- ${gameState.year}年${gameState.month}月 ---`)

  // Phase 23: 检查国家瘫痪状态（在月份推进后检查，确保AP设置正确）
  const paralysis = checkStateParalysis()
  if (paralysis.paralyzed) {
    // 惩罚效果：国库额外流失100（被抢劫）
    gameState.treasury -= 100
    addLog(`💀 ${paralysis.message}`)
    addLog('🏛️ 总统躲在地堡里瑟瑟发抖...')
    addLog('💰 国库被洗劫 -100（暴民/乱军）')
  }

  // Phase 23: 如果处于瘫痪状态，AP强制归0，否则正常恢复为2
  if (paralysis.paralyzed) {
    gameState.ap = 0
    addLog('⚠️ 国家瘫痪，本月无法行动（AP = 0）')
  } else {
    gameState.ap = 2
  }

  // 检查通辽日报新闻
  if (checkDailyNewsFunc) {
    checkDailyNewsFunc(gameState.year, gameState.month)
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

    // 漏洞 #3 修复：处理延迟事件（时间跳跃期间也处理）
    processPendingEvents()

    // 内阁结算
    processCabinetMonthly()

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

// 收税
export function collectTaxes() {
  if (gameState.ap < 1) return false
  gameState.ap--
  gameState.treasury += 200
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
  gameState.militaryLoyalty = Math.min(100, gameState.militaryLoyalty + 20)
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

// 部长姓名库
const ministerNames = [
  '阿明', '博卡萨', '马西埃', '卡扎菲', '蒙博托',
  '杜瓦利埃', '特鲁希略', '诺列加', '伊迪', '萨文比',
  '泰勒', '科布拉', '巴雷', '西亚德', '恩克鲁玛',
  '桑卡拉', '卢蒙巴', '恩德培', '穆加贝', '比亚'
]

// 生成随机部长
function generateMinister() {
  const name = ministerNames[Math.floor(Math.random() * ministerNames.length)]
  // 能力、忠诚、抽象度都在 1-10 之间
  const ability = Math.floor(Math.random() * 10) + 1
  const loyalty = Math.floor(Math.random() * 10) + 1
  const abstractness = Math.floor(Math.random() * 10) + 1

  return {
    id: Date.now() + Math.random(),
    name,
    ability,
    loyalty,
    abstractness,
    // 计算综合评分
    get overall() {
      return Math.round((ability + loyalty) / 2)
    },
    // 描述
    get description() {
      if (ability >= 8 && loyalty >= 8) return '国之栋梁'
      if (ability >= 8 && loyalty <= 3) return '硬核狠人'
      if (ability <= 3 && loyalty >= 8) return '忠诚废物'
      if (ability <= 3 && loyalty <= 3) return '又菜又反'
      if (abstractness >= 8) return '极度抽象'
      return '中庸之辈'
    }
  }
}

// 初始化人才池
export function initMinistersPool() {
  const pool = gameState.scenario.ministers_pool || []
  // 复制一份可用人才
  gameState.ministersPool = [...pool]
}

// 刷新人才池（从名臣池中随机补充）
export function refreshMinistersPool() {
  const pool = gameState.scenario.ministers_pool || []
  // 随机选择3-5个可用人才
  const available = pool.filter(m => !isMinisterAppointed(m.id))
  const count = Math.min(available.length, 5)
  gameState.ministersPool = available.sort(() => Math.random() - 0.5).slice(0, count)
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

    // 应用月度效果（支持 monthly_effects 复数形式 - Phase 21）
    const monthlyEffects = policy.monthly_effects || policy.monthly_effect
    if (monthlyEffects) {
      Object.entries(monthlyEffects).forEach(([key, value]) => {
        if (gameState[key] !== undefined) {
          gameState[key] += value
          // 限制范围
          if (['militaryLoyalty', 'eliteSupport', 'civilianAnger', 'usRelation', 'suRelation'].includes(key)) {
            gameState[key] = Math.max(0, Math.min(100, gameState[key]))
          }
        }
      })
      addLog(`📜 政策【${policy.name}】生效: ${formatPolicyEffect(monthlyEffects)}`)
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

// 格式化政策效果显示
function formatPolicyEffect(effects) {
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
        source: policy.name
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

  // 检查冷却
  if (isSkillOnCooldown(skillId)) {
    const remaining = getSkillCooldown(skillId)
    addLog(`【${skill.name}】正在冷却中，还剩 ${remaining} 回合！`)
    return { success: false, message: `技能冷却中，还剩 ${remaining} 回合` }
  }

  // 检查AP
  if (gameState.ap < skill.cost_ap) {
    addLog(`行动力不足！需要 ${skill.cost_ap} AP，当前只有 ${gameState.ap} AP。`)
    return { success: false, message: '行动力不足' }
  }

  // 检查条件
  if (skill.require) {
    const conditionMet = checkSkillCondition(skill.require)
    if (!conditionMet) {
      addLog(`条件不满足！${skill.require}`)
      return { success: false, message: `条件不满足: ${skill.require}` }
    }
  }

  // 消耗AP
  gameState.ap -= skill.cost_ap

  // 应用效果
  if (skill.effects) {
    updateStats(skill.effects)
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

