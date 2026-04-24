function clamp(value, min = 1, max = 10) {
  return Math.max(min, Math.min(max, value))
}

function unique(list) {
  return [...new Set(list.filter(Boolean))]
}

const REGION_BY_ISO = {
  europe: new Set(['al', 'ad', 'at', 'be', 'bg', 'by', 'ch', 'cy', 'cz', 'de', 'dk', 'ee', 'es', 'fi', 'fr', 'gb', 'gr', 'hr', 'hu', 'ie', 'is', 'it', 'li', 'lt', 'lu', 'lv', 'mc', 'md', 'me', 'mk', 'mt', 'nl', 'no', 'pl', 'pt', 'ro', 'rs', 'se', 'si', 'sk', 'sm', 'ua', 'va']),
  africa: new Set(['ao', 'bf', 'bj', 'bw', 'cd', 'cf', 'cg', 'ci', 'cm', 'cv', 'dj', 'dz', 'eg', 'eh', 'er', 'et', 'ga', 'gh', 'gm', 'gn', 'gq', 'gw', 'ke', 'km', 'lr', 'ly', 'ma', 'mg', 'ml', 'mr', 'mu', 'mw', 'mz', 'na', 'ne', 'ng', 'rw', 'sc', 'sd', 'sl', 'sn', 'so', 'ss', 'st', 'sz', 'td', 'tg', 'tn', 'tz', 'ug', 'za', 'zm', 'zw']),
  americas: new Set(['ag', 'ar', 'bb', 'bo', 'br', 'bs', 'bz', 'ca', 'cl', 'co', 'cr', 'cu', 'dm', 'do', 'ec', 'gd', 'gf', 'gt', 'gy', 'hn', 'ht', 'jm', 'kn', 'lc', 'mx', 'ni', 'na', 'pa', 'pe', 'py', 'sr', 'sv', 'tt', 'us', 'uy', 'vc', 've']),
  asia: new Set(['af', 'ae', 'am', 'az', 'bd', 'bn', 'bt', 'cn', 'ge', 'hk', 'id', 'il', 'in', 'iq', 'ir', 'jo', 'jp', 'kg', 'kh', 'kp', 'kr', 'kw', 'kz', 'la', 'lb', 'lk', 'mm', 'mn', 'mo', 'mv', 'my', 'np', 'om', 'ph', 'pk', 'ps', 'qa', 'sa', 'sg', 'sy', 'th', 'tj', 'tl', 'tm', 'tr', 'tw', 'uz', 'vn', 'ye'])
}

const REGIONAL_REAL_NAMES = {
  europe: {
    defense: ['Charles de Gaulle', 'Francisco da Costa Gomes', 'Władysław Anders', 'Józef Bem', 'Kurt Waldheim', 'Josip Broz Tito', 'Carl Gustaf Emil Mannerheim', 'Michel Debré'],
    economy: ['Mario Draghi', 'Jacques Delors', 'Valéry Giscard d’Estaing', 'Ludwig Erhard', 'Konrad Adenauer', 'Luís de Guindos', 'Paschal Donohoe', 'Mário Centeno'],
    foreign: ['Javier Solana', 'Josep Borrell', 'Margaret Beckett', 'Hans-Dietrich Genscher', 'Alois Mock', 'Jean Asselborn', 'Miroslav Lajčák', 'Catherine Ashton']
  },
  africa: {
    defense: ['Thomas Sankara', 'Yoweri Museveni', 'Paul Kagame', 'Gaafar Nimeiry', 'Olusegun Obasanjo', 'Siad Barre', 'Blaise Compaore', 'Idriss Deby'],
    economy: ['Ngozi Okonjo-Iweala', 'Tidjane Thiam', 'Donald Kaberuka', 'Alassane Ouattara', 'Mthuli Ncube', 'Akinwumi Adesina', 'Patrick Ndzana Olomo', 'Carlos Lopes'],
    foreign: ['Boutros Boutros-Ghali', 'Nkosazana Dlamini-Zuma', 'Amara Essy', 'Moussa Faki', 'Abdoulaye Bathily', 'Ketumile Masire', 'Salim Ahmed Salim', 'Ahmedou Ould-Abdallah']
  },
  americas: {
    defense: ['Colin Powell', 'Omar Torrijos', 'Juan Velasco Alvarado', 'Augusto Pinochet', 'Raul Castro', 'Maurice Bishop', 'Antonio Imbert Barrera', 'Carlos Prats'],
    economy: ['Raúl Prebisch', 'Alicia Bárcena', 'Pedro Aspe', 'Domingo Cavallo', 'Eduardo Aninat', 'Carlos Felipe Jaramillo', 'Paulo Guedes', 'José Antonio Ocampo'],
    foreign: ['Lester B. Pearson', 'Alicia Castro', 'Carlos Andrés Pérez', 'Juan Gabriel Valdés', 'María Fernanda Espinosa', 'Celso Amorim', 'Bernardo Sepúlveda', 'Patricia Espinosa']
  },
  asia: {
    defense: ['Moshe Dayan', 'Yitzhak Rabin', 'Thanom Kittikachorn', 'Suharto', 'Bhumibol Adulyadej', 'Ariel Sharon', 'Pervez Musharraf', 'Taur Matan Ruak'],
    economy: ['Goh Keng Swee', 'Lee Kuan Yew', 'Shanmugaratnam Tharman', 'Sri Mulyani Indrawati', 'Muhammad Yunus', 'Mahathir Mohamad', 'Mari Alkatiri', 'Tarmizi Idris'],
    foreign: ['José Ramos-Horta', 'Surin Pitsuwan', 'Ali Alatas', 'Shimon Peres', 'Wang Yi', 'Kofi Annan', 'Kishore Mahbubani', 'Aung San Suu Kyi']
  }
}

function detectRegion(isoCode = '') {
  const iso = String(isoCode || '').toLowerCase()
  for (const [region, codes] of Object.entries(REGION_BY_ISO)) {
    if (codes.has(iso)) return region
  }
  return 'europe'
}

function inferType(entry, index = 0) {
  if (entry.type && ['defense', 'economy', 'foreign'].includes(entry.type)) {
    return entry.type
  }

  const text = `${entry.title || ''} ${entry.desc || ''} ${entry.name || ''}`.toLowerCase()
  if (/(国防|安全|保安|司令|军|参谋|警备|宪兵)/.test(text)) return 'defense'
  if (/(财政|经济|银行|港务|矿|石油|贸易|财务|基金|产业|工程|开发)/.test(text)) return 'economy'
  if (/(外交|联络|特使|国际|游说|议会|使节|国务|外事|欧盟|巴黎|华盛顿|联合国)/.test(text)) return 'foreign'

  return ['defense', 'economy', 'foreign'][index % 3]
}

function defaultTitle(type) {
  if (type === 'defense') return '国防事务协调官'
  if (type === 'economy') return '财政与产业协调官'
  return '外交与联络事务官'
}

function deriveAbility(entry, type) {
  if (Number.isFinite(entry.ability)) return clamp(entry.ability)

  const monthlyEffect = entry.monthly_effects || {}
  const totalMagnitude = Object.values(monthlyEffect)
    .reduce((sum, value) => sum + Math.abs(Number(value) || 0), 0)

  const base = type === 'economy' ? 6 : type === 'foreign' ? 6 : 5
  return clamp(base + Math.round(totalMagnitude / 40))
}

function deriveAbstractness(entry) {
  if (Number.isFinite(entry.abstractness)) return clamp(entry.abstractness)
  const text = `${entry.title || ''} ${entry.desc || ''}`
  if (/(宇宙|抽象|奇观|圣座|王室|流亡|档案)/.test(text)) return 7
  return 4
}

export function normalizeMinisterTemplates(rawPool = [], scenario = {}) {
  const source = Array.isArray(rawPool) && rawPool.length > 0
    ? rawPool
    : [
        { title: '国防事务协调官', type: 'defense' },
        { title: '财政与产业协调官', type: 'economy' },
        { title: '外交与联络事务官', type: 'foreign' }
      ]

  return source.map((entry, index) => {
    const type = inferType(entry, index)
    return {
      id: entry.id || `${scenario.scenario_id || 'scenario'}_${type}_template_${index}`,
      type,
      title: entry.title || defaultTitle(type),
      desc: entry.desc || entry.description || entry.title || defaultTitle(type),
      ability: deriveAbility(entry, type),
      loyalty: clamp(entry.loyalty ?? 6),
      abstractness: deriveAbstractness(entry),
      monthly_effects: entry.monthly_effects || null
    }
  })
}

function getRegionalNames(scenario, type) {
  const region = detectRegion(scenario.iso_code)
  return REGIONAL_REAL_NAMES[region]?.[type] || REGIONAL_REAL_NAMES.europe[type]
}

function getScenarioNames(scenario) {
  return unique((scenario.presidents || []).map(p => p?.name))
}

function pickNameFromPool(pool, usedNames, sequence) {
  const available = pool.filter(name => !usedNames.has(name))
  if (available.length > 0) {
    return available[sequence % available.length]
  }
  return `${pool[sequence % pool.length]} II`
}

export function createMinisterFromTemplate(template, scenario, sequence = 0, usedNames = new Set()) {
  const scenarioNames = getScenarioNames(scenario)
  const regionalNames = getRegionalNames(scenario, template.type)
  const pool = unique([...scenarioNames, ...regionalNames])
  const name = pickNameFromPool(pool, usedNames, sequence)

  return {
    id: `${scenario.scenario_id || 'scenario'}_${template.type}_${sequence}`,
    name,
    title: template.title || defaultTitle(template.type),
    type: template.type || 'defense',
    ability: clamp(template.ability ?? 6),
    loyalty: clamp(template.loyalty ?? 6),
    abstractness: clamp(template.abstractness ?? 4),
    desc: template.desc || template.title || defaultTitle(template.type),
    monthly_effects: template.monthly_effects || null
  }
}

export function getMinisterPoolTarget(templates = []) {
  return Math.max(5, Math.min(6, templates.length + 2))
}
