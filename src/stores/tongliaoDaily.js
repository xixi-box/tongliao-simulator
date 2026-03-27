// src/stores/tongliaoDaily.js
// 通辽日报系统 - 世界历史大事记

import { reactive, computed } from 'vue'
import news1970s from '../data/tongliao_daily/1970s.json'
import news1980s from '../data/tongliao_daily/1980s.json'
import news1990s from '../data/tongliao_daily/1990s.json'
import fallbackNews from '../data/tongliao_daily/fallback.json'
import { addLog, gameState, setCheckDailyNews } from './gameStore.js'

// 注册到 gameStore
setCheckDailyNews(checkForNews)

// 合并所有年代的新闻数据
const allNews = {
  ...news1970s,
  ...news1980s,
  ...news1990s
}

// 日报状态
export const dailyState = reactive({
  currentNews: null,      // 当前显示的新闻
  hasUnreadNews: false,   // 是否有未读新闻
  lastReadMonth: null,    // 上次阅读的月份
  historyRead: []         // 已阅读历史
})

/**
 * 获取指定年月的新闻
 * @param {number} year - 年份
 * @param {number} month - 月份
 * @returns {Object|null} 新闻数据对象
 */
export function getNewsForDate(year, month) {
  const key = `${year}-${month}`
  return allNews[key] || null
}

/**
 * 生成fallback新闻（当月没有特定新闻时）
 * @returns {Array} fallback新闻数组
 */
function generateFallbackNews() {
  const genericNews = fallbackNews.generic_news || []
  if (genericNews.length === 0) return []

  // 随机选择3-4条新闻
  const count = 3 + Math.floor(Math.random() * 2)
  const shuffled = [...genericNews].sort(() => Math.random() - 0.5)
  const selected = shuffled.slice(0, count)

  // 第一条设为头条
  return selected.map((item, index) => ({
    text: item.text,
    is_headline: index === 0
  }))
}

/**
 * 检查是否有新闻（供每月开始时调用）
 * @param {number} year - 年份
 * @param {number} month - 月份
 * @returns {boolean} 是否有新闻
 */
export function checkForNews(year, month) {
  const news = getNewsForDate(year, month)
  if (news && news.length > 0) {
    // 有特定历史新闻
    dailyState.currentNews = {
      year,
      month,
      items: news.filter(item => item.text || item.global_effect),
      isFallback: false
    }
    dailyState.hasUnreadNews = true
    return true
  }

  // 没有特定新闻，30%概率生成fallback简报
  if (Math.random() < 0.3) {
    const fallbackItems = generateFallbackNews()
    if (fallbackItems.length > 0) {
      dailyState.currentNews = {
        year,
        month,
        items: fallbackItems,
        isFallback: true
      }
      dailyState.hasUnreadNews = true
      return true
    }
  }

  return false
}

/**
 * 阅读新闻并应用全局效果
 * @returns {Object} 阅读结果
 */
export function readNews() {
  if (!dailyState.currentNews) {
    return { success: false, message: '没有可阅读的新闻' }
  }

  const news = dailyState.currentNews
  const effects = []
  let effectApplied = false

  // 查找并应用 global_effect
  for (const item of news.items) {
    if (item.global_effect) {
      applyGlobalEffect(item.global_effect)
      effects.push(item.global_effect)
      effectApplied = true

      if (item.global_effect.event_log) {
        addLog(`📰 ${item.global_effect.event_log}`)
      }
    }
  }

  // 标记为已读
  dailyState.hasUnreadNews = false
  dailyState.lastReadMonth = `${news.year}-${news.month}`
  dailyState.historyRead.push({
    year: news.year,
    month: news.month,
    headline: getHeadline(news.items)
  })

  return {
    success: true,
    headline: getHeadline(news.items),
    effects: effects,
    effectApplied
  }
}

/**
 * 应用全局效果到游戏状态
 * @param {Object} effect - 效果对象
 */
function applyGlobalEffect(effect) {
  const newsDate = dailyState.currentNews ? `${dailyState.currentNews.year}-${dailyState.currentNews.month}` : ''
  const newsTitle = getHeadline(dailyState.currentNews?.items || [])

  // 应用各种属性修改
  if (effect.usRelation !== undefined) {
    gameState.usRelation = Math.max(0, Math.min(100, gameState.usRelation + effect.usRelation))
  }
  if (effect.suRelation !== undefined) {
    // 如果苏联已解体，忽略对苏关系的修改
    if (gameState.suRelationLocked) {
      addLog('📰 某事件本应影响苏关系，但苏联已解体，该效果被忽略。')
    } else {
      gameState.suRelation = Math.max(0, Math.min(100, gameState.suRelation + effect.suRelation))
    }
  }
  if (effect.treasury !== undefined) {
    gameState.treasury += effect.treasury
  }
  if (effect.militaryLoyalty !== undefined) {
    gameState.militaryLoyalty = Math.max(0, Math.min(100, gameState.militaryLoyalty + effect.militaryLoyalty))
  }
  if (effect.eliteSupport !== undefined) {
    gameState.eliteSupport = Math.max(0, Math.min(100, gameState.eliteSupport + effect.eliteSupport))
  }
  if (effect.civilianAnger !== undefined) {
    gameState.civilianAnger = Math.max(0, Math.min(100, gameState.civilianAnger + effect.civilianAnger))
  }
  if (effect.abstractness !== undefined) {
    gameState.abstractness += effect.abstractness
  }

  // ===== 情景 A：冷战结束 (1991-12) =====
  if (effect.suRelation_locked) {
    gameState.suRelationLocked = true
    // 添加醒目的紫色日志
    addLog(`🟣 【世界局势剧变】受到【苏联解体】影响，世界格局已发生永久性改变！你再也不能向苏修要饭了！`)
  }

  // ===== 情景 B：石油危机 (1973-10) =====
  if (effect.treasury_multiplier !== undefined) {
    // 设置国库收入倍率
    gameState.treasuryMultiplier = effect.treasury_multiplier
    gameState.treasuryMultiplierMonths = 12 // 持续12个月
    // 添加醒目的紫色日志
    addLog(`🟣 【经济危机】受到【石油危机】影响，全球经济遭受重创！你的国库收入将在接下来的一年里减半！`)
  }

  // ===== 情景 C：跨国财阀影响 =====
  if (effect.eliteSupport !== undefined && effect.eliteSupport > 0 && newsTitle.includes('凡士通')) {
    // 凡士通公司利润高，权贵支持增加（已在上面处理数值，这里只添加特殊日志）
    addLog(`🟣 【跨国资本】凡士通公司在你的国家大赚特赚，权贵阶层欢欣鼓舞！`)
  }

  // 通用效果日志（如果没有特殊日志）
  if (!effect.suRelation_locked && !effect.treasury_multiplier && !effect.event_log) {
    addLog(`🟣 【世界局势】受到国际事件影响，你的国家也发生了一些变化...`)
  }
}

/**
 * 检查国库倍率（用于月度结算）
 * @returns {number} 当前倍率
 */
export function checkTreasuryMultiplier() {
  if (gameState.treasuryMultiplier && gameState.treasuryMultiplierMonths > 0) {
    gameState.treasuryMultiplierMonths--
    if (gameState.treasuryMultiplierMonths === 0) {
      addLog(`✅ 石油危机影响结束，国库收入恢复正常。`)
      const oldMultiplier = gameState.treasuryMultiplier
      gameState.treasuryMultiplier = 1
      return oldMultiplier
    }
    return gameState.treasuryMultiplier
  }
  return 1
}

/**
 * 获取苏修关系锁定状态
 * @returns {boolean} 是否锁定
 */
export function isSURelationLocked() {
  return gameState.suRelationLocked || false
}

/**
 * 获取美军干涉概率倍率
 * @returns {number} 倍率
 */
export function getUSInterventionMultiplier() {
  // 如果苏修关系锁定（冷战结束）且美关系极低，干涉概率提升300%
  if (gameState.suRelationLocked && gameState.usRelation < 20) {
    return 4.0 // 基础1.0 + 提升300% = 4倍
  }
  return 1.0
}

/**
 * 获取头条新闻
 * @param {Array} items - 新闻条目数组
 * @returns {string} 头条标题
 */
function getHeadline(items) {
  const headline = items.find(item => item.is_headline)
  return headline ? headline.text : (items[0]?.text || '无标题')
}

/**
 * 获取当前新闻的显示文本（排除global_effect）
 * @returns {Array} 可显示的新闻文本数组
 */
export function getDisplayNews() {
  if (!dailyState.currentNews) return []
  return dailyState.currentNews.items
    .filter(item => item.text)
    .map(item => ({
      text: item.text,
      isHeadline: item.is_headline || false
    }))
}

/**
 * 手动触发特定日期的新闻（用于测试）
 * @param {number} year - 年份
 * @param {number} month - 月份
 */
export function triggerNewsForTest(year, month) {
  checkForNews(year, month)
}

/**
 * 清除当前新闻
 */
export function clearNews() {
  dailyState.currentNews = null
  dailyState.hasUnreadNews = false
}

export default {
  dailyState,
  getNewsForDate,
  checkForNews,
  readNews,
  getDisplayNews,
  triggerNewsForTest,
  clearNews
}

// 注册到 gameStore
setCheckDailyNews(checkForNews)
