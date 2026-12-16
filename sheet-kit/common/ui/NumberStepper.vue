<script setup lang="ts">
const props = withDefaults(defineProps<{
  label: string
  min?: number
  max?: number
  step?: number
}>(), { min: 0, step: 1 })
const value = defineModel<number>({ required: true })

function bound(next: number) {
  return Math.max(props.min, Math.min(props.max ?? Infinity, next))
}

function commit(event: Event) {
  const input = event.target as HTMLInputElement
  if (Number.isFinite(input.valueAsNumber)) value.value = bound(input.valueAsNumber)
  input.value = String(value.value)
}
</script>

<template>
  <div class="number-stepper">
    <button type="button" :aria-label="`${label}を減らす`" :disabled="value <= min"
      @click="value = bound(value - step)">−</button>
    <input type="number" :aria-label="label" :value="value" :min="min" :max="max" :step="step"
      @blur="commit" @keydown.enter="commit">
    <button type="button" :aria-label="`${label}を増やす`" :disabled="max !== undefined && value >= max"
      @click="value = bound(value + step)">+</button>
  </div>
</template>

<style scoped>
.number-stepper { display: grid; grid-template-columns: auto minmax(2.5rem, 1fr) auto; }
.number-stepper button, .number-stepper input {
  border: 1px solid var(--sheet-column-divider, #95857c);
  color: var(--sheet-foreground, #342d2b);
  background: var(--sheet-surface, #fffdf9);
  padding: 0.25rem;
  text-align: center;
  font: inherit;
  font-variant-numeric: tabular-nums;
}
.number-stepper button { min-width: 2rem; background: var(--sheet-label, #f6f0eb); cursor: pointer; }
.number-stepper button:disabled { opacity: .5; cursor: default; }
.number-stepper button:first-child { border-radius: 0.25rem 0 0 0.25rem; }
.number-stepper button:last-child { border-radius: 0 0.25rem 0.25rem 0; }
.number-stepper input { appearance: textfield; min-width: 0; border-inline: 0; }
.number-stepper input::-webkit-inner-spin-button { appearance: none; }
.number-stepper :focus-visible { outline: 2px solid var(--sheet-focus, #86566a); z-index: 1; }
</style>
