const MODE_COUNTRY = 'country'
const MODE_HERO = 'hero'

import { normalizeMinisterTemplates } from './ministers.js'

export function getScenarioId(data, path = '') {
  return data.scenario_id || path.split('/').pop()?.replace('.json', '') || 'unknown_scenario'
}

export function getEventEndYear(data, startYear) {
  const fixedEvents = data.fixed_events || []
  if (fixedEvents.length === 0) return startYear + 30

  return Math.max(...fixedEvents.map(event => {
    if (event.trigger_date) {
      return parseInt(event.trigger_date.split('-')[0], 10)
    }
    return startYear
  }))
}

function normalizeChoice(choice = {}) {
  return {
    ...choice,
    text: choice.text || '继续',
    effects: choice.effects || {},
    log: choice.log || ''
  }
}

function normalizeEvent(event = {}) {
  return {
    ...event,
    description: event.description || '',
    choices: (event.choices || []).map(normalizeChoice)
  }
}

/**
 * 统一剧本运行时格式。
 * 国家模式以 country_name/policies/ministers_pool 为核心；
 * 硬核狠人模式以 hero_name/hero_title/life_stages/stats_mapping 为核心。
 */
export function normalizeScenarioData(rawData, path = '') {
  const mode = rawData.mode === MODE_HERO ? MODE_HERO : MODE_COUNTRY
  const scenarioId = getScenarioId(rawData, path)
  const presidents = rawData.presidents || []
  const firstPresident = presidents[0] || {}

  const normalized = {
    ...rawData,
    scenario_id: scenarioId,
    mode,
    tags: rawData.tags || [],
    initial_stats: rawData.initial_stats || {},
    presidents,
    fixed_events: (rawData.fixed_events || []).map(normalizeEvent),
    random_events: (rawData.random_events || []).map(normalizeEvent),
    policies: rawData.policies || []
  }

  if (mode === MODE_HERO) {
    const heroName = rawData.hero_name ||
      rawData.country_name ||
      firstPresident.name ||
      '未知狠人'
    const heroTitle = rawData.hero_title ||
      rawData.title ||
      firstPresident.title ||
      '硬核狠人'

    return {
      ...normalized,
      hero_name: heroName,
      hero_title: heroTitle,
      title: rawData.title || heroTitle,
      country_name: rawData.country_name || heroName,
      description: rawData.description ||
        rawData.life_stages?.[0]?.desc ||
        firstPresident.buff_desc ||
        `${heroName}，${heroTitle}。`,
      life_stages: rawData.life_stages || [],
      stats_mapping: rawData.stats_mapping || {},
      portrait: rawData.portrait || firstPresident.portrait || ''
    }
  }

  return {
    ...normalized,
    country_name: rawData.country_name || rawData.name || '未知国家',
    title: rawData.title || rawData.country_name || '奇葩小国',
    description: rawData.description ||
      firstPresident.on_take_office?.message ||
      '在这个奇葩小国，体验魔幻现实的政治生存游戏...',
    ministers_pool: normalizeMinisterTemplates(rawData.ministers_pool || [], {
      ...rawData,
      scenario_id: scenarioId,
      presidents
    })
  }
}
