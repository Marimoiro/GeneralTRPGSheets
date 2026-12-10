<script setup lang="ts">
import type { Cell, Input } from '../core/contracts'
const props = defineProps<{ value: Cell; kind: Input; label: string }>()
const emit = defineEmits<{ change: [value: Cell] }>()
function onInput(event: Event) {
  const element = event.target as HTMLInputElement | HTMLTextAreaElement
  const value = element.value
  emit('change', props.kind === 'number' ? (value === '' ? null : Number(value)) : value)
}
const classes = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:outline-2 focus:outline-indigo-600'
</script>

<template>
  <textarea v-if="kind === 'textarea'" :aria-label="label" :class="classes" rows="3" :value="value ?? ''" @input="onInput" />
  <input v-else :aria-label="label" :class="classes" :type="kind" :value="value ?? ''" @input="onInput" />
</template>
