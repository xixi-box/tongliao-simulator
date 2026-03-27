<script setup>
import { floatingTexts } from '../composables/useFloatingText.js'
</script>

<template>
  <Teleport to="body">
    <div class="floating-text-container pointer-events-none fixed inset-0 z-[100]">
      <TransitionGroup name="float">
        <div
          v-for="text in floatingTexts"
          :key="text.id"
          class="floating-text absolute font-bold text-lg drop-shadow-lg"
          :class="text.color"
          :style="{
            left: text.x + 'px',
            top: text.y + 'px',
            transform: 'translate(-50%, -100%)'
          }"
        >
          {{ text.text }}
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.float-enter-active,
.float-leave-active {
  transition: all 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.float-enter-from {
  opacity: 0;
  transform: translate(-50%, -100%) translateY(20px) scale(0.8);
}

.float-enter-to {
  opacity: 1;
  transform: translate(-50%, -100%) translateY(0) scale(1);
}

.float-leave-from {
  opacity: 1;
  transform: translate(-50%, -100%) translateY(0);
}

.float-leave-to {
  opacity: 0;
  transform: translate(-50%, -100%) translateY(-40px);
}

.floating-text {
  animation: floatUp 1.5s ease-out forwards;
}

@keyframes floatUp {
  0% {
    opacity: 0;
    transform: translate(-50%, -100%) translateY(10px) scale(0.5);
  }
  20% {
    opacity: 1;
    transform: translate(-50%, -100%) translateY(0) scale(1.2);
  }
  40% {
    transform: translate(-50%, -100%) translateY(-10px) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -100%) translateY(-50px);
  }
}
</style>
