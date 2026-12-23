<script setup lang="ts">
import type { Cell, Input } from '../core/contracts'
import CellInput from './CellInput.vue'

defineProps<{ label: string; kind: Input; value: Cell; readonly?: boolean }>()
const emit = defineEmits<{ change: [value: Cell] }>()
</script>

<template>
  <label v-if="!readonly" class="sheet-field">
    {{ label }}
    <CellInput :kind="kind" :label="label" :value="value" @change="emit('change', $event)" />
  </label>
  <dl v-else class="sheet-field">
    <dt>{{ label }}</dt>
    <dd>{{ value === '' || value === null ? '未入力' : value }}</dd>
  </dl>
</template>

<style scoped>
.sheet-field { display: grid; gap: 0.25rem; min-width: 0; font-size: 0.875rem; }
label.sheet-field, .sheet-field dd { font-weight: 500; }
.sheet-field dt { color: var(--sheet-muted, #475569); }
.sheet-field dd { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
