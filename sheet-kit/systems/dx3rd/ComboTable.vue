<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import type { Cell, SheetData, TableRow } from '../../common/core/contracts'
import ViewTable from '../../common/renderer/ViewTable.vue'
import SheetButton from '../../common/ui/SheetButton.vue'
import type { ComboTableView } from './table-renderer'
import ComboEffectPicker from './ComboEffectPicker.vue'
import { automaticComboValues, combinationEffects, formatCombination } from './effect-formula'
import ComboConditionRows from './ComboConditionRows.vue'
import { comboConditionBase, comboLevelAdjustment, defaultComboConditions, groupComboConditions, maximumComboConditions } from './combo-conditions'

const props = defineProps<{ node: ComboTableView; data: SheetData; rows: readonly TableRow[]; readonly: boolean }>()
const emit = defineEmits<{ change: [rows: TableRow[]] }>()

const table = computed(() => ({ ...props.node, rowActionMenu: true }))
const groupedRows = computed(() => groupComboConditions(props.rows))
const detailTracks = 'repeat(auto-fit, minmax(max(6rem, calc((100% - 1.25rem) / 6)), 1fr))'

const effects = computed(() => {
  const source = props.data[props.node.effectSourceKey]
  return Array.isArray(source) ? source : []
})

const effectPicker = useTemplateRef<InstanceType<typeof ComboEffectPicker>>('effectPicker')
const comboChoices = computed(() => effects.value.filter(effect =>
  !effect.fixedEffect && typeof effect.effectId === 'string' && formatCombination([effect]),
))

function combinationText(row: TableRow) {
  if (typeof row.combination === 'string') return row.combination
  const ids = new Set(typeof row.effectIds === 'string' ? row.effectIds.split(' ') : [])
  return formatCombination(effects.value.filter(effect =>
    typeof effect.effectId === 'string' && ids.has(effect.effectId),
  ))
}

const combinations = computed(() => new Map(
  props.rows.map(row => [row, combinationEffects(combinationText(row), effects.value)]),
))
const automaticValues = computed(() => new Map(
  [...combinations.value].map(([row, matched]) => [row, automaticComboValues(matched)]),
))

function cellValue(row: TableRow, key: string): Cell {
  if (key === 'combination') return combinationText(row)
  const saved = row[key]
  return saved == null || saved === '' ? automaticValues.value.get(row)?.[key] ?? saved ?? null : saved
}

function placeholder(row: TableRow, key: string, detail: boolean) {
  if (detail) return String(automaticValues.value.get(row)?.[key] ?? '') || undefined
  if (key === 'combination') return '《エフェクト名》 + 《エフェクト名》'
}

function hasExtraDetails(row: TableRow) {
  return Boolean(props.node.conditionColumns.length || combinations.value.get(row)?.length)
}

function conditionCells(condition = ''): TableRow {
  return {
    ...Object.fromEntries(props.node.conditionColumns.map(column =>
      [column.key, column.key === 'condition' ? condition : ''],
    )),
    dice: '',
    modifier: '',
    levelAdjustment: comboLevelAdjustment({ condition }),
  }
}

function createRows(defaults: TableRow): TableRow[] {
  const comboId = crypto.randomUUID()
  return defaultComboConditions.map(condition => ({
    ...defaults, combination: defaults.combination ?? '', ...conditionCells(condition), comboId, baseModifiers: 1,
  }))
}

function prepareGroup(head: TableRow, members: TableRow[]) {
  const comboId = head.comboId || crypto.randomUUID()
  return members.map(cells => ({ ...cells, comboId }))
}

function addCondition(members: readonly TableRow[], head: TableRow, levelAdjustment = 0) {
  return [...members, {
    ...head, ...conditionCells(), levelAdjustment, checkBonus: '', abilityOverride: null, skillLevelOverride: null,
  }]
}

function changeCondition(members: readonly TableRow[], index: number, key: string, value: Cell) {
  return members.map((cells, i) => i === index ? { ...cells, [key]: value } : cells)
}

function conditionBase(cells: TableRow) {
  const linked = combinations.value.get(cells)?.length
  return cells.baseModifiers === 1 || (cells.baseModifiers == null && linked)
    ? comboConditionBase(props.data, cellValue(cells, 'skill'))
    : {}
}
</script>

<template>
  <ViewTable :node="table" :rows="rows" :readonly="readonly"
    :grouped-rows="groupedRows" :create-rows="createRows" :prepare-group="prepareGroup"
    :resolve-value="cellValue" :placeholder="placeholder" :has-extra-details="hasExtraDetails"
    :detail-tracks="detailTracks" :collapsible-details="false"
    @change="emit('change', $event)">
    <template v-if="!readonly" #add-actions="{ addRow }">
      <SheetButton label="コンボを作成（自動）" :disable="!comboChoices.length" @click="effectPicker?.open()" />
      <ComboEffectPicker ref="effectPicker" :effects="comboChoices" @create="addRow({ combination: $event })" />
    </template>
    <template #extra-details="{ cells, members, rowNumber, replaceRows }">
      <ComboConditionRows :columns="node.conditionColumns" :rows="members"
        :effects="combinations.get(cells) ?? []" :base="conditionBase(cells)"
        :combo-number="rowNumber" :readonly="readonly"
        @add="level => members.length < maximumComboConditions && replaceRows(addCondition(members, cells, level))"
        @change="(index, key, value) => replaceRows(changeCondition(members, index, key, value))"
        @remove="index => members.length > 1 && replaceRows(members.filter((_, i) => i !== index))" />
    </template>
  </ViewTable>
</template>
