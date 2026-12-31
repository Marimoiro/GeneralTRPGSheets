<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { Cell, Column, TableRow } from '../../common/core/contracts'
import CellInput from '../../common/ui/CellInput.vue'
import SheetLabel from '../../common/ui/SheetLabel.vue'
import ConfirmDialog from '../../common/ui/ConfirmDialog.vue'
import { comboCheckParts, comboLevelAdjustment, maximumComboConditions } from './combo-conditions'
import { automaticComboValues } from './effect-formula'

const props = defineProps<{
  columns: readonly Column[]
  rows: readonly TableRow[]
  effects: readonly TableRow[]
  base: Readonly<Record<string, number | undefined>>
  comboNumber: number
  readonly: boolean
}>()
const emit = defineEmits<{ add: [levelAdjustment?: number]; change: [index: number, key: string, value: Cell]; remove: [index: number] }>()

const autoDialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('autoDialog')
const adjustment = ref<number | null>(0)
const canAdd = computed(() => props.rows.length < maximumComboConditions)
const validAdjustment = computed(() => adjustment.value !== null && Number.isSafeInteger(adjustment.value))

function openAutoDialog() {
  adjustment.value = 0
  autoDialog.value?.open()
}

function addAutomatically() {
  if (validAdjustment.value && adjustment.value !== null) emit('add', adjustment.value)
}

const visibleRows = computed(() => props.readonly
  ? props.rows.filter(row => props.columns.some(column => row[column.key] != null && row[column.key] !== '') || Boolean(props.effects.length) || Boolean(row.checkBonus) || row.dice != null && row.dice !== '' || row.modifier != null && row.modifier !== '' || typeof row.abilityOverride === 'number' || typeof row.skillLevelOverride === 'number')
  : props.rows,
)

const calculatedRows = computed(() => new Map(props.rows.map(row =>
  [row, automaticComboValues(props.effects, comboLevelAdjustment(row))],
)))

function checkParts(row: TableRow) {
  return comboCheckParts(row, props.base, calculatedRows.value.get(row) ?? {})
}

function inputValue(row: TableRow, key: string) {
  const saved = row[key]
  return saved == null || saved === '' ? calculatedRows.value.get(row)?.[key] ?? null : saved
}
</script>

<template>
  <div class="combo-conditions">
    <table :aria-label="`コンボ ${comboNumber}の条件別データ`">
      <thead>
        <tr>
          <template v-for="column in columns" :key="column.key">
            <th scope="col">
              <SheetLabel v-if="column.shortLabel" :label="column.label" :short-label="column.shortLabel" />
              <template v-else>{{ column.label }}</template>
            </th>
            <th v-if="column.key === 'condition'" class="combo-lv-adjustment" scope="col">Lv修正</th>
          </template>
          <th v-if="!readonly" scope="col"><span class="sr-only">操作</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in visibleRows" :key="index">
          <template v-for="column in columns" :key="column.key">
          <td v-if="column.key === 'check'">
            <div v-if="!readonly" class="combo-check-input">
              <CellInput compact kind="number" class="combo-check-ability"
                :label="`コンボ ${comboNumber} 条件 ${index + 1}の能力値`"
                :value="checkParts(row).ability ?? null"
                @change="emit('change', index, 'abilityOverride', $event)" />
              <span aria-hidden="true">dx +</span>
              <CellInput compact kind="text"
                :label="`コンボ ${comboNumber} 条件 ${index + 1}の判定 その他`"
                :value="checkParts(row).bonus"
                @change="emit('change', index, 'checkBonus', $event)" />
            </div>
            <span v-else-if="checkParts(row).ability !== undefined">
              {{ checkParts(row).ability }}dx<template v-if="checkParts(row).bonus"> + {{ checkParts(row).bonus }}</template>
            </span>
            <span v-else>{{ checkParts(row).bonus || '―' }}</span>
          </td>
          <td v-else>
            <CellInput v-if="!readonly" compact :kind="column.input"
              :label="`コンボ ${comboNumber} 条件 ${index + 1}の${column.label}`"
              :value="inputValue(row, column.key)"
                @change="emit('change', index, column.key, $event)" />
            <span v-else>{{ inputValue(row, column.key) ?? '―' }}</span>
          </td>
          <td v-if="column.key === 'condition'">
            <CellInput v-if="!readonly" compact kind="number"
              :label="`コンボ ${comboNumber} 条件 ${index + 1}のLv修正`"
              :value="comboLevelAdjustment(row)"
              @change="emit('change', index, 'levelAdjustment', $event)" />
            <span v-else>{{ comboLevelAdjustment(row) }}</span>
          </td>
          </template>
          <td v-if="!readonly" class="combo-condition-action">
            <button type="button" :aria-label="`コンボ ${comboNumber} 条件 ${index + 1}を削除`"
              :disabled="rows.length < 2" @click="emit('remove', index)">×</button>
          </td>
        </tr>
      </tbody>
    </table>
    <div v-if="!readonly" class="combo-condition-controls">
      <button type="button" :disabled="!canAdd" @click="emit('add')">＋ 条件を追加</button>
      <button type="button" :disabled="!canAdd || !effects.length" @click="openAutoDialog">＋ 条件を追加（自動）</button>
      <ConfirmDialog ref="autoDialog" title="条件を追加（自動）" confirm-label="追加" neutral
        :confirm-disabled="!validAdjustment || !canAdd" @confirm="addAutomatically">
        <CellInput class="combo-auto-level" compact floating-label kind="number" label="Lv修正"
          :value="adjustment" @change="adjustment = typeof $event === 'number' ? $event : null" />
      </ConfirmDialog>
    </div>
  </div>
</template>

<style scoped>
.combo-conditions { margin-block: 0.25rem; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th, td { padding: 0.125rem 0.25rem; border: 1px solid var(--sheet-divider, #cbd5e1); }
th { background: var(--sheet-label, #f6f0eb); text-align: start; }
th:first-child { width: 19%; }
.combo-conditions th:nth-child(3) { width: 36%; }
.combo-lv-adjustment { width: 4.5rem; }
th:has(.sr-only), .combo-condition-action { width: 1.75rem; }
.combo-condition-action { text-align: center; }
button { border: 1px solid var(--sheet-border, #cbd5e1); border-radius: 0.25rem; padding-inline: 0.25rem; }
button:disabled { opacity: 0.5; }
.combo-check-input { display: flex; align-items: center; gap: 0.25rem; white-space: nowrap; }
.combo-check-ability { flex: 0 1 3rem; min-width: 0; }
.combo-condition-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-block-start: 0.25rem; }
.combo-condition-controls > button {
  display: inline-flex;
  align-items: center;
  block-size: 1.5rem;
  padding-inline: 0.375rem;
  line-height: 1;
  white-space: nowrap;
}
.combo-auto-level { margin-block-start: 0.5rem; }
</style>
