<script setup lang="ts">
defineProps<{ label: string; suggestions: readonly string[]; inField?: boolean; valueLabels?: Readonly<Record<string, string>> }>()
const emit = defineEmits<{ change: [value: string] }>()

function pick(event: Event) {
  const select = event.target as HTMLSelectElement
  emit('change', select.value)
  select.selectedIndex = 0
}
</script>

<template>
  <select class="suggestion-picker" :class="{ 'suggestion-picker--in-field': inField }"
    :aria-label="`${label}の候補`" value="" @change="pick">
    <option disabled value="">▾</option>
    <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion">{{ valueLabels && Object.hasOwn(valueLabels, suggestion) ? valueLabels[suggestion] : suggestion }}</option>
  </select>
</template>

<style scoped>
.suggestion-picker {
  appearance: none;
  width: 1.5rem;
  flex: none;
  padding: 0;
  border: 1px solid var(--sheet-border, #c8beb5);
  border-inline-start: 0;
  border-radius: 0 0.25rem 0.25rem 0;
  background: var(--sheet-heading, #eee6e3);
  color: var(--sheet-foreground, #342d2b);
  font: inherit;
  font-size: 0.875rem;
  text-align: center;
  cursor: pointer;
}
.suggestion-picker--in-field { height: calc(100% - 2px); border-block: 0; border-inline: 1px solid var(--sheet-border, #c8beb5); }
.suggestion-picker:focus-visible { outline: 2px solid var(--sheet-focus, #86566a); outline-offset: -2px; }
</style>