/**
 * 剧本动态加载服务
 * 使用 Vite 的 import.meta.glob 自动扫描 data 目录下的所有剧本 JSON 文件
 */

import { getEventEndYear, normalizeScenarioData } from '../utils/scenarioNormalizer.js'

// 动态导入所有国家剧本 JSON 文件（只匹配 data 根目录，不匹配子目录）
const scenarioFiles = import.meta.glob('../data/*.json', { eager: true })
// 英雄模式：只匹配 heroes 子目录
const heroFiles = import.meta.glob('../data/heroes/*.json', { eager: true })

// 合并所有剧本文件 - 使用 scenario_id 去重
const allScenarioFiles = { ...scenarioFiles, ...heroFiles }

/**
 * 获取所有可用剧本列表
 * @returns {Array} 剧本列表，包含 id, name, tags, description, startYear, endYear, presidentCount, mapData, rawData
 */
export function getAvailableScenarios() {
  // 使用 Map 按 scenario_id 去重
  const scenarioMap = new Map()

  Object.entries(allScenarioFiles).forEach(([path, module]) => {
    // module.default 包含 JSON 的完整内容（eager: true 时直接返回模块）
    const data = normalizeScenarioData(module.default || module, path)
    const scenarioId = data.scenario_id

    // 如果已存在相同 scenario_id，跳过（去重）
    if (scenarioMap.has(scenarioId)) {
      console.warn(`[ScenarioService] Duplicate scenario_id found: ${scenarioId}, skipping...`)
      return
    }

    // 计算剧本时间跨度
    const startYear = data.start_year || 1971
    const endYear = getEventEndYear(data, startYear)

    // 计算总统/英雄数量
    const presidentCount = data.presidents?.length || 1

    // 获取描述（优先使用 description，或第一个总统的上任消息）
    const description = data.description

    // Phase 26: 提取地图元数据
    const mapAreaName = data.map_area_name || null
    const mapCoords = data.map_coords || null

    // Phase 28: 提取国旗代码
    let flagUrl = null
    if (data.custom_flag) {
      flagUrl = data.custom_flag
    } else if (data.iso_code) {
      flagUrl = `https://flagcdn.com/w160/${data.iso_code}.png`
    }

    // Phase 29: 提取主题色
    const themeColor = data.presidents?.[0]?.theme_color || '#DC2626'

    // Phase 31: 支持英雄模式
    const mode = data.mode || 'country'
    const displayName = mode === 'hero'
      ? (data.hero_name || data.country_name || '未知英雄')
      : (data.country_name || '未知国家')

    // 存入 Map 进行去重
    scenarioMap.set(scenarioId, {
      id: scenarioId,
      name: displayName,
      mode: mode,
      heroName: data.hero_name || null,
      heroTitle: data.hero_title || null,
      countryName: data.country_name || null,
      title: data.title || data.hero_title || data.country_name || null,
      portrait: data.portrait || data.presidents?.[0]?.portrait || null,
      location: data.location || data.map_area_name || null,
      tags: data.tags || [],
      description,
      startYear,
      endYear,
      presidentCount,
      // Phase 26: 地图数据
      mapAreaName,
      mapCoords,
      // Phase 28: 国旗
      flagUrl,
      // Phase 29: 主题色
      themeColor,
      // Phase 30: 属性映射
      statsMapping: data.stats_mapping || null,
      // Phase 31: 英雄模式数据
      presidents: data.presidents || [],
      rawData: data // 保存原始数据供开始游戏时使用
    })
  })

  // 将 Map 转换为数组并按开始年份排序
  return Array.from(scenarioMap.values()).sort((a, b) => a.startYear - b.startYear)
}

/**
 * 根据 ID 获取特定剧本数据
 * @param {string} scenarioId - 剧本 ID
 * @returns {Object|null} 剧本数据对象
 */
export function getScenarioById(scenarioId) {
  const scenarios = getAvailableScenarios()
  return scenarios.find(s => s.id === scenarioId) || null
}

/**
 * 获取默认剧本（第一个可用剧本）
 * @returns {Object|null}
 */
export function getDefaultScenario() {
  const scenarios = getAvailableScenarios()
  return scenarios[0] || null
}

// ==================== Phase 26: 地图数据转换 ====================

/**
 * 将剧本列表转换为 ECharts 地图数据
 * @param {string} mode - 过滤模式 ('country' | 'hero' | null)
 * @returns {Object} { scatterData: [] }
 *   - scatterData: 国家坐标点数据 [{ name: 'Nauru', value: [166.93, -0.52], scenario: {...} }]
 */
export function getMapSeriesData(mode = null) {
  const scenarios = getAvailableScenarios()
  const scatterData = [] // 所有国家都用散点标记

  scenarios.forEach(scenario => {
    // Phase 32: 根据模式过滤
    if (mode && scenario.mode !== mode) return
    if (!scenario.mapAreaName || !scenario.mapCoords) return

    // 所有国家都用散点标记
    scatterData.push({
      name: scenario.name,
      value: [...scenario.mapCoords, 1], // [经度, 纬度, 标记大小]
      scenario: scenario
    })
  })

  return { scatterData }
}

/**
 * 获取指定剧本的地图配置
 * @param {string} scenarioId - 剧本 ID
 * @returns {Object|null} { type: 'area'|'scatter', name: string, coords?: [number, number] }
 */
export function getScenarioMapConfig(scenarioId) {
  const scenario = getScenarioById(scenarioId)
  if (!scenario || !scenario.mapAreaName) return null

  if (scenario.mapCoords && scenario.mapCoords.length === 2) {
    return {
      type: 'scatter',
      name: scenario.mapAreaName,
      coords: scenario.mapCoords
    }
  }

  return {
    type: 'area',
    name: scenario.mapAreaName
  }
}
