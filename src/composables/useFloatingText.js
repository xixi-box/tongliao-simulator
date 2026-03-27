import { reactive } from 'vue'

// 浮动提示状态
export const floatingTexts = reactive([])

// 添加浮动提示
export function showFloatingText(element, value, type = 'neutral') {
  const id = Date.now() + Math.random()

  // 获取元素位置
  const rect = element.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top

  // 确定颜色和符号
  let color = 'text-gray-400'
  let prefix = ''

  switch (type) {
    case 'treasury':
      color = value >= 0 ? 'text-green-400' : 'text-red-400'
      prefix = value >= 0 ? '+' : ''
      break
    case 'anger':
      color = 'text-red-500'
      prefix = value > 0 ? '+' : ''
      break
    case 'loyalty':
      color = value >= 0 ? 'text-green-400' : 'text-red-400'
      prefix = value >= 0 ? '+' : ''
      break
    case 'support':
      color = value >= 0 ? 'text-purple-400' : 'text-red-400'
      prefix = value >= 0 ? '+' : ''
      break
    case 'relation':
      color = value >= 0 ? 'text-blue-400' : 'text-red-400'
      prefix = value >= 0 ? '+' : ''
      break
    case 'abstract':
      color = 'text-pink-400'
      prefix = value > 0 ? '+' : ''
      break
  }

  floatingTexts.push({
    id,
    x,
    y,
    text: `${prefix}${value}`,
    color,
    type
  })

  // 自动移除
  setTimeout(() => {
    const index = floatingTexts.findIndex(t => t.id === id)
    if (index > -1) {
      floatingTexts.splice(index, 1)
    }
  }, 1500)
}

// 清除所有提示
export function clearFloatingTexts() {
  floatingTexts.length = 0
}
