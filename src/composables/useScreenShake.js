import { ref } from 'vue'

export const isShaking = ref(false)

export function triggerScreenShake(duration = 500) {
  isShaking.value = true
  setTimeout(() => {
    isShaking.value = false
  }, duration)
}

export function useScreenShake() {
  return {
    isShaking,
    triggerScreenShake
  }
}
