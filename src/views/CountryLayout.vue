<script setup>
import { ref, computed } from 'vue'
import {
  appointMinister,
  begForAid,
  collectTaxes,
  dismissMinister,
  enactPolicy,
  getAvailablePolicies,
  refreshMinistersPool,
  repealPolicy,
  rewardMilitary
} from '../stores/gameStore.js'

const props = defineProps({
  engine: {
    type: Object,
    required: true
  }
})

const emit = defineEmits([
  'show-event',
  'show-gameover',
  'show-timejump',
  'show-president-exit',
  'show-paralysis',
  'show-black-market',
  'show-escape-option',
  'show-coup'
])

// 解构引擎
const {
  gameState,
  currentPresident,
  currentPresidentSkills,
  currentAP,
  isProcessing,
  processNextTurn,
  processSkillUse,
  addLog
} = props.engine

// 本地状态
const activeDepartment = ref('cabinet')
const isFastForwarding = ref(false)

const positionLabels = {
  defense: { name: '国防部长', icon: '🛡️' },
  economy: { name: '经济部长', icon: '💰' },
  foreign: { name: '外交部长', icon: '🌍' }
}

const statLabels = {
  treasury: '国库',
  swissBank: '瑞士银行',
  militaryLoyalty: '军队忠诚',
  eliteSupport: '权贵支持',
  civilianAnger: '平民怨气',
  usRelation: '美关系',
  suRelation: '苏关系',
  abstractness: '抽象度',
  development: '发展度',
  corruption: '腐败度',
  stability: '稳定度'
}

const cabinetEntries = computed(() =>
  Object.entries(positionLabels).map(([key, meta]) => ({
    key,
    ...meta,
    minister: gameState.cabinet?.[key] || null
  }))
)

const activePolicyDetails = computed(() => {
  const policies = gameState.scenario?.policies || []
  return (gameState.activePolicies || [])
    .map(id => policies.find(policy => policy.id === id))
    .filter(Boolean)
})

const availablePolicies = computed(() => getAvailablePolicies())

function getTraitHint(tag) {
  if (tag.includes('鸟粪') || tag.includes('石油') || tag.includes('橡胶') || tag.includes('血钻') || tag.includes('土豪') || tag.includes('暴发户')) {
    return '资源导向：国库更容易波动。'
  }
  if (tag.includes('外交') || tag.includes('公敌') || tag.includes('退群') || tag.includes('支票') || tag.includes('后院')) {
    return '外交导向：化缘和关系变化会更极端。'
  }
  if (tag.includes('政变') || tag.includes('军') || tag.includes('雇佣兵') || tag.includes('城管') || tag.includes('碉堡')) {
    return '军权导向：军队忠诚和政变风险会变化。'
  }
  if (tag.includes('神医') || tag.includes('无神论') || tag.includes('宇宙') || tag.includes('虚空') || tag.includes('初中生') || tag.includes('抽象')) {
    return '抽象导向：抽象度更容易攀升。'
  }
  return '会影响这个国家的被动结算。'
}

const countryTraits = computed(() =>
  (gameState.scenario?.tags || []).map(tag => ({
    tag,
    hint: getTraitHint(tag)
  }))
)

function getMinisterTag(minister) {
  if (!minister) return ''
  if (minister.desc) return minister.desc
  if (minister.ability >= 8 && minister.loyalty >= 8) return '国之栋梁'
  if (minister.ability >= 8 && minister.loyalty <= 3) return '硬核狠人'
  if (minister.ability <= 3 && minister.loyalty >= 8) return '忠诚废物'
  if (minister.ability <= 3 && minister.loyalty <= 3) return '又菜又反'
  if (minister.abstractness >= 8) return '极度抽象'
  return '中庸之辈'
}

function formatEffects(effects) {
  if (!effects || Object.keys(effects).length === 0) return '无'
  return Object.entries(effects)
    .map(([key, value]) => `${statLabels[key] || key}${value > 0 ? '+' : ''}${value}`)
    .join('，')
}

function policyEffects(policy) {
  const parts = []
  if (policy.immediate_effects) {
    parts.push(`即时：${formatEffects(policy.immediate_effects)}`)
  }
  if (policy.monthly_effects) {
    parts.push(`每月：${formatEffects(policy.monthly_effects)}`)
  }
  if (policy.triggers?.event) {
    parts.push(policy.triggers.delay ? `${policy.triggers.delay}个月后触发事件` : '触发事件')
  }
  return parts.join(' | ') || '无持续效果'
}

function onRefreshMinisters() {
  refreshMinistersPool()
}

function onAppoint(position, minister) {
  appointMinister(position, minister)
}

function onDismiss(position) {
  dismissMinister(position)
}

function onEnactPolicy(policy) {
  enactPolicy(policy.id)
}

function onRepealPolicy(policy) {
  repealPolicy(policy.id)
}

function onCollectTaxes() {
  collectTaxes()
}

function onRewardMilitary() {
  rewardMilitary()
}

function onBegForAid() {
  begForAid()
}

// 时间控制
async function handleNextTurn(months = 1) {
  isFastForwarding.value = months > 1

  const result = await processNextTurn(months)

  isFastForwarding.value = false

  if (result.gameOver) {
    emit('show-gameover', result.reason)
    return
  }

  if (result.eventTriggered && result.eventData) {
    const { type, event, data } = result.eventData

    if (type === 'coup') {
      emit('show-coup', data)
    } else if (type === 'paralysis') {
      emit('show-paralysis', data)
    } else if (type === 'event') {
      emit('show-event', event)
    }
  }
}

// 技能使用
function onSkillUsed(skill) {
  const result = processSkillUse(skill.id)
  if (result.success) {
    addLog(`👑 使用了【${skill.name}】`)
  }
}

// 黑市
function onShowBlackMarket() {
  emit('show-black-market')
}

// 获取状态条颜色
function getBarColor(value) {
  if (value >= 70) return 'bg-green-500'
  if (value >= 40) return 'bg-yellow-500'
  return 'bg-red-500'
}
</script>

<template>
  <div class="h-full flex flex-col">
    <!-- Header -->
    <header class="bg-gray-800/80 rounded-xl p-4 mb-4 flex justify-between items-center border border-gray-700">
      <div class="flex items-center gap-6">
        <div class="flex items-center gap-3">
          <img
            v-if="currentPresident?.portrait"
            :src="currentPresident.portrait"
            class="w-12 h-12 rounded-lg object-cover border-2"
            :style="{ borderColor: currentPresident?.theme_color || '#FFD700' }"
          />
          <div>
            <h2 class="font-bold text-yellow-400">{{ currentPresident?.name || '未知' }}</h2>
            <p class="text-xs text-gray-400">{{ gameState.scenario?.country_name }}</p>
          </div>
        </div>

        <div class="h-8 w-px bg-gray-600"></div>

        <div class="text-xl">
          📅 {{ gameState.year }}年{{ gameState.month }}月
        </div>

        <div class="h-8 w-px bg-gray-600"></div>

        <div class="flex items-center gap-4">
          <div>
            💰 <span :class="gameState.treasury < 0 ? 'text-red-400' : 'text-[#d8be7e]'">{{ gameState.treasury }}</span>
          </div>
          <div>
            🏦 <span class="text-yellow-400">{{ gameState.swissBank }}</span>
          </div>
          <div>
            ⚡ <span class="text-[#c9d39a]">{{ currentAP }}</span>/2
          </div>
        </div>
      </div>

      <!-- 黑市按钮 -->
      <button
        @click="onShowBlackMarket"
        class="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm flex items-center gap-2"
      >
        <span>💀</span>
        <span>黑市</span>
      </button>
    </header>

    <!-- Main Content -->
    <div class="flex-1 grid grid-cols-12 gap-4 min-h-0">
      <!-- Left: Stats Panel -->
      <aside class="col-span-3 bg-gray-800/80 rounded-xl p-4 border border-gray-700 overflow-y-auto">
        <h3 class="font-bold mb-4 text-center border-b border-gray-700 pb-2">📊 国家状态</h3>

        <!-- 国库 -->
        <div class="mb-4">
          <div class="flex justify-between text-sm mb-1">
            <span class="text-gray-400">💰 国库</span>
              <span :class="gameState.treasury < 0 ? 'text-red-400' : 'text-[#d8be7e]'">{{ gameState.treasury }}</span>
          </div>
          <div class="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              class="h-full transition-all"
              :class="getBarColor(Math.min(100, Math.max(0, (gameState.treasury + 1000) / 2000 * 100)))"
              :style="{ width: `${Math.min(100, Math.max(0, (gameState.treasury + 1000) / 2000 * 100))}%` }"
            />
          </div>
        </div>

        <!-- 三方忠诚 -->
        <div class="space-y-3">
          <div>
            <div class="flex justify-between text-sm mb-1">
              <span class="text-gray-400">🎖️ 军队忠诚</span>
              <span>{{ gameState.militaryLoyalty }}</span>
            </div>
            <div class="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                class="h-full bg-[#b48749] transition-all"
                :style="{ width: `${gameState.militaryLoyalty}%` }"
              />
            </div>
          </div>

          <div>
            <div class="flex justify-between text-sm mb-1">
              <span class="text-gray-400">🍷 权贵支持</span>
              <span>{{ gameState.eliteSupport }}</span>
            </div>
            <div class="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                class="h-full bg-[#8c5645] transition-all"
                :style="{ width: `${gameState.eliteSupport}%` }"
              />
            </div>
          </div>

          <div>
            <div class="flex justify-between text-sm mb-1">
              <span class="text-gray-400">🔥 平民怨气</span>
              <span :class="gameState.civilianAnger > 70 ? 'text-red-400' : ''">{{ gameState.civilianAnger }}</span>
            </div>
            <div class="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                class="h-full transition-all"
                :class="getBarColor(100 - gameState.civilianAnger)"
                :style="{ width: `${gameState.civilianAnger}%` }"
              />
            </div>
          </div>
        </div>

        <!-- 外交关系 -->
        <div class="mt-6 pt-4 border-t border-gray-700">
          <h4 class="text-sm font-bold mb-3 text-gray-400">🌍 外交关系</h4>
          <div class="space-y-2">
            <div class="flex justify-between text-sm">
              <span>🦅 美国</span>
              <span :class="gameState.usRelation > 50 ? 'text-[#c2d298]' : 'text-[#ddb66f]'">{{ gameState.usRelation }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span>☭ 苏联</span>
              <span :class="gameState.suRelation > 50 ? 'text-[#c2d298]' : gameState.suRelationLocked ? 'text-gray-500' : 'text-[#ddb66f]'">
                {{ gameState.suRelationLocked ? '已解体' : gameState.suRelation }}
              </span>
            </div>
          </div>
        </div>

        <div class="mt-6 pt-4 border-t border-gray-700">
          <h4 class="text-sm font-bold mb-3 text-gray-400">🧭 国家特质</h4>
          <div v-if="countryTraits.length" class="space-y-2">
            <div
              v-for="trait in countryTraits"
              :key="trait.tag"
              class="bg-gray-900/60 border border-gray-700 rounded-lg px-3 py-2"
            >
              <div class="text-sm font-semibold text-gray-100">{{ trait.tag }}</div>
              <div class="text-xs text-gray-400 mt-1 leading-relaxed">{{ trait.hint }}</div>
            </div>
          </div>
          <div v-else class="text-xs text-gray-500">
            这个国家没有额外特质。
          </div>
        </div>
      </aside>

      <!-- Center: Main Panel -->
      <main class="col-span-6 bg-gray-800/80 rounded-xl p-4 border border-gray-700 overflow-y-auto">
        <!-- Department Tabs -->
        <div class="flex gap-2 mb-4">
          <button
            v-for="dept in ['cabinet', 'policies', 'finance', 'diplomacy']"
            :key="dept"
            @click="activeDepartment = dept"
            class="flex-1 py-2 rounded-lg text-sm font-semibold transition"
            :class="activeDepartment === dept ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'"
          >
            {{ { cabinet: '👔 内阁', policies: '📜 法案', finance: '💰 财政', diplomacy: '🌍 外交' }[dept] }}
          </button>
        </div>

        <!-- Content based on active department -->
        <div class="space-y-4">
          <div v-if="activeDepartment === 'cabinet'" class="space-y-4">
            <section>
              <div class="flex justify-between items-center mb-3">
                <h3 class="font-bold text-yellow-400">当前内阁</h3>
                <span class="text-xs text-gray-400">任免消耗 1 AP</span>
              </div>

              <div class="grid grid-cols-1 gap-3">
                <div
                  v-for="entry in cabinetEntries"
                  :key="entry.key"
                  class="bg-gray-900/60 border border-gray-700 rounded-lg p-3"
                >
                  <div class="flex justify-between gap-3">
                    <div>
                      <div class="text-sm text-gray-400">{{ entry.icon }} {{ entry.name }}</div>
                      <div v-if="entry.minister" class="mt-1 font-bold">
                        {{ entry.minister.name }}
                        <span class="text-xs text-gray-500">{{ entry.minister.title }}</span>
                      </div>
                      <div v-else class="mt-1 text-gray-500">空缺</div>
                    </div>
                    <button
                      v-if="entry.minister"
                      @click="onDismiss(entry.key)"
                      :disabled="currentAP < 1"
                      class="px-3 py-1 rounded bg-red-900/70 text-sm transition"
                      :class="currentAP >= 1 ? 'hover:bg-red-800' : 'opacity-50 cursor-not-allowed'"
                    >
                      撤换
                    </button>
                  </div>

                  <div v-if="entry.minister" class="mt-2 grid grid-cols-3 gap-2 text-xs text-gray-300">
                    <span>能力 {{ entry.minister.ability }}</span>
                    <span>忠诚 {{ entry.minister.loyalty }}</span>
                    <span>抽象 {{ entry.minister.abstractness }}</span>
                  </div>
                  <p v-if="entry.minister" class="mt-2 text-xs text-gray-400 leading-relaxed">
                    {{ getMinisterTag(entry.minister) }}
                  </p>
                </div>
              </div>
            </section>

            <section class="pt-4 border-t border-gray-700">
              <div class="flex justify-between items-center mb-3">
                <h3 class="font-bold text-yellow-400">人才池</h3>
                <button
                  @click="onRefreshMinisters"
                  class="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 text-sm transition"
                >
                  刷新
                </button>
              </div>

              <div v-if="gameState.ministersPool?.length" class="space-y-3">
                <div
                  v-for="minister in gameState.ministersPool"
                  :key="minister.id"
                  class="bg-gray-900/60 border border-gray-700 rounded-lg p-3"
                >
                  <div class="flex justify-between gap-3">
                    <div>
                      <div class="font-bold">
                        {{ minister.name }}
                        <span class="text-xs text-gray-500">{{ minister.title }}</span>
                      </div>
                      <div class="mt-1 text-xs text-gray-300">
                        能力 {{ minister.ability }} / 忠诚 {{ minister.loyalty }} / 抽象 {{ minister.abstractness }}
                      </div>
                    </div>
                    <span class="text-xs px-2 py-1 h-fit rounded bg-purple-900/60 text-purple-200">
                      {{ positionLabels[minister.type]?.name || '通用人才' }}
                    </span>
                  </div>
                  <p class="mt-2 text-xs text-gray-400 leading-relaxed">{{ getMinisterTag(minister) }}</p>
                  <div class="mt-3 grid grid-cols-3 gap-2">
                    <button
                      v-for="entry in cabinetEntries"
                      :key="entry.key"
                      @click="onAppoint(entry.key, minister)"
                      :disabled="currentAP < 1"
                      class="py-1 rounded bg-purple-800 text-xs transition"
                      :class="currentAP >= 1 ? 'hover:bg-purple-700' : 'opacity-50 cursor-not-allowed'"
                    >
                      任命{{ entry.name }}
                    </button>
                  </div>
                </div>
              </div>
              <div v-else class="text-center text-gray-500 py-8">
                暂无可用人才
              </div>
            </section>
          </div>

          <div v-else-if="activeDepartment === 'policies'" class="space-y-4">
            <section>
              <h3 class="font-bold text-yellow-400 mb-3">已生效政策</h3>
              <div v-if="activePolicyDetails.length" class="space-y-3">
                <div
                  v-for="policy in activePolicyDetails"
                  :key="policy.id"
                  class="bg-gray-900/60 border border-gray-700 rounded-lg p-3"
                >
                  <div class="flex justify-between gap-3">
                    <div>
                      <div class="font-bold">{{ policy.icon || '📜' }} {{ policy.name }}</div>
                      <p class="mt-1 text-xs text-gray-400 leading-relaxed">{{ policy.description }}</p>
                    </div>
                    <button
                      @click="onRepealPolicy(policy)"
                      :disabled="currentAP < 1"
                      class="px-3 py-1 h-fit rounded bg-red-900/70 text-sm transition"
                      :class="currentAP >= 1 ? 'hover:bg-red-800' : 'opacity-50 cursor-not-allowed'"
                    >
                      废除
                    </button>
                  </div>
                  <div class="mt-2 text-xs text-green-300">{{ policyEffects(policy) }}</div>
                </div>
              </div>
              <div v-else class="text-center text-gray-500 py-5 bg-gray-900/40 rounded-lg border border-gray-700">
                暂无生效政策
              </div>
            </section>

            <section class="pt-4 border-t border-gray-700">
              <h3 class="font-bold text-yellow-400 mb-3">可颁布政策</h3>
              <div v-if="availablePolicies.length" class="space-y-3">
                <div
                  v-for="policy in availablePolicies"
                  :key="policy.id"
                  class="bg-gray-900/60 border border-gray-700 rounded-lg p-3"
                >
                  <div class="flex justify-between gap-3">
                    <div>
                      <div class="font-bold">
                        {{ policy.icon || '📜' }} {{ policy.name }}
                        <span v-if="policy.exclusive" class="ml-2 text-xs text-yellow-300">专属</span>
                      </div>
                      <p class="mt-1 text-xs text-gray-400 leading-relaxed">{{ policy.description }}</p>
                    </div>
                    <button
                      @click="onEnactPolicy(policy)"
                      :disabled="currentAP < policy.cost_ap"
                      class="px-3 py-1 h-fit rounded bg-purple-700 text-sm transition"
                      :class="currentAP >= policy.cost_ap ? 'hover:bg-purple-600' : 'opacity-50 cursor-not-allowed'"
                    >
                      颁布
                    </button>
                  </div>
                  <div class="mt-2 flex flex-wrap gap-2 text-xs">
                    <span class="px-2 py-1 rounded bg-gray-700">⚡ {{ policy.cost_ap }} AP</span>
                    <span class="px-2 py-1 rounded bg-green-900/50 text-green-200">{{ policyEffects(policy) }}</span>
                  </div>
                </div>
              </div>
              <div v-else class="text-center text-gray-500 py-8">
                没有可颁布的新政策
              </div>
            </section>
          </div>

          <div v-else-if="activeDepartment === 'finance'" class="space-y-3">
            <div class="bg-gray-900/60 border border-gray-700 rounded-lg p-4">
              <div class="flex justify-between items-start gap-4">
                <div>
                  <h3 class="font-bold text-yellow-400">横征暴敛</h3>
                  <p class="mt-1 text-sm text-gray-400">国库 +200，平民怨气 +15，权贵支持 -5。</p>
                </div>
                <button
                  @click="onCollectTaxes"
                  :disabled="currentAP < 1"
                  class="px-4 py-2 rounded bg-yellow-700 text-sm font-bold transition"
                  :class="currentAP >= 1 ? 'hover:bg-yellow-600' : 'opacity-50 cursor-not-allowed'"
                >
                  征税
                </button>
              </div>
            </div>

            <div class="bg-gray-900/60 border border-gray-700 rounded-lg p-4">
              <div class="flex justify-between items-start gap-4">
                <div>
                  <h3 class="font-bold text-yellow-400">双倍军饷</h3>
                  <p class="mt-1 text-sm text-gray-400">国库 -150，军队忠诚 +20。没钱也能发，后果自己扛。</p>
                </div>
                <button
                  @click="onRewardMilitary"
                  :disabled="currentAP < 1"
                  class="px-4 py-2 rounded bg-[#6d4031] text-sm font-bold transition"
                  :class="currentAP >= 1 ? 'hover:bg-[#83503d]' : 'opacity-50 cursor-not-allowed'"
                >
                  劳军
                </button>
              </div>
            </div>

            <div class="bg-gray-900/60 border border-gray-700 rounded-lg p-4">
              <div class="flex justify-between items-start gap-4">
                <div>
                  <h3 class="font-bold text-yellow-400">黑市提款</h3>
                  <p class="mt-1 text-sm text-gray-400">用脏钱解决短期问题，通常会制造长期问题。</p>
                </div>
                <button
                  @click="onShowBlackMarket"
                  class="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 text-sm font-bold transition"
                >
                  黑市
                </button>
              </div>
            </div>
          </div>

          <div v-else-if="activeDepartment === 'diplomacy'" class="space-y-3">
            <div class="bg-gray-900/60 border border-gray-700 rounded-lg p-4">
              <div class="flex justify-between items-start gap-4">
                <div>
                  <h3 class="font-bold text-yellow-400">冷战化缘</h3>
                  <p class="mt-1 text-sm text-gray-400">
                    在美国和苏联之间来回伸手。外交部长能力越高，援助金额和暴击概率越高。
                  </p>
                  <div class="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-300">
                    <span>美国关系：{{ gameState.usRelation }}</span>
                    <span>苏联关系：{{ gameState.suRelationLocked ? '已解体' : gameState.suRelation }}</span>
                  </div>
                </div>
                <button
                  @click="onBegForAid"
                  :disabled="currentAP < 1 || gameState.suRelationLocked"
                  class="px-4 py-2 rounded bg-[#4f5f39] text-sm font-bold transition"
                  :class="currentAP >= 1 && !gameState.suRelationLocked ? 'hover:bg-[#627547]' : 'opacity-50 cursor-not-allowed'"
                >
                  化缘
                </button>
              </div>
            </div>

            <div class="bg-gray-900/60 border border-gray-700 rounded-lg p-4">
              <h3 class="font-bold text-yellow-400">外交提醒</h3>
              <p class="mt-1 text-sm text-gray-400 leading-relaxed">
                苏联解体后，冷战化缘入口会关闭；这类国家后期要靠政策、财政和黑市继续撑局面。
              </p>
            </div>
          </div>
        </div>

      </main>

      <!-- Right: Actions Panel -->
      <aside class="col-span-3 bg-gray-800/80 rounded-xl p-4 border border-gray-700">
        <h3 class="font-bold mb-4 text-center border-b border-gray-700 pb-2">⚡ 行动</h3>

        <div class="mb-4 rounded-lg border border-gray-700 bg-gray-900/70">
          <div class="px-3 py-2 border-b border-gray-700 text-sm font-bold text-gray-300">📜 游戏日志</div>
          <div class="max-h-56 overflow-y-auto space-y-2 px-3 py-3 text-sm">
            <div
              v-for="(log, index) in gameState.logs.slice(0, 20)"
              :key="index"
              class="rounded bg-gray-800/70 px-2 py-1 text-gray-300"
            >
              {{ log }}
            </div>
            <div v-if="gameState.logs.length === 0" class="text-gray-500 text-center py-4">
              暂无日志
            </div>
          </div>
        </div>

        <!-- Skills -->
        <div v-if="currentPresidentSkills?.length > 0" class="mb-4">
          <h4 class="text-sm text-gray-400 mb-2">专属技能</h4>
          <div class="space-y-2">
            <button
              v-for="skill in currentPresidentSkills"
              :key="skill.id"
              @click="onSkillUsed(skill)"
              :disabled="currentAP < skill.cost_ap"
              class="w-full p-2 bg-gray-700 rounded-lg text-left text-sm transition"
              :class="currentAP >= skill.cost_ap ? 'hover:bg-gray-600' : 'opacity-50 cursor-not-allowed'"
            >
              <div class="font-semibold">{{ skill.name }}</div>
              <div class="text-xs text-gray-400">⚡ {{ skill.cost_ap }} AP</div>
            </button>
          </div>
        </div>

        <!-- Time Controls -->
        <div class="border-t border-gray-700 pt-4">
          <h4 class="text-sm text-gray-400 mb-2">时间控制</h4>
          <div class="grid grid-cols-3 gap-2">
            <button
              @click="handleNextTurn(1)"
              :disabled="isProcessing"
              class="py-2 bg-[#6a3428] rounded-lg text-sm font-bold transition"
              :class="isProcessing ? 'opacity-50' : 'hover:bg-[#804133]'"
            >
              1月
            </button>
            <button
              @click="handleNextTurn(3)"
              :disabled="isProcessing"
              class="py-2 bg-[#7b6237] rounded-lg text-sm font-bold transition"
              :class="isProcessing ? 'opacity-50' : 'hover:bg-[#927545]'"
            >
              1季
            </button>
            <button
              @click="handleNextTurn(12)"
              :disabled="isProcessing"
              class="py-2 bg-[#526540] rounded-lg text-sm font-bold transition"
              :class="isProcessing ? 'opacity-50' : 'hover:bg-[#657a4f]'"
            >
              1年
            </button>
          </div>
          <div v-if="isFastForwarding" class="mt-2 text-center text-xs text-yellow-400 animate-pulse">
            快进中...
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
