<script setup lang="ts">
import { computed, useId } from 'vue'
import { QChip, QInput } from 'quasar'
import SuggestionPicker from './SuggestionPicker.vue'
import SheetLabel from './SheetLabel.vue'
import type { Cell, Input } from '../core/contracts'
const props = defineProps<{
  value: Cell
  kind: Input
  min?: number
  max?: number
  label: string
  placeholder?: string
  suggestions?: readonly string[]
  options?: readonly string[]
  optionColors?: readonly ('green' | 'red')[]
  selectOptions?: readonly string[]
  required?: boolean
  valueLabels?: Readonly<Record<string, string>>
  compact?: boolean
  floatingLabel?: boolean
  caption?: string
  shortLabel?: string
}>()
const emit = defineEmits<{ change: [value: Cell] }>()
const optionGroup = useId()
const compactValue = computed(() => typeof props.value === 'string' ? displayValue(props.value) : props.value)

function displayValue(value: string) {
  const labels = props.valueLabels
  return labels && Object.hasOwn(labels, value) ? labels[value] : value
}

function storedValue(value: string | number | null) {
  if (typeof value !== 'string' || !props.valueLabels) return value
  return Object.keys(props.valueLabels).find(key => props.valueLabels?.[key] === value) ?? value
}

function onInput(event: Event) {
  const element = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  if (element instanceof HTMLInputElement && props.kind === 'number' && element.value !== '') {
    if (props.max != null && element.valueAsNumber > props.max) element.value = String(props.max)
    if (props.min != null && element.valueAsNumber < props.min) element.value = String(props.min)
  }
  const value = element.value
  updateInput(value)
}
function updateInput(value: string | number | null) {
  emit('change', props.kind === 'number' ? (value === '' || value === null ? null : Number(value)) : storedValue(value))
}

const classes = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:outline-2 focus:outline-indigo-600'
</script>

<template>
  <QInput v-if="floatingLabel && !selectOptions?.length" class="sheet-q-field" :class="{ 'sheet-q-field--suggested': kind === 'text' && suggestions?.length }" dense outlined
    :type="kind" :rows="kind === 'textarea' ? 3 : undefined" :label="caption ?? label" :placeholder="placeholder" :stack-label="Boolean(placeholder)"
    :label-slot="Boolean(shortLabel)" :aria-label="label" :model-value="compactValue == null ? '' : String(compactValue)" @update:model-value="updateInput">
    <template v-if="shortLabel" #label>
      <SheetLabel :label="caption ?? label" :short-label="shortLabel" in-field />
    </template>
    <template v-if="kind === 'text' && suggestions?.length" #append>
      <SuggestionPicker :label="label" :suggestions="suggestions" :value-labels="valueLabels" in-field @change="updateInput" />
    </template>
  </QInput>
  <label v-else-if="floatingLabel" class="floating-input"
    :class="{ 'floating-input--filled': value != null && value !== '' }">
    <select v-if="selectOptions?.length" :value="value ?? ''" :aria-label="label" @change="onInput">
      <option v-if="!required || value == null || value === ''" :disabled="required" value="" aria-label="未選択"></option>
      <option v-if="typeof value === 'string' && value && !selectOptions.includes(value)" disabled :value="value">{{ displayValue(value) }}</option>
      <option v-for="option in selectOptions" :key="option" :value="option">{{ displayValue(option) }}</option>
    </select>
    <span aria-hidden="true">{{ caption ?? label }}</span>
  </label>
  <select v-else-if="kind === 'text' && selectOptions?.length" :aria-label="label"
    :class="compact ? 'compact-input compact-select' : classes" :value="value ?? ''" @change="onInput">
    <option v-if="!required || value == null || value === ''" :disabled="required" value="">—</option>
    <option v-if="typeof value === 'string' && value && !selectOptions.includes(value)" disabled :value="value">{{ displayValue(value) }}</option>
    <option v-for="option in selectOptions" :key="option" :value="option">{{ displayValue(option) }}</option>
  </select>
  <fieldset v-else-if="kind === 'text' && options?.length && optionColors?.length" class="radio-options radio-chips">
    <legend class="sr-only">{{ label }}</legend>
    <div v-for="(option, index) in options" :key="option" class="radio-chip">
      <input type="radio" :name="optionGroup" :value="option" :checked="value === option" :aria-label="option"
        @change="emit('change', option)" />
      <QChip dense :outline="value !== option" :data-tone="optionColors[index]" aria-hidden="true">
        <span class="radio-chip-mark">{{ value === option ? '✓' : '' }}</span>{{ option }}
      </QChip>
    </div>
  </fieldset>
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
      :value="compactValue ?? ''" @input="onInput" />
    <SuggestionPicker :label="label" :suggestions="suggestions" :value-labels="valueLabels" @change="updateInput" />
  </div>
  <input v-else :aria-label="label" :class="compact ? 'compact-input' : classes" :type="kind" :min="min" :max="max"
    :value="compactValue ?? ''" :placeholder="placeholder" @input="onInput" />
</template>

<style scoped>
.floating-input {
  position: relative;
  display: block;
  min-width: 0;
  text-align: start;
}

.floating-input select {
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: var(--sheet-floating-field-height, 2.0625rem);
  border: 1px solid var(--sheet-border, #c8beb5);
  border-radius: 0.25rem;
  background: var(--sheet-surface, white);
  padding: 0.8125rem 1.25rem 0 0.5rem;
  color: inherit;
  font: inherit;
}

.floating-input span {
  position: absolute;
  inset-inline: 0.5rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--sheet-muted, #475569);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8125rem;
  line-height: 1.2;
  pointer-events: none;
  transition: top 120ms ease, transform 120ms ease, font-size 120ms ease;
}


.floating-input:focus-within span,
.floating-input--filled span {
  top: 0.125rem;
  transform: none;
  font-size: 0.6875rem;
}

.floating-input select:focus-visible {
  outline: 2px solid var(--sheet-focus, #4338ca);
  outline-offset: -2px;
}

@media (prefers-reduced-motion: reduce) {
  .floating-input span { transition: none; }
}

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

.radio-chips { justify-content: flex-start; gap: 0.25rem 0.375rem; }
.radio-chip { position: relative; }
.radio-chip input { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
.radio-chip :deep(.q-chip) {
  height: 1.5rem;
  margin: 0;
  font-size: 0.8125rem;
  color: var(--chip-tone, var(--sheet-foreground)) !important;
  background: color-mix(in srgb, currentColor 13%, var(--sheet-surface, white));
}
.radio-chip :deep([data-tone='green']) { --chip-tone: light-dark(#166534, #86efac); }
.radio-chip :deep([data-tone='red']) { --chip-tone: light-dark(#991b1b, #fca5a5); }
.radio-chip input:hover + :deep(.q-chip) { background: color-mix(in srgb, currentColor 20%, var(--sheet-surface, white)); }
.radio-chip input:focus-visible + :deep(.q-chip) { outline: 2px solid var(--sheet-focus, #4338ca); outline-offset: 2px; }
.radio-chip-mark { width: 0.75em; margin-inline-end: 0.25em; text-align: center; }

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

.sheet-q-field--suggested :deep(.q-field__control) { padding-inline-end: 0; }
.sheet-q-field--suggested :deep(.q-field__append) { height: var(--sheet-q-field-height); padding-inline-start: 0; }

.text-area:focus-visible,
.compact-input:focus-visible {
  outline: 2px solid var(--sheet-focus, #86566a);
  outline-offset: 1px;
}
</style>
