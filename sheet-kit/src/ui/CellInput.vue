<script setup lang="ts">
import { useId } from 'vue'
import type { Cell, Input } from '../core/contracts'
const props = defineProps<{
  value: Cell
  kind: Input
  label: string
  placeholder?: string
  suggestions?: readonly string[]
  options?: readonly string[]
  selectOptions?: readonly string[]
  compact?: boolean
}>()
const emit = defineEmits<{ change: [value: Cell] }>()
const optionGroup = useId()
function onInput(event: Event) {
  const element = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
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
  <select v-if="kind === 'text' && selectOptions?.length" :aria-label="label"
    :class="compact ? 'compact-input compact-select' : classes" :value="value ?? ''" @change="onInput">
    <option value="">—</option>
    <option v-if="typeof value === 'string' && value && !selectOptions.includes(value)" disabled :value="value">{{ value }}</option>
    <option v-for="option in selectOptions" :key="option" :value="option">{{ option }}</option>
  </select>
  <fieldset v-else-if="kind === 'text' && options?.length" class="radio-options">
    <legend class="sr-only">{{ label }}</legend>
    <label v-for="option in options" :key="option">
      <input type="radio" :name="optionGroup" :value="option" :checked="value === option"
        @change="emit('change', option)" />
      <span>{{ option }}</span>
    </label>
  </fieldset>
  <textarea v-else-if="kind === 'textarea'" :aria-label="label" class="text-area" rows="3" :value="value ?? ''" @input="onInput" />
  <div v-else-if="kind === 'text' && suggestions?.length" class="suggested-input">
    <input :aria-label="label" :class="compact ? 'compact-input' : classes" type="text"
      :value="value ?? ''" @input="onInput" />
    <select class="suggestion-picker" :aria-label="`${label}の候補`" :value="''" @change="onSelect">
      <option disabled value="">▾</option>
      <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion">{{ suggestion }}</option>
    </select>
  </div>
  <input v-else :aria-label="label" :class="compact ? 'compact-input' : classes" :type="kind"
    :value="value ?? ''" :placeholder="placeholder" @input="onInput" />
</template>

<style scoped>
.radio-options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.25rem 0.75rem;
  min-width: 0;
  margin: 0;
  border: 0;
  padding: 0.125rem 0.25rem;
  font-size: 0.875rem;
  font-weight: 400;
}

.radio-options label {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  cursor: pointer;
}

.radio-options input { accent-color: var(--sheet-focus, #4338ca); }
.radio-options input:focus-visible { outline: 2px solid var(--sheet-focus, #4338ca); outline-offset: 2px; }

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
  border: 1px solid var(--sheet-border, #c8beb5);
  border-radius: 0.25rem;
  background: var(--sheet-surface, white);
  padding: 0.125rem 0.25rem;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  text-align: center;
}

.compact-select { max-width: var(--compact-select-width, 5rem); }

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

.text-area:focus-visible,
.compact-input:focus-visible,
.suggestion-picker:focus-visible {
  outline: 2px solid var(--sheet-focus, #86566a);
  outline-offset: 1px;
}
</style>
