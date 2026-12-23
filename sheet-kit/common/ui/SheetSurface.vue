<script setup lang="ts">
defineProps<{ width?: 'standard' | 'wide' }>()
</script>

<template>
  <article class="sheet-surface" :class="{ 'sheet-surface--wide': width === 'wide' }">
    <header v-if="$slots.heading" class="sheet-surface__heading"><slot name="heading" /></header>
    <slot />
  </article>
</template>

<style scoped>
.sheet-surface {
  --fold: 0.625rem;
  position: relative;
  display: grid;
  gap: 1.25rem;
  min-width: 0;
  max-width: 56rem;
  margin-inline: auto;
  padding: clamp(1rem, 3vw, 1.75rem);
  background: var(--paper, var(--sheet-surface, #fffdf9));
  color: var(--sheet-foreground, #0f172a);
  clip-path: polygon(0 0, calc(100% - var(--fold)) 0, 100% var(--fold), 100% 100%, 0 100%);
}
.sheet-surface--wide { max-width: 80rem; }
.sheet-surface::before {
  content: '';
  position: absolute;
  inset: 0 0 auto auto;
  width: var(--fold);
  height: var(--fold);
  clip-path: polygon(0 0, 100% 100%, 0 100%);
  background: color-mix(in srgb, var(--sheet-focus, #51439e) 24%, var(--paper, #fffdf9));
  pointer-events: none;
}
.sheet-surface__heading { padding-block-end: 0.75rem; border-bottom: 1px solid var(--sheet-border, #cbd5e1); }
</style>
