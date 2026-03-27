/**
 * 剧本动态加载服务
 * 使用 Vite 的 import.meta.glob 自动扫描 data 目录下的所有剧本 JSON 文件
 */

// 动态导入所有剧本 JSON 文件
const scenarioFiles = import.meta.glob('../data/*.json', { eager: true })

/**
 * 获取所有可用剧本列表
 * @returns {Array} 剧本列表，包含 id, name, tags, description, startYear, endYear, presidentCount, mapData, rawData
 */
export function getAvailableScenarios() {
  return Object.entries(scenarioFiles).map(([path, module]) => {
    // module.default 包含 JSON 的完整内容（eager: true 时直接返回模块）
    const data = module.default || module

    // 计算剧本时间跨度
    const startYear = data.start_year || 1971
    const endYear = data.fixed_events?.length > 0
      ? Math.max(...data.fixed_events.map(e => {
          if (!e.trigger_date) return startYear
          return parseInt(e.trigger_date.split('-')[0])
        }))
      : startYear + 30

    // 计算总统数量
    const presidentCount = data.presidents?.length || 1

    // 获取描述（优先使用 initial_stats 中的描述，或第一个总统的上任消息）
    const description = data.description ||
      data.presidents?.[0]?.on_take_office?.message ||
      '在这个奇葩小国，体验魔幻现实的政治生存游戏...'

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

    return {
      id: data.scenario_id || path.split('/').pop().replace('.json', ''),
      name: data.country_name || '未知国家',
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
      rawData: data // 保存原始数据供开始游戏时使用
    }
  }).sort((a, b) => a.startYear - b.startYear) // 按开始年份排序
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
 * @returns {Object} { scatterData: [] }
 *   - scatterData: 国家坐标点数据 [{ name: 'Nauru', value: [166.93, -0.52], scenario: {...} }]
 */
export function getMapSeriesData() {
  const scenarios = getAvailableScenarios()
  const scatterData = [] // 所有国家都用散点标记

  scenarios.forEach(scenario => {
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
