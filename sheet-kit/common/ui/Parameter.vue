<script setup lang="ts">
import { computed } from 'vue'
import SheetLabel from './SheetLabel.vue'

const props = withDefaults(defineProps<{
  title?: string
  shortLabel?: string
  tooltip?: string
  hideTitle?: boolean
  /** 12分割のグリッドで使用する幅。 */
  colSpan?: number
}>(), { colSpan: 1 })
defineSlots<{ default(): unknown }>()
const span = computed(() => Math.min(12, Math.max(1, Math.trunc(props.colSpan) || 1)))
</script>

<template>
  <div class="parameter" :style="{ '--parameter-span': span, '--parameter-narrow-span': Math.max(6, span) }">
    <dt class="parameter__title" :class="{ 'sr-only': hideTitle }">
      <SheetLabel v-if="title && (shortLabel || tooltip) && !hideTitle" :label="title" :short-label="shortLabel ?? title" :hint="tooltip" />
      <template v-else>{{ title }}</template>
    </dt>
    <dd class="parameter__value"><slot /></dd>
  </div>
</template>

<style scoped>
.parameter {
  position: relative;
  grid-column: span var(--parameter-span);
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  text-align: center;
  overflow-wrap: anywhere;
  box-shadow: 0 1px var(--sheet-divider, #ded5ce);
}

.parameter__title,
.parameter__value {
  border-inline-end: 1px solid var(--sheet-column-divider, #95857c);
}

.parameter:last-child > * {
  border-inline-end: 0;
}

.parameter__title {
  box-sizing: border-box;
  width: 100%;
  flex: 1;
  border-bottom: 1px solid var(--sheet-divider, #ded5ce);
  background: var(--sheet-label, #f6f0eb);
  padding: var(--sheet-parameter-padding, 0.125rem 0.25rem);
  font-size: 0.75rem;
  line-height: 1.25;
  color: var(--sheet-muted, #635651);
}

.parameter__title.sr-only {
  inset-block-start: 0;
  inset-inline-start: 0;
  inline-size: 1px;
  block-size: 1px;
  padding: 0;
  border: 0;
}

.parameter__value {
  box-sizing: border-box;
  width: 100%;
  margin: 0;
  min-height: var(--sheet-parameter-value-height, 1.875rem);
  display: grid;
  align-items: center;
  padding: var(--sheet-parameter-padding, 0.125rem 0.25rem);
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}
</style>
