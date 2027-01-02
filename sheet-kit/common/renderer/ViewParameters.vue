<script setup lang="ts">
import type { Cell, ParameterField, SheetData, ViewNode } from '../core/contracts'
import CellInput from '../ui/CellInput.vue'
import CheckField from '../ui/CheckField.vue'
import Parameter from '../ui/Parameter.vue'
import ParameterBox from '../ui/ParameterBox.vue'
import { readCell, parameterText } from './parameter-value'

const props = defineProps<{ node: Extract<ViewNode, { type: 'parameters' }>; data: SheetData; readonly: boolean }>()
const emit = defineEmits<{ change: [key: string, value: Cell] }>()

function parameterValue(key: string) {
  return readCell(props.data, key)
}

function displayParameter(item: ParameterField) {
  return parameterText(props.data, item)
}

function usesFloatingLabel(item: ParameterField) {
  return !props.readonly && props.node.presentation === 'form'
    && !item.readonly && !item.adjustmentKey && !item.toggle
    && !item.options?.length && !item.selectOptions?.length
}
</script>

<template>
  <ParameterBox v-if="!node.visibleWhen || parameterValue(node.visibleWhen.key) === node.visibleWhen.value"
    :title="node.title" :presentation="node.presentation">
    <Parameter v-for="item in node.fields" :key="item.key" :title="item.caption ?? item.label" :col-span="item.colSpan"
      :short-label="item.shortLabel" :tooltip="item.tooltip" :hide-title="usesFloatingLabel(item)">
      <CheckField v-if="!readonly && item.toggle" :label="item.label" :show-label="false"
        :model-value="parameterValue(item.key) === 1" @update:model-value="emit('change', item.key, Number($event))" />
      <span v-else-if="item.toggle">{{ parameterValue(item.key) === 1 ? 'あり' : 'なし' }}</span>
      <div v-else-if="!readonly && item.adjustmentKey" class="parameter-calculation">
        <span v-if="item.baseKey" class="calculation-base" :class="{ 'calculation-unavailable': parameterValue(item.baseKey) === null }"
          :aria-label="parameterValue(item.baseKey) === null ? '自動計算できません' : undefined">
          {{ parameterValue(item.baseKey) ?? '×' }}
        </span>
        <span aria-hidden="true">+</span>
        <CellInput compact kind="number" :label="`${item.label}の修正`"
          :value="parameterValue(item.adjustmentKey) ?? 0"
          @change="emit('change', item.adjustmentKey, $event ?? 0)" />
        <span aria-hidden="true">=</span>
        <output :aria-label="item.label" class="tabular-nums"
          :class="{ 'calculation-unavailable': item.baseKey && parameterValue(item.key) === null }">
          {{ item.baseKey && parameterValue(item.key) === null ? '×' : displayParameter(item) }}
        </output>
      </div>
      <CellInput v-else-if="!readonly && !item.readonly" compact :kind="item.input" :label="item.label"
        style="--compact-select-width: none"
        :value="parameterValue(item.key) ?? item.defaultValue ?? null" :options="item.options" :option-colors="item.optionColors" :placeholder="item.placeholder"
        :select-options="item.selectOptions" :floating-label="usesFloatingLabel(item)" :caption="item.caption" :short-label="item.shortLabel"
        @change="emit('change', item.key, $event ?? item.defaultValue ?? null)" />
      <span v-else-if="item.baseKey && parameterValue(item.key) === null" class="calculation-unavailable"
        role="img" aria-label="計算できません">×</span>
      <span v-else :class="{ 'whitespace-pre-wrap': item.input === 'textarea' }">{{ displayParameter(item) }}</span>
    </Parameter>
  </ParameterBox>
</template>

<style scoped>
.parameter-calculation {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 0.125rem;
  font-size: 0.875rem;
}

.parameter-calculation :deep(input) { width: 2.75rem; padding-inline: 0.125rem; text-align: center; }
.parameter-calculation output, .calculation-base { white-space: nowrap; font-variant-numeric: tabular-nums; }
.calculation-unavailable { color: light-dark(#b91c1c, #fca5a5); font-weight: 700; }
</style>
