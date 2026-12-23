<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { SheetImage } from '../core/contracts'

const props = defineProps<{ images: readonly SheetImage[] }>()
const index = ref(0)
const direction = ref<'next' | 'previous'>('next')
const image = computed(() => props.images[index.value])
watch(() => props.images[0], () => { index.value = 0 })
watch(() => props.images.length, length => {
  if (index.value >= length) index.value = 0
})

function move(step: -1 | 1) {
  if (props.images.length < 2) return
  direction.value = step === 1 ? 'next' : 'previous'
  index.value = (index.value + step + props.images.length) % props.images.length
}
</script>

<template>
  <div v-if="image" class="image-carousel">
    <div class="image-carousel__frame">
      <Transition :name="`slide-${direction}`">
        <img :key="index" :src="image.src" :alt="image.name" decoding="async" />
      </Transition>
      <div v-if="images.length > 1" class="image-carousel__controls">
        <button type="button" aria-label="前の画像" @click="move(-1)">‹</button>
        <button type="button" aria-label="次の画像" @click="move(1)">›</button>
      </div>
    </div>
    <span v-if="images.length > 1" class="sr-only" role="status">{{ image.name }}</span>
  </div>
</template>

<style scoped>
.image-carousel { position: relative; min-width: 0; }
.image-carousel__frame {
  position: relative;
  display: grid;
  overflow: hidden;
  width: 100%;
  aspect-ratio: 4 / 5;
  max-height: 18rem;
  background: var(--sheet-label, #f6f0eb);
  border: 1px solid var(--sheet-border, #c8beb5);
  border-radius: 0.25rem;
}
.image-carousel__frame img { grid-area: 1 / 1; width: 100%; height: 100%; min-height: 0; object-fit: contain; }
.image-carousel__controls {
  position: absolute;
  inset: 0 0.75rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
}
.image-carousel__controls button {
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid var(--sheet-border, #c8beb5);
  border-radius: 50%;
  background: var(--sheet-surface, #f6f0eb);
  color: var(--sheet-foreground, #0f172a);
  font-size: 1.5rem;
  line-height: 1;
  pointer-events: auto;
}
.image-carousel__controls button:hover { background: var(--sheet-heading, #e2e8f0); }
.image-carousel__controls button:focus-visible { outline: 2px solid var(--sheet-focus, #2563eb); outline-offset: -4px; }
@media (hover: hover) and (pointer: fine) {
  .image-carousel__frame:not(:hover):not(:focus-within) .image-carousel__controls {
    opacity: 0;
  }
  .image-carousel__frame:not(:hover):not(:focus-within) .image-carousel__controls button {
    pointer-events: none;
  }
}
.slide-next-enter-active, .slide-next-leave-active, .slide-previous-enter-active, .slide-previous-leave-active {
  transition: transform 200ms cubic-bezier(0.2, 0.7, 0.3, 1);
}
.slide-next-enter-from, .slide-previous-leave-to { transform: translateX(100%); }
.slide-next-leave-to, .slide-previous-enter-from { transform: translateX(-100%); }
@media (prefers-reduced-motion: reduce) {
  .slide-next-enter-active, .slide-next-leave-active, .slide-previous-enter-active, .slide-previous-leave-active { transition: none; }
}
</style>
