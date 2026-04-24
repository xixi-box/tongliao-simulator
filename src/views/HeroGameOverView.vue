<script setup>
import { computed } from 'vue'
import { gameState, viewState, resetGame, goHome } from '../stores/gameStore.js'
import AvatarImage from '../components/AvatarImage.vue'

const stats = computed(() => gameState.gameOverInfo)
const hero = computed(() => gameState.scenario)
const isWin = computed(() => stats.value?.isWin || false)

function handleRestart() {
  resetGame()
  viewState.currentView = 'playing'
}

function handleBackHome() {
  goHome()
}

// 获取死亡原因类型
function getDeathType() {
  const reason = stats.value?.reason || ''
  if (reason.includes('暗杀') || reason.includes('刺杀') || reason.includes('枪') || reason.includes('炸')) {
    return 'assassination'
  }
  if (reason.includes('病') || reason.includes('疫') || reason.includes('死')) {
    return 'disease'
  }
  if (reason.includes('老') || reason.includes('自然') || stats.value?.endingType === 'natural_death') {
    return 'old_age'
  }
  if (reason.includes('疯') || reason.includes('精神病')) {
    return 'madness'
  }
  if (isWin.value) {
    return 'victory'
  }
  return 'unknown'
}

// 获取宿命完成度等级
function resolveObsessionPercent() {
  const obsession = stats.value?.obsession ?? gameState.gameOverInfo?.obsession ?? gameState.obsession ?? 0
  if (typeof obsession === 'number') return Math.round(obsession)
  if (obsession && typeof obsession === 'object' && obsession.max) {
    return Math.round((obsession.current / obsession.max) * 100)
  }
  return 0
}

function getObsessionLevel() {
  const obsession = resolveObsessionPercent()
  if (obsession >= 100) return 'complete'
  if (obsession >= 75) return 'high'
  if (obsession >= 50) return 'medium'
  if (obsession >= 25) return 'low'
  return 'none'
}

// 动态生成墓志铭
function generateEpitaph() {
  const deathType = getDeathType()
  const obsessionLevel = getObsessionLevel()
  const heroName = hero.value?.hero_name || '这位狠人'
  const heroTitle = hero.value?.hero_title || hero.value?.title || ''

  // 结局标题映射
  const endings = {
    victory: {
      complete: { title: '不朽的狂想', icon: '👑' },
      high: { title: '传奇永生', icon: '⭐' },
      medium: { title: '功过参半', icon: '📖' },
      low: { title: '侥幸通关', icon: '🎭' },
      none: { title: '无执念者', icon: '💭' }
    },
    old_age: {
      complete: { title: '寿终正寝', icon: '🕊️' },
      high: { title: '含笑九泉', icon: '😌' },
      medium: { title: '平淡一生', icon: '🍂' },
      low: { title: '遗憾离世', icon: '😔' },
      none: { title: '被遗忘者', icon: '🪦' }
    },
    disease: {
      complete: { title: '殉道者', icon: '✝️' },
      high: { title: '英年早逝', icon: '🥀' },
      medium: { title: '病魔缠身', icon: '🏥' },
      low: { title: '壮志未酬', icon: '💔' },
      none: { title: '病榻孤魂', icon: '👻' }
    },
    assassination: {
      complete: { title: '殉国的先知', icon: '⚔️' },
      high: { title: '壮志未酬', icon: '🔥' },
      medium: { title: '死于非命', icon: '🗡️' },
      low: { title: '草芥人命', icon: '💀' },
      none: { title: '无名尸骨', icon: '⚰️' }
    },
    madness: {
      complete: { title: '疯狂的圣人', icon: '🌀' },
      high: { title: '癫狂的天才', icon: '🎪' },
      medium: { title: '疯人院的囚徒', icon: '🏚️' },
      low: { title: '迷失的灵魂', icon: '👤' },
      none: { title: '彻底疯狂', icon: '🤪' }
    },
    unknown: {
      complete: { title: '神秘的终章', icon: '❓' },
      high: { title: '未解之谜', icon: '🔮' },
      medium: { title: '烟消云散', icon: '☁️' },
      low: { title: '不了了之', icon: '📝' },
      none: { title: '无名结局', icon: '❔' }
    }
  }

  const ending = endings[deathType]?.[obsessionLevel] || endings.unknown.none

  // 根据剧本ID获取特定墓志铭文本
  const scenarioEpitaphs = getScenarioEpitaphs(deathType, obsessionLevel, heroName, heroTitle)

  return {
    ...ending,
    text: scenarioEpitaphs
  }
}

// 获取剧本特定的墓志铭
function getScenarioEpitaphs(deathType, obsessionLevel, heroName, heroTitle) {
  const scenarioId = hero.value?.scenario_id || ''

  // 诺顿一世的特定墓志铭
  if (scenarioId.includes('norton')) {
    return getNortonEpitaphs(deathType, obsessionLevel, heroName, heroTitle)
  }

  // 通用墓志铭模板
  return getGenericEpitaphs(deathType, obsessionLevel, heroName, heroTitle)
}

// 诺顿一世专属墓志铭
function getNortonEpitaphs(deathType, obsessionLevel, heroName, heroTitle) {
  const epitaphs = {
    victory: {
      complete: `${heroName}驾崩了。尽管他生前被视为疯子，但他提议的跨海大桥最终落成。三万旧金山市民为他送行。他证明了，在这个疯狂的世界里，纯粹的善良与妄想亦能铸就伟大的帝国。`,
      high: `他走完了自己选择的道路。虽然没能看到所有梦想成真，但那身旧军装和三万市民的送行，已经胜过任何真实的皇冠。`,
      medium: `他的一生如同一场盛大的戏剧，有高潮也有低谷。当大幕落下时，人们讨论着他究竟是疯子还是天才——或许两者并无区别。`,
      low: `他以皇帝的身份死去，虽然并非所有人都认可这个头衔。但至少，他没有在精神病院里结束生命。`,
      none: `他来了，他又走了。旧金山街头少了一个穿着旧军装的怪人，多了一段很快就会被遗忘的奇闻。`
    },
    old_age: {
      complete: `1880年1月8日，${heroName}在蒙哥马利街倒下。三万旧金山市民参加了他的葬礼，以国葬的规格安葬了这位"美国皇帝"。他证明了，有时候疯狂比理智更能赢得人心。`,
      high: `他活到了足够的年岁，看到了自己的传奇在旧金山流传。虽然不是所有人都相信他的皇位，但所有人都记得这个善良的怪人。`,
      medium: `岁月最终战胜了这位自封的皇帝。他在一个普通的早晨悄然离世，留下了一套旧军装和无数关于"那个疯子"的故事。`,
      low: `他在孤独中老去，身边 loyal 的子民越来越少。到最后，连他自己也开始怀疑那个皇冠是否真实存在过。`,
      none: `他像无数流浪汉一样死去，无人知晓，无人哀悼。那套借来的军装被扔进了垃圾堆，仿佛一切从未发生。`
    },
    disease: {
      complete: `病魔没能摧毁他的意志。即使在病榻上，他依然坚持自己是美利坚皇帝。人们说，他死时嘴角带着微笑，仿佛看到了天堂里的臣民在向他鞠躬。`,
      high: `疾病击垮了他的身体，但没能击垮他的尊严。他在病中依然念叨着帝国的法令，直到最后一刻仍相信自己是个皇帝。`,
      medium: `长期的病痛让他无法再巡视街道。人们渐渐忘记了那个穿着军装的身影，直到某天听说"那个疯子皇帝"病死在了阁楼里。`,
      low: `疾病让他变得面目全非，连最忠诚的追随者也认不出他来。他在一家破旧的医院里孤独离世，没人相信这个枯瘦的老人曾经自封皇帝。`,
      none: `他在病痛中挣扎了许久，最终悄然离世。没有葬礼，没有哀悼，只有一张简单的死亡证明：无名氏，死因：肺病。`
    },
    assassination: {
      complete: `枪声响起，但没能摧毁他的传奇。${heroName}倒在了血泊中，但他的故事比任何真实的君主都流传得更久。今天，旧金山人依然会在蒙哥马利街讲述皇帝的故事。`,
      high: `暗杀者的子弹终结了他的生命，但没能终结他的传说。人们说，他死时依然保持着皇帝的威严，甚至让杀手都感到一丝敬畏。`,
      medium: `他死于一场突如其来的暴力，就像他生前无数次面对的那样。只是这一次，运气没有站在他这边。`,
      low: `他在一条阴暗的小巷里被刺身亡，凶手的动机至今不明。也许是为了钱，也许只是觉得这个"疯子皇帝"碍眼。`,
      none: `他死于一场街头斗殴，无人知晓，无人关心。警察报告上只写着：死者，男性，身份不明，衣着怪异。`
    },
    madness: {
      complete: `他最终被关进了精神病院，但这恰恰证明了他的伟大——一个能让全世界相信他是皇帝的人，怎么可能真的疯了？`,
      high: `在最后的日子里，他的幻想与现实完全交融。他甚至开始相信自己是上帝派来统治美国的，而医护人员只是他不听话的臣民。`,
      medium: `他的妄想症日益严重，最终被强制送入精神病院。那里没有子民，没有记者，只有白色的墙壁和同样疯狂的人。`,
      low: `疯癫最终吞噬了他。人们最后一次见到他时，他正对着空气发号施令，完全忘记了如何做一个正常人。`,
      none: `他在疯狂中度过了余生，连自己是谁都忘记了。那套旧军装被扔掉，那个自称皇帝的人成了一个没有名字的编号。`
    },
    unknown: {
      complete: `他的结局成谜。有人说他隐姓埋名去了欧洲，有人说他被秘密处死。唯一确定的是，${heroName}的名字将永远与旧金山联系在一起。`,
      high: `关于他最后的岁月，流传着各种版本的故事。或许真相已不再重要，重要的是他活过，疯狂过，被人记住过。`,
      medium: `他消失在了历史的长河中，没人确切知道他是如何结束生命的。也许这样也好——神秘本身就是传奇的一部分。`,
      low: `他就这样消失了，像从未存在过一样。只有偶尔翻出的旧报纸提醒人们，曾经有个疯子自称是美利坚皇帝。`,
      none: `没人知道他最后去了哪里，是怎么死的。也许在某个不知名的角落，一套旧军装正在慢慢腐朽。`
    }
  }

  return epitaphs[deathType]?.[obsessionLevel] || epitaphs.unknown.none
}

// 通用墓志铭（用于其他狠人）
function getGenericEpitaphs(deathType, obsessionLevel, heroName, heroTitle) {
  const epitaphs = {
    victory: {
      complete: `${heroName}走完了他的传奇之路。在${heroTitle}的名号下，他完成了不可能的任务，留下了永恒的传说。历史将记住这个名字。`,
      high: `他未能完成所有的目标，但已足够让后人传颂。${heroTitle}的故事将在酒馆里流传，激励着一代又一代的冒险者。`,
      medium: `他的一生有功有过，但谁能否认他的独特？至少，他活出了自己想要的样子——这比大多数人都强。`,
      low: `他勉强达成了目标，但代价是什么？也许连他自己都说不清。不过，能活着完成使命本身就是胜利。`,
      none: `他像一阵风一样掠过这个世界，没有留下什么痕迹。但至少，他曾以${heroTitle}的名义存在过。`
    },
    old_age: {
      complete: `他在众人的敬仰中安详离世。作为${heroTitle}，他度过了完满的一生，留下了不朽的遗产。`,
      high: `岁月最终带走了这位${heroTitle}，但带不走他的传说。他的故事将继续流传，直到时间的尽头。`,
      medium: `他活到了足够的年岁，见证了时代的变迁。虽然并非所有梦想都实现了，但谁的人生没有遗憾呢？`,
      low: `他在孤独中老去，曾经的荣光早已褪色。也许在某个月夜，他会想起年轻时的抱负，然后无声叹息。`,
      none: `他像普通人一样老去了，被遗忘在历史的角落里。那${heroTitle}的名号，终究只是一场梦。`
    },
    disease: {
      complete: `即使在病榻上，他依然保持着${heroTitle}的尊严。病痛没能摧毁他的意志，他用自己的方式走完了最后一程。`,
      high: `疾病击垮了他的身体，但没能击垮他的精神。人们说，他死时依然念叨着未完成的使命。`,
      medium: `长期的病痛让他逐渐淡出人们的视线。当${heroTitle}的死讯传来时，许多人惊讶地发现已经很久没听到他的消息了。`,
      low: `病魔最终摧毁了这位${heroTitle}，让他以最狼狈的方式离开人世。命运有时就是如此讽刺。`,
      none: `他在病痛中孤独死去，无人照料，无人哀悼。那${heroTitle}的名号，没能为他换来哪怕一个访客。`
    },
    assassination: {
      complete: `暗杀者的子弹没能抹杀他的传奇。${heroTitle}虽然倒下，但他的精神将永远激励着后人。`,
      high: `他倒在了暗杀者的刀下，但死得像个真正的${heroTitle}。人们会记住他的勇气，而不是他的结局。`,
      medium: `暴力终结了这位${heroTitle}的生命，就像终结了无数类似的人物一样。历史不会为每个人流泪。`,
      low: `他在一场卑劣的暗杀中丧生，凶手甚至不屑于隐藏动机。也许，这就是弱者的宿命。`,
      none: `他的死如同他的生一样无人问津。一个${heroTitle}，最终只是一具无人认领的尸体。`
    },
    madness: {
      complete: `疯狂是天才的代价。${heroTitle}虽然失去了理智，但他留下的遗产将永远改变这个世界。`,
      high: `他在疯狂的边缘走完了人生。也许正是那份偏执，让他成为了${heroTitle}——也让他失去了自我。`,
      medium: `精神最终背叛了这位${heroTitle}，让他在癫狂中度过了最后的岁月。可悲，但或许也是必然。`,
      low: `他被自己的执念逼疯了，最终成为了一具行尸走肉。人们摇头叹息：又一个被野心吞噬的灵魂。`,
      none: `他在疯狂中死去，连自己是谁都忘记了。${heroTitle}？那不过是他的妄想罢了。`
    },
    unknown: {
      complete: `关于${heroTitle}的结局，流传着无数传说。真相或许已不可考，但这本身就是传奇的一部分。`,
      high: `他的最后岁月笼罩在迷雾中。也许有一天，历史学家会揭开真相，但传说往往比事实更美好。`,
      medium: `没人确切知道这位${heroTitle}是如何结束生命的。也许这样也好—— mystery 是传奇最好的防腐剂。`,
      low: `他就这样消失了，没有留下任何痕迹。那${heroTitle}的名号，也随着他的离去而烟消云散。`,
      none: `他的结局成了一个谜，但没人真正关心答案。毕竟，又有谁会去追查一个无名小卒的命运呢？`
    }
  }

  return epitaphs[deathType]?.[obsessionLevel] || epitaphs.unknown.none
}

// 计算生卒年份
function getLifeYears() {
  const startYear = hero.value?.start_year || gameState.year
  const endYear = stats.value?.year || gameState.year

  // 根据剧本获取出生年（这里使用简化逻辑，实际可以从剧本数据读取）
  let birthYear = startYear - 40 // 默认假设40岁开始游戏

  // 诺顿一世特殊处理
  if (hero.value?.scenario_id?.includes('norton')) {
    birthYear = 1819
  }

  return { birth: birthYear, death: endYear, age: endYear - birthYear }
}

// 获取死亡原因描述
function getDeathDescription() {
  const deathType = getDeathType()
  const descriptions = {
    victory: '功成身退',
    old_age: '寿终正寝',
    disease: '病逝',
    assassination: '遇刺身亡',
    madness: '疯癫而终',
    unknown: '死因不明'
  }
  return descriptions[deathType] || descriptions.unknown
}

// 计算执念完成度
function getObsessionPercent() {
  return resolveObsessionPercent()
}

// 格式化日期
function getDeathDate() {
  const year = stats.value?.year || gameState.year
  const month = stats.value?.month || gameState.month
  const months = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
  return `${year}年${months[month - 1]}`
}

const epitaph = computed(() => generateEpitaph())
const lifeYears = computed(() => getLifeYears())
const deathDesc = computed(() => getDeathDescription())
const obsessionPercent = computed(() => getObsessionPercent())
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-gray-900 via-stone-900 to-gray-900 flex items-center justify-center p-4">
    <!-- 背景纹理 -->
    <div class="absolute inset-0 opacity-10 pointer-events-none"
      style="background-image: url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E');">
    </div>

    <div class="max-w-3xl w-full relative">
      <!-- 墓碑/传记容器 -->
      <div class="relative bg-gradient-to-b from-stone-800 via-stone-900 to-stone-950 rounded-t-3xl border-4 border-stone-600 shadow-2xl overflow-hidden"
        :class="{ 'border-yellow-600/50': isWin }">

        <!-- 顶部装饰 -->
        <div class="absolute top-0 left-0 right-0 h-4 bg-gradient-to-b from-stone-400/20 to-transparent"></div>

        <!-- 十字架/装饰顶部 -->
        <div class="absolute -top-8 left-1/2 transform -translate-x-1/2 text-6xl opacity-80"
          :class="isWin ? 'text-yellow-500' : 'text-stone-500'">
          {{ isWin ? '👑' : '✝️' }}
        </div>

        <!-- 头部区域 -->
        <div class="pt-12 pb-6 px-8 text-center border-b border-stone-700/50">
          <p class="text-stone-400 text-sm mb-2 tracking-widest uppercase">{{ isWin ? '传奇落幕' : 'Here Lies' }}</p>
          <h1 class="text-3xl md:text-4xl font-serif font-bold text-stone-200 mb-1">
            {{ hero?.hero_name || '无名氏' }}
          </h1>
          <p class="text-stone-400 text-lg italic">{{ hero?.hero_title || hero?.title || '' }}</p>
        </div>

        <!-- 遗照区域 -->
        <div class="p-8 flex flex-col md:flex-row gap-8 items-center">
          <!-- 黑白遗照 -->
          <div class="relative mx-auto md:mx-0">
            <div class="w-40 h-48 rounded-lg overflow-hidden border-4 border-stone-600 shadow-xl bg-stone-800">
              <AvatarImage
                :src="hero?.presidents?.[0]?.portrait || ''"
                :alt="hero?.hero_name || 'Hero'"
                container-class="w-full h-full"
                image-class="grayscale contrast-125 brightness-75"
                fallback-icon="🪦"
              />
            </div>
            <!-- 照片边框装饰 -->
            <div class="absolute -inset-2 border-2 border-stone-700/50 rounded-xl pointer-events-none"></div>
          </div>

          <!-- 生平信息 -->
          <div class="flex-1 space-y-4 text-center md:text-left">
            <!-- 生卒年份 -->
            <div class="bg-stone-900/50 rounded-lg p-4 border border-stone-700/50">
              <div class="flex items-center justify-center md:justify-start gap-4 text-stone-300">
                <span class="text-2xl font-serif">{{ lifeYears.birth }}</span>
                <span class="text-stone-500">—</span>
                <span class="text-2xl font-serif">{{ lifeYears.death }}</span>
              </div>
              <p class="text-stone-500 text-sm mt-1">
                享年 {{ lifeYears.age }} 岁 · {{ deathDesc }} · {{ getDeathDate() }}
              </p>
            </div>

            <!-- 执念完成度 -->
            <div class="bg-stone-900/50 rounded-lg p-4 border border-stone-700/50">
              <div class="flex items-center justify-between mb-2">
                <span class="text-stone-400 text-sm">宿命完成度</span>
                <span class="text-lg font-bold"
                  :class="obsessionPercent >= 100 ? 'text-yellow-400' : obsessionPercent >= 50 ? 'text-stone-300' : 'text-stone-500'">
                  {{ obsessionPercent }}%
                </span>
              </div>
              <div class="h-2 bg-stone-800 rounded-full overflow-hidden">
                <div class="h-full bg-gradient-to-r from-stone-600 to-yellow-500 transition-all duration-1000"
                  :style="{ width: obsessionPercent + '%' }"></div>
              </div>
            </div>

            <!-- 结局标签 -->
            <div class="flex items-center justify-center md:justify-start gap-2">
              <span class="px-3 py-1 rounded-full text-sm font-bold border"
                :class="isWin
                  ? 'bg-yellow-900/30 border-yellow-600/50 text-yellow-400'
                  : 'bg-stone-800 border-stone-600 text-stone-400'">
                {{ epitaph.icon }} {{ epitaph.title }}
              </span>
            </div>
          </div>
        </div>

        <!-- 墓志铭正文 -->
        <div class="px-8 pb-8">
          <div class="bg-stone-900/30 rounded-xl p-6 border-2 border-stone-700/50 relative">
            <!-- 引号装饰 -->
            <div class="absolute top-2 left-4 text-6xl text-stone-700/30 font-serif">"</div>
            <div class="absolute bottom-2 right-4 text-6xl text-stone-700/30 font-serif rotate-180">"</div>

            <p class="text-stone-300 text-lg leading-relaxed text-center relative z-10 font-serif italic">
              {{ epitaph.text }}
            </p>

            <!-- 出处 -->
            <p class="text-center text-stone-500 text-sm mt-4 relative z-10">
              —— 【结局：{{ epitaph.title }}】
            </p>
          </div>
        </div>

        <!-- 底部装饰线 -->
        <div class="px-8 pb-8">
          <div class="h-px bg-gradient-to-r from-transparent via-stone-600 to-transparent"></div>
        </div>
      </div>

      <!-- 传记底座 -->
      <div class="bg-stone-800 rounded-b-2xl p-6 border-t-4 border-stone-700 shadow-xl">
        <!-- 统计信息 -->
        <div class="grid grid-cols-3 gap-4 mb-6">
          <div class="text-center">
            <div class="text-2xl font-bold text-stone-300">{{ stats?.survivedMonths || 0 }}</div>
            <div class="text-stone-500 text-xs">存活月数</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-stone-300">{{ gameState.unlockedSkills?.length || 0 }}</div>
            <div class="text-stone-500 text-xs">觉醒技能</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-stone-300">{{ Object.keys(gameState.flags || {}).length }}</div>
            <div class="text-stone-500 text-xs">留下痕迹</div>
          </div>
        </div>

        <!-- 按钮 -->
        <div class="flex gap-4">
          <button @click="handleRestart"
            class="flex-1 py-3 bg-stone-700 hover:bg-stone-600 text-stone-200 rounded-lg font-bold transition border border-stone-600">
            🔄 再活一次
          </button>
          <button @click="handleBackHome"
            class="flex-1 py-3 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-lg font-bold transition border border-stone-700">
            🏠 返回大厅
          </button>
        </div>
      </div>

      <!-- 装饰性元素 -->
      <div class="absolute -bottom-4 left-1/2 transform -translate-x-1/2 text-stone-600 text-4xl opacity-50">
        🕯️
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 墓碑纹理效果 */
.tombstone-texture {
  background-image:
    linear-gradient(135deg, rgba(0,0,0,0.1) 0%, transparent 50%, rgba(0,0,0,0.1) 100%),
    url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' /%3E%3C/filter%3E%3Crect width='100' height='100' filter='url(%23noise)' opacity='0.08'/%3E%3C/svg%3E");
}

/* 字体优化 */
.font-serif {
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'SimSun', serif;
}
</style>
