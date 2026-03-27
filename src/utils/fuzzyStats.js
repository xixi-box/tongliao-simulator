/**
 * Phase 22: 数值模糊化与文字代入感
 * 将 0-100 的精确数值映射为富有代入感的文本描述
 */

// 平民怨气映射 (civilianAnger)
const CIVILIAN_ANGER_MAP = {
  0: { text: '歌功颂德', desc: '百姓们称颂你的英明领导', color: 'text-green-400', bgColor: 'bg-green-500' },
  5: { text: '安居乐业', desc: '人民过着平静的生活', color: 'text-green-300', bgColor: 'bg-green-400' },
  10: { text: '国泰民安', desc: '社会秩序良好', color: 'text-green-300', bgColor: 'bg-green-400' },
  15: { text: '风调雨顺', desc: '百姓生活尚可', color: 'text-green-200', bgColor: 'bg-green-300' },
  20: { text: '安居乐业', desc: '人民基本满意', color: 'text-yellow-200', bgColor: 'bg-yellow-300' },
  25: { text: '太平盛世', desc: '表面上一片祥和', color: 'text-yellow-200', bgColor: 'bg-yellow-300' },
  30: { text: '暗流涌动', desc: '坊间有些不满的声音', color: 'text-yellow-300', bgColor: 'bg-yellow-400' },
  35: { text: '民怨初起', desc: '民众开始抱怨', color: 'text-yellow-400', bgColor: 'bg-yellow-500' },
  40: { text: '怨声载道', desc: '不满情绪蔓延', color: 'text-orange-300', bgColor: 'bg-orange-400' },
  45: { text: '偶有怨言', desc: '抗议时有发生', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  50: { text: '民愤难平', desc: '群体性事件增多', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  55: { text: '怒火中烧', desc: '民众愤怒情绪高涨', color: 'text-orange-500', bgColor: 'bg-orange-600' },
  60: { text: '干柴烈火', desc: '局势一触即发', color: 'text-red-400', bgColor: 'bg-red-500' },
  65: { text: '危机四伏', desc: '暴动随时可能发生', color: 'text-red-400', bgColor: 'bg-red-500' },
  70: { text: '风雨飘摇', desc: '政府控制力下降', color: 'text-red-500', bgColor: 'bg-red-600' },
  75: { text: '大厦将倾', desc: '统治根基动摇', color: 'text-red-500', bgColor: 'bg-red-600' },
  80: { text: '众叛亲离', desc: '民众普遍反对你', color: 'text-red-600', bgColor: 'bg-red-700' },
  85: { text: '四面楚歌', desc: '到处都是敌人', color: 'text-red-600', bgColor: 'bg-red-700' },
  90: { text: '揭竿而起', desc: '武装起义爆发', color: 'text-red-700', bgColor: 'bg-red-800' },
  95: { text: '改朝换代', desc: '革命浪潮席卷全国', color: 'text-red-800', bgColor: 'bg-red-900' },
  100: { text: '尸骨无存', desc: '你将被挂在路灯上', color: 'text-red-900', bgColor: 'bg-red-950' }
}

// 军队忠诚映射 (militaryLoyalty)
const MILITARY_LOYALTY_MAP = {
  0: { text: '哗变在即', desc: '士兵们拒绝听从命令', color: 'text-red-900', bgColor: 'bg-red-950' },
  5: { text: '军心动摇', desc: '部队士气低落', color: 'text-red-800', bgColor: 'bg-red-900' },
  10: { text: '离心离德', desc: '军官团密谋政变', color: 'text-red-700', bgColor: 'bg-red-800' },
  15: { text: '朝不保夕', desc: '效忠者越来越少', color: 'text-red-600', bgColor: 'bg-red-700' },
  20: { text: '危机重重', desc: '军队不可靠', color: 'text-red-600', bgColor: 'bg-red-700' },
  25: { text: '风雨飘摇', desc: '军心不稳', color: 'text-red-500', bgColor: 'bg-red-600' },
  30: { text: '人心涣散', desc: '士兵们各有心思', color: 'text-red-500', bgColor: 'bg-red-600' },
  35: { text: '阳奉阴违', desc: '命令执行打折扣', color: 'text-orange-500', bgColor: 'bg-orange-600' },
  40: { text: '摇摆不定', desc: '军队态度暧昧', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  45: { text: '观望徘徊', desc: '军官团在观望局势', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  50: { text: '貌合神离', desc: '表面服从，内心存疑', color: 'text-yellow-400', bgColor: 'bg-yellow-500' },
  55: { text: '差强人意', desc: '基本能执行命令', color: 'text-yellow-300', bgColor: 'bg-yellow-400' },
  60: { text: '中规中矩', desc: '军队表现平平', color: 'text-yellow-200', bgColor: 'bg-yellow-300' },
  65: { text: '令行禁止', desc: '命令得到执行', color: 'text-green-200', bgColor: 'bg-green-300' },
  70: { text: '忠心耿耿', desc: '部队较为可靠', color: 'text-green-300', bgColor: 'bg-green-400' },
  75: { text: '誓死效忠', desc: '军人宣誓效忠', color: 'text-green-300', bgColor: 'bg-green-400' },
  80: { text: '赴汤蹈火', desc: '军队愿意为你拼命', color: 'text-green-400', bgColor: 'bg-green-500' },
  85: { text: '马首是瞻', desc: '军官团全力支持', color: 'text-green-400', bgColor: 'bg-green-500' },
  90: { text: '铁壁铜墙', desc: '军队成为你的铠甲', color: 'text-green-500', bgColor: 'bg-green-600' },
  95: { text: '固若金汤', desc: '军权牢牢在握', color: 'text-green-600', bgColor: 'bg-green-700' },
  100: { text: '万世一系', desc: '军队就是你，你就是军队', color: 'text-green-700', bgColor: 'bg-green-800' }
}

// 权贵支持映射 (eliteSupport)
const ELITE_SUPPORT_MAP = {
  0: { text: '众叛亲离', desc: '没有人支持你', color: 'text-red-900', bgColor: 'bg-red-950' },
  5: { text: '四面楚歌', desc: '精英阶层集体反对', color: 'text-red-800', bgColor: 'bg-red-900' },
  10: { text: '岌岌可危', desc: '失去了统治基础', color: 'text-red-700', bgColor: 'bg-red-800' },
  15: { text: '人心尽失', desc: '权贵们密谋废黜', color: 'text-red-600', bgColor: 'bg-red-700' },
  20: { text: '大厦将倾', desc: '支持率极低', color: 'text-red-600', bgColor: 'bg-red-700' },
  25: { text: '风雨飘摇', desc: '盟友纷纷离去', color: 'text-red-500', bgColor: 'bg-red-600' },
  30: { text: '朝不保夕', desc: '随时可能被抛弃', color: 'text-red-500', bgColor: 'bg-red-600' },
  35: { text: '如履薄冰', desc: '权贵们态度冷淡', color: 'text-orange-500', bgColor: 'bg-orange-600' },
  40: { text: '貌合神离', desc: '表面支持，实则观望', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  45: { text: '若即若离', desc: '支持不够坚定', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  50: { text: '不温不火', desc: '一般性的支持', color: 'text-yellow-400', bgColor: 'bg-yellow-500' },
  55: { text: '尚可接受', desc: '基本获得认可', color: 'text-yellow-300', bgColor: 'bg-yellow-400' },
  60: { text: '有口皆碑', desc: '口碑尚可', color: 'text-yellow-200', bgColor: 'bg-yellow-300' },
  65: { text: '得人心', desc: '权贵们支持你', color: 'text-green-200', bgColor: 'bg-green-300' },
  70: { text: '众望所归', desc: '获得广泛认可', color: 'text-green-300', bgColor: 'bg-green-400' },
  75: { text: '深得人心', desc: '精英阶层拥护', color: 'text-green-300', bgColor: 'bg-green-400' },
  80: { text: '一呼百应', desc: '权贵们积极响应', color: 'text-green-400', bgColor: 'bg-green-500' },
  85: { text: '登高一呼', desc: '从者云集', color: 'text-green-400', bgColor: 'bg-green-500' },
  90: { text: '一言九鼎', desc: '你的话语就是法律', color: 'text-green-500', bgColor: 'bg-green-600' },
  95: { text: '唯命是从', desc: '权贵们唯你马首是瞻', color: 'text-green-600', bgColor: 'bg-green-700' },
  100: { text: '天下归心', desc: '统治根基无比稳固', color: 'text-green-700', bgColor: 'bg-green-800' }
}

// 美国好感映射 (usRelation)
const US_RELATION_MAP = {
  0: { text: '核打击警告', desc: 'CIA正在策划暗杀', color: 'text-red-900', bgColor: 'bg-red-950' },
  5: { text: '航母警告', desc: '舰队正在驶来', color: 'text-red-800', bgColor: 'bg-red-900' },
  10: { text: '入侵在即', desc: '美军准备动手', color: 'text-red-700', bgColor: 'bg-red-800' },
  15: { text: '最后通牒', desc: '美国发出警告', color: 'text-red-600', bgColor: 'bg-red-700' },
  20: { text: '剑拔弩张', desc: '外交关系濒临破裂', color: 'text-red-600', bgColor: 'bg-red-700' },
  25: { text: '经济制裁', desc: '美国开始制裁', color: 'text-red-500', bgColor: 'bg-red-600' },
  30: { text: '援助冻结', desc: '资金链被切断', color: 'text-red-500', bgColor: 'bg-red-600' },
  35: { text: '冷淡以对', desc: '美国不理会你', color: 'text-orange-500', bgColor: 'bg-orange-600' },
  40: { text: '貌合神离', desc: '盟友关系名存实亡', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  45: { text: '若即若离', desc: '关系不温不火', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  50: { text: '普通外交', desc: '正常国家关系', color: 'text-yellow-400', bgColor: 'bg-yellow-500' },
  55: { text: '友好往来', desc: '有一定合作', color: 'text-yellow-300', bgColor: 'bg-yellow-400' },
  60: { text: '合作伙伴', desc: '美国看好你', color: 'text-yellow-200', bgColor: 'bg-yellow-300' },
  65: { text: '坚实盟友', desc: '获得美国支持', color: 'text-green-200', bgColor: 'bg-green-300' },
  70: { text: '铁杆朋友', desc: '美利坚的座上宾', color: 'text-green-300', bgColor: 'bg-green-400' },
  75: { text: '亲密无间', desc: '与美国关系极好', color: 'text-green-300', bgColor: 'bg-green-400' },
  80: { text: '战略伙伴', desc: '美国在非洲的代理人', color: 'text-green-400', bgColor: 'bg-green-500' },
  85: { text: '异父异母', desc: '亲如兄弟的友谊', color: 'text-green-400', bgColor: 'bg-green-500' },
  90: { text: '忠心耿耿', desc: '美国最可靠的盟友', color: 'text-green-500', bgColor: 'bg-green-600' },
  95: { text: '第五十一州', desc: '你就是美利坚的延伸', color: 'text-green-600', bgColor: 'bg-green-700' },
  100: { text: '自由灯塔', desc: '你是民主的楷模', color: 'text-green-700', bgColor: 'bg-green-800' }
}

// 苏联好感映射 (suRelation)
const SU_RELATION_MAP = {
  0: { text: '核导弹瞄准', desc: '克格勃准备行动', color: 'text-red-900', bgColor: 'bg-red-950' },
  5: { text: '坦克开进', desc: '红军准备南下', color: 'text-red-800', bgColor: 'bg-red-900' },
  10: { text: '政变策划', desc: '莫斯科想换代理人', color: 'text-red-700', bgColor: 'bg-red-800' },
  15: { text: '断交威胁', desc: '苏联发出警告', color: 'text-red-600', bgColor: 'bg-red-700' },
  20: { text: '剑拔弩张', desc: '苏美代理人冲突', color: 'text-red-600', bgColor: 'bg-red-700' },
  25: { text: '援助中断', desc: '经互会停止援助', color: 'text-red-500', bgColor: 'bg-red-600' },
  30: { text: '冷淡以对', desc: '克里姆林宫无视你', color: 'text-red-500', bgColor: 'bg-red-600' },
  35: { text: '意识形态', desc: '你是资本主义走狗', color: 'text-orange-500', bgColor: 'bg-orange-600' },
  40: { text: '互不信任', desc: '互相提防的关系', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  45: { text: '若即若离', desc: '关系一般', color: 'text-orange-400', bgColor: 'bg-orange-500' },
  50: { text: '正常邦交', desc: '外交关系存在', color: 'text-yellow-400', bgColor: 'bg-yellow-500' },
  55: { text: '友好接触', desc: '有一定交流', color: 'text-yellow-300', bgColor: 'bg-yellow-400' },
  60: { text: '贸易伙伴', desc: '开始经济往来', color: 'text-yellow-200', bgColor: 'bg-yellow-300' },
  65: { text: '同志关系', desc: '获得苏联认可', color: 'text-green-200', bgColor: 'bg-green-300' },
  70: { text: '亲密战友', desc: '社会主义兄弟', color: 'text-green-300', bgColor: 'bg-green-400' },
  75: { text: '革命伙伴', desc: '共同的理想', color: 'text-green-300', bgColor: 'bg-green-400' },
  80: { text: '战略同盟', desc: '苏联在非洲的支点', color: 'text-green-400', bgColor: 'bg-green-500' },
  85: { text: '同志加兄弟', desc: '牢不可破的友谊', color: 'text-green-400', bgColor: 'bg-green-500' },
  90: { text: '红色堡垒', desc: '苏联最可靠的盟友', color: 'text-green-500', bgColor: 'bg-green-600' },
  95: { text: '第16个加盟国', desc: '你就是苏联的一部分', color: 'text-green-600', bgColor: 'bg-green-700' },
  100: { text: '共产主义灯塔', desc: '你是红色革命的楷模', color: 'text-green-700', bgColor: 'bg-green-800' }
}

// 抽象度映射 (abstractness)
const ABSTRACTNESS_MAP = {
  0: { text: '凡夫俗子', desc: '你是一个正常的独裁者', color: 'text-gray-400', bgColor: 'bg-gray-500' },
  5: { text: '略有小异', desc: '偶尔有些奇怪的想法', color: 'text-gray-300', bgColor: 'bg-gray-400' },
  10: { text: '与众不同', desc: '人们觉得你不太一样', color: 'text-purple-200', bgColor: 'bg-purple-300' },
  15: { text: '特立独行', desc: '经常做出惊人之举', color: 'text-purple-300', bgColor: 'bg-purple-400' },
  20: { text: '标新立异', desc: '你的行为难以预测', color: 'text-purple-300', bgColor: 'bg-purple-400' },
  25: { text: '行为艺术', desc: '民众觉得你在表演', color: 'text-purple-400', bgColor: 'bg-purple-500' },
  30: { text: '荒诞不经', desc: '你的决策匪夷所思', color: 'text-purple-400', bgColor: 'bg-purple-500' },
  35: { text: '疯癫初现', desc: '人们怀疑你的精神状态', color: 'text-pink-400', bgColor: 'bg-pink-500' },
  40: { text: '狂人日记', desc: '你的行为开始脱离现实', color: 'text-pink-500', bgColor: 'bg-pink-600' },
  45: { text: '不可理喻', desc: '没人能理解你的想法', color: 'text-pink-500', bgColor: 'bg-pink-600' },
  50: { text: '极度抽象', desc: '你的统治进入超现实领域', color: 'text-pink-600', bgColor: 'bg-pink-700' },
  55: { text: '魔幻现实', desc: '现实与幻想的边界模糊', color: 'text-pink-600', bgColor: 'bg-pink-700' },
  60: { text: '超现实派', desc: '你的决策像梦境一样', color: 'text-fuchsia-500', bgColor: 'bg-fuchsia-600' },
  65: { text: '达利再世', desc: '时间在你手中融化', color: 'text-fuchsia-600', bgColor: 'bg-fuchsia-700' },
  70: { text: '荒诞派大师', desc: '你是存在主义的化身', color: 'text-fuchsia-600', bgColor: 'bg-fuchsia-700' },
  75: { text: '后现代暴君', desc: '现实由你重新定义', color: 'text-fuchsia-700', bgColor: 'bg-fuchsia-800' },
  80: { text: '概念艺术家', desc: '国家是你的画布', color: 'text-fuchsia-700', bgColor: 'bg-fuchsia-800' },
  85: { text: '现实扭曲者', desc: '物理法则在你面前失效', color: 'text-violet-700', bgColor: 'bg-violet-800' },
  90: { text: '克苏鲁化身', desc: '凡人无法理解你的存在', color: 'text-violet-800', bgColor: 'bg-violet-900' },
  95: { text: '旧日支配者', desc: '你是疯狂的源头', color: 'text-violet-900', bgColor: 'bg-violet-950' },
  100: { text: '通辽之主', desc: '你已经超越了人类', color: 'text-violet-950', bgColor: 'bg-black' }
}

// 映射字典集合
const STAT_MAPS = {
  civilianAnger: CIVILIAN_ANGER_MAP,
  militaryLoyalty: MILITARY_LOYALTY_MAP,
  eliteSupport: ELITE_SUPPORT_MAP,
  usRelation: US_RELATION_MAP,
  suRelation: SU_RELATION_MAP,
  abstractness: ABSTRACTNESS_MAP
}

/**
 * 获取数值对应的模糊描述
 * @param {string} statKey - 属性键名
 * @param {number} value - 数值 (0-100)
 * @returns {Object} 包含 text, desc, color, bgColor 的对象
 */
export function getFuzzyStat(statKey, value) {
  const map = STAT_MAPS[statKey]
  if (!map) {
    return { text: `${value}`, desc: '', color: 'text-gray-400', bgColor: 'bg-gray-500' }
  }

  // 将值对齐到5的倍数
  const alignedValue = Math.floor(value / 5) * 5
  return map[alignedValue] || map[0]
}

/**
 * 获取数值变化的模糊描述（用于事件选项）
 * @param {number} change - 变化值（可为负数）
 * @returns {Object} 包含 arrows, color, intensity 的对象
 */
export function getFuzzyChange(change) {
  const absChange = Math.abs(change)

  if (absChange === 0) {
    return { arrows: '➡️', color: 'text-gray-400', intensity: 'none', direction: 'neutral' }
  }

  const isPositive = change > 0
  const arrow = isPositive ? '⬆️' : '⬇️'

  if (absChange <= 10) {
    return {
      arrows: arrow,
      color: isPositive ? 'text-green-400' : 'text-red-400',
      intensity: 'slight',
      direction: isPositive ? 'up' : 'down',
      text: isPositive ? '小幅上升' : '小幅下降'
    }
  } else if (absChange <= 20) {
    return {
      arrows: arrow + arrow,
      color: isPositive ? 'text-green-500' : 'text-red-500',
      intensity: 'significant',
      direction: isPositive ? 'up' : 'down',
      text: isPositive ? '显著上升' : '显著下降'
    }
  } else {
    return {
      arrows: arrow + arrow + arrow,
      color: isPositive ? 'text-red-600' : 'text-red-600',
      intensity: 'extreme',
      direction: isPositive ? 'up' : 'down',
      text: isPositive ? '极具飙升' : '极具暴跌'
    }
  }
}

/**
 * 格式化效果为模糊描述（用于事件选项预览）
 * @param {Object} effects - 效果对象
 * @returns {string} 格式化后的模糊描述
 */
export function formatFuzzyEffects(effects) {
  if (!effects) return ''

  const statNames = {
    treasury: '国库',
    swissBank: '瑞士银行',
    civilianAnger: '平民怨气',
    militaryLoyalty: '军队忠诚',
    eliteSupport: '权贵支持',
    usRelation: '美关系',
    suRelation: '苏关系',
    abstractness: '抽象度'
  }

  const texts = []
  Object.entries(effects).forEach(([key, value]) => {
    if (key === 'treasury' || key === 'swissBank') {
      // 精确显示（真金白银）
      const sign = value > 0 ? '+' : ''
      texts.push(`${statNames[key]}${sign}${value}`)
    } else {
      // 模糊显示
      const fuzzyChange = getFuzzyChange(value)
      texts.push(`${statNames[key]}${fuzzyChange.arrows}`)
    }
  })

  return texts.join('，')
}

/**
 * 判断是否应该显示精确数字
 * @param {string} statKey - 属性键名
 * @returns {boolean}
 */
export function shouldShowExactValue(statKey) {
  // 只有国库和瑞士银行显示精确数字
  return statKey === 'treasury' || statKey === 'swissBank'
}
