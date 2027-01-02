<script setup lang="ts">
import type { SectionDensity } from '../core/contracts'
import SectionHelp from './SectionHelp.vue'

defineProps<{ title: string; help?: string; collapsible?: boolean; collapsed?: boolean; density?: SectionDensity; hideTitle?: boolean }>()
</script>

<template>
  <component :is="collapsible ? 'details' : 'section'" class="sheet-section"
    :class="{ 'sheet-section--untitled': hideTitle && !collapsible }"
    :aria-label="hideTitle && !collapsible ? title : undefined"
    :data-density="density ?? 'normal'" :open="(collapsible && !collapsed) || undefined">
    <summary v-if="collapsible" class="sheet-section__title">
      <h2>{{ title }}</h2>
      <SectionHelp v-if="help" :title="title" :help="help" />
    </summary>
    <template v-else-if="!hideTitle">
      <div v-if="$slots.heading || help" class="sheet-section__title">
        <slot name="heading"><h2>{{ title }}</h2></slot>
        <SectionHelp v-if="help" :title="title" :help="help" />
      </div>
      <h2 v-else class="sheet-section__title">{{ title }}</h2>
    </template>
    <div class="sheet-section__content">
      <slot />
    </div>
  </component>
</template>

<style scoped>
.sheet-section {
  min-width: 0;
  border: 1px solid var(--sheet-border, #cbd5e1);
  border-radius: 0.25rem;
  background: var(--sheet-surface, #fff);
  color: var(--sheet-foreground, #0f172a);
}

.sheet-section__title {
  margin: 0;
  border-radius: inherit;
  background: var(--sheet-heading, #f1f5f9);
  padding: var(--section-title-padding, 0.5rem 0.75rem);
  font-size: 1rem;
  font-weight: 650;
}

summary.sheet-section__title { cursor: pointer; }
.sheet-section__title h2 { display: inline; font: inherit; }
.sheet-section__title:has(.section-help) { position: relative; padding-inline-end: 2.25rem; }
summary.sheet-section__title:focus-visible {
  outline: 2px solid var(--sheet-focus, #2563eb);
  outline-offset: -2px;
}

.sheet-section__content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--section-content-spacing, 0.75rem);
  border-top: 1px solid var(--sheet-border, #cbd5e1);
  padding: var(--section-content-spacing, 0.75rem);
}

.sheet-section--untitled > .sheet-section__content { border-top: 0; }

.sheet-section[data-density="normal"] {
  --section-title-padding: initial;
  --section-content-spacing: initial;
  --sheet-parameter-padding: initial;
  --sheet-parameter-value-height: initial;
  --sheet-table-cell-padding: initial;
}

.sheet-section[data-density="compact"] {
  --section-title-padding: 0.25rem 0.5rem;
  --section-content-spacing: 0.375rem;
  --sheet-parameter-padding: 0.0625rem 0.1875rem;
  --sheet-parameter-value-height: 1.5rem;
  --sheet-table-cell-padding: 0.125rem 0.25rem;
}
</style>
