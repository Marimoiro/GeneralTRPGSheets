<script setup lang="ts">
defineProps<{ title?: string }>()
defineSlots<{ default(): unknown }>()
</script>

<template>
  <section class="parameter-box" :aria-label="title">
    <h3 v-if="title" class="parameter-box__title">{{ title }}</h3>
    <dl class="parameter-box__grid">
      <slot />
    </dl>
  </section>
</template>

<style scoped>
.parameter-box {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--sheet-border, #c8beb5);
  border-radius: 0.125rem 0.25rem 0.25rem 0.25rem;
  background: var(--sheet-surface, #fffdf9);
  color: var(--sheet-foreground, #342d2b);
}

.parameter-box__title {
  margin: 0;
  border-bottom: 1px solid var(--sheet-border, #c8beb5);
  background: var(--sheet-heading, #eee6e3);
  padding: 0.1875rem 0.5rem;
  font-size: 0.875rem;
  line-height: 1.25;
  font-weight: 650;
}

.parameter-box__grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  margin: 0;
}
</style>
