<script setup lang="ts">
import type { Cell, Input } from '../core/contracts'
const props = defineProps<{
  value: Cell
  kind: Input
  label: string
  suggestions?: readonly string[]
  compact?: boolean
}>()
const emit = defineEmits<{ change: [value: Cell] }>()
function onInput(event: Event) {
  const element = event.target as HTMLInputElement | HTMLTextAreaElement
  const value = element.value
  emit('change', props.kind === 'number' ? (value === '' ? null : Number(value)) : value)
}
function onSelect(event: Event) {
  const select = event.target as HTMLSelectElement
  emit('change', select.value)
  select.selectedIndex = 0
}
const classes = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:outline-2 focus:outline-indigo-600'
</script>

<template>
  <textarea v-if="kind === 'textarea'" :aria-label="label" class="text-area" rows="3" :value="value ?? ''" @input="onInput" />
  <div v-else-if="kind === 'text' && suggestions?.length" class="suggested-input">
    <input :aria-label="label" :class="compact ? 'compact-input' : classes" type="text"
      :value="value ?? ''" @input="onInput" />
    <select class="suggestion-picker" :aria-label="`${label}の候補`" :value="''" @change="onSelect">
      <option disabled value="">▾</option>
      <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion">{{ suggestion }}</option>
    </select>
  </div>
  <input v-else :aria-label="label" :class="compact ? 'compact-input' : classes" :type="kind"
    :value="value ?? ''" @input="onInput" />
</template>

<style scoped>
.text-area {
  box-sizing: border-box;
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 4rem;
  overflow-y: auto;
  resize: vertical;
  border: 1px solid var(--sheet-column-divider, #95857c);
  border-radius: 0.25rem;
  background: var(--sheet-surface, white);
  color: var(--sheet-foreground, #342d2b);
  padding: 0.375rem 0.5rem;
  font: inherit;
  line-height: 1.5;
}

.compact-input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  border: 1px solid #c8beb5;
  border-radius: 0.25rem;
  background: white;
  padding: 0.125rem 0.25rem;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  text-align: center;
}

.suggested-input {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
}

.suggested-input > input {
  border-start-end-radius: 0;
  border-end-end-radius: 0;
}

.suggestion-picker {
  appearance: none;
  width: 1.5rem;
  border: 1px solid #c8beb5;
  border-inline-start: 0;
  border-radius: 0 0.25rem 0.25rem 0;
  background: #eee6e3;
  color: #342d2b;
  font: inherit;
  font-size: 0.875rem;
  text-align: center;
  cursor: pointer;
}

.text-area:focus-visible,
.compact-input:focus-visible,
.suggestion-picker:focus-visible {
  outline: 2px solid var(--sheet-focus, #86566a);
  outline-offset: 1px;
}
</style>
