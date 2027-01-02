<script setup lang="ts">
defineProps<{ title?: string; presentation?: 'form' }>()
defineSlots<{ default(): unknown }>()
</script>

<template>
  <section class="parameter-box" :class="{ 'parameter-box--form': presentation === 'form' }" :aria-label="title">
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

.parameter-box--form {
  container: parameter-form / inline-size;
  border: 0;
  border-radius: 0;
  overflow: visible;
  background: transparent;
  padding: 0.5rem 0.75rem;
}

.parameter-box--form + .parameter-box--form {
  border-top: 1px solid var(--sheet-divider, #ded5ce);
}

.parameter-box--form .parameter-box__title {
  border: 0;
  background: transparent;
  padding: 0;
  margin-bottom: 0.5rem;
}

.parameter-box--form .parameter-box__grid { gap: 0.625rem 0.75rem; }
.parameter-box--form :deep(.parameter) { text-align: start; box-shadow: none; }
.parameter-box--form :deep(.parameter__title),
.parameter-box--form :deep(.parameter__value) { border: 0; background: transparent; padding: 0; }
.parameter-box--form :deep(.parameter__title) { flex: initial; margin-bottom: 0.25rem; }
.parameter-box--form :deep(.parameter__value) { font-size: 0.875rem; font-weight: 500; }
.parameter-box--form :deep(.compact-input) { min-height: 2rem; padding-inline: 0.5rem; text-align: start; }
.parameter-box--form :deep(.radio-options) { justify-content: flex-start; padding-inline: 0; }

@media (max-width: 420px) {
  .parameter-box--form :deep(.parameter) { grid-column: span var(--parameter-narrow-span); }
}
@container parameter-form (max-width: 23rem) {
  .parameter-box__grid:has(.radio-chips) :deep(.parameter) { grid-column: 1 / -1; }
}
</style>
