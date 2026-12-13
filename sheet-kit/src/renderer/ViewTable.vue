<script setup lang="ts">
import { computed, toRaw, useTemplateRef } from 'vue'
import type { Cell, SheetData, SheetTableRow, TableRow, TableView } from '../core/contracts'
import CellInput from '../ui/CellInput.vue'
import AutoGrowInput from '../ui/AutoGrowInput.vue'
import SheetTable from '../ui/SheetTable.vue'
import StatusLabel from '../ui/StatusLabel.vue'
import ComboEffectPicker from '../../systems/dx3rd/ComboEffectPicker.vue'
import { automaticComboValues, combinationEffects, formatCombination } from '../../systems/dx3rd/effect-formula'
import { QBtn } from 'quasar'
import ComboConditionRows from '../../systems/dx3rd/ComboConditionRows.vue'
import { comboConditionBase, comboLevelAdjustment, defaultComboConditions, groupComboConditions, maximumComboConditions } from '../../systems/dx3rd/combo-conditions'

const props = defineProps<{ node: TableView; data: SheetData; rows: readonly TableRow[]; readonly: boolean }>()
const emit = defineEmits<{ change: [rows: TableRow[]] }>()
const rowIds = new WeakMap<TableRow, string>()
let nextId = 0

function identify(row: TableRow) {
  const raw = toRaw(row)
  const existing = rowIds.get(raw)
  if (existing) return existing
  const id = String(++nextId)
  rowIds.set(raw, id)
  return id
}

const effects = computed(() => {
  const source = props.node.effectSourceKey ? props.data[props.node.effectSourceKey] : null
  return Array.isArray(source) ? source : []
})

const columns = computed(() => props.node.columns.filter(column =>
  column.key !== props.node.detailKey && (!props.readonly || column.key !== props.node.groupKey),
))
const detailTracks = computed(() => {
  const columns = props.node.detailColumns
  if (!columns?.some(column => column.width)) return undefined
  return columns.map(column => column.width ?? 'minmax(0, 1fr)').join(' ')
})
const columnsByKey = computed(() => new Map(columns.value.map(column => [column.key, column])))
const effectPicker = useTemplateRef<InstanceType<typeof ComboEffectPicker>>('effectPicker')
const canAutoCreate = computed(() => effects.value.some(effect => formatCombination([effect])))

function combinationText(row: TableRow) {
  if (typeof row.combination === 'string') return row.combination
  const ids = new Set(typeof row.effectIds === 'string' ? row.effectIds.split(' ') : [])
  return formatCombination(effects.value.filter(effect =>
    typeof effect.effectId === 'string' && ids.has(effect.effectId),
  ))
}

const combinations = computed(() => new Map(props.node.effectSourceKey
  ? props.rows.map(row => [row, combinationEffects(combinationText(row), effects.value)])
  : []))
const automaticValues = computed(() => new Map(
  [...combinations.value].map(([row, matched]) => [row, automaticComboValues(matched)]),
))

function cellValue(row: SheetTableRow, key: string) {
  if (key === 'combination' && props.node.effectSourceKey) return combinationText(row.cells)
  const saved = row.cells[key]
  return saved == null || saved === '' ? automaticValues.value.get(row.cells)?.[key] ?? saved ?? null : saved
}

const entries = computed(() => props.node.conditionColumns
  ? groupComboConditions(props.rows)
  : props.rows.map(row => [row]),
)
const membersByHead = computed(() => new Map(entries.value.map(members => [members[0], members])))

const groups = computed(() => {
  const groupKey = props.readonly ? props.node.groupKey : undefined
  const detailKey = props.node.detailKey
  const byLabel = new Map<string, SheetTableRow[]>()
  if (!groupKey) byLabel.set('', [])
  for (const [cells] of entries.value) {
    const label = groupKey ? String(cells[groupKey] || '名称未入力') : ''
    const detail = detailKey ? cells[detailKey] : null
    const row = {
      id: identify(cells),
      cells,
      detail: typeof detail === 'string' ? detail : undefined,
      hasDetail: Boolean(props.node.conditionColumns?.length)
        || Boolean(!props.readonly && props.node.detailColumns?.length)
        || Boolean(detailKey && !props.readonly)
        || Boolean(combinations.value.get(cells)?.length)
        || Boolean(props.node.detailColumns?.some(column => cells[column.key] != null && cells[column.key] !== '')),
    }
    const group = byLabel.get(label)
    if (group) group.push(row)
    else byLabel.set(label, [row])
  }
  return [...byLabel].map(([label, rows]) => ({ id: label, label: label || undefined, rows }))
})

function setMembers(row: SheetTableRow, next: TableRow[]) {
  const members = membersByHead.value.get(row.cells)
  if (!members) return
  const originals = new Set(members)
  const comboId = props.node.conditionColumns ? row.cells.comboId || crypto.randomUUID() : undefined
  const updated = next.map(cells => comboId === undefined ? cells : { ...cells, comboId })
  if (updated.length) rowIds.set(updated[0], row.id)
  emit('change', props.rows.flatMap(cells => cells === row.cells ? updated : originals.has(cells) ? [] : [cells]))
}

function changeCell(row: SheetTableRow, key: string, value: Cell) {
  const members = membersByHead.value.get(row.cells) ?? []
  setMembers(row, members.map(cells => ({ ...cells, [key]: value })))
}

function conditionCells(condition = ''): TableRow {
  return {
    ...Object.fromEntries((props.node.conditionColumns ?? []).map(column =>
      [column.key, column.key === 'condition' ? condition : ''],
    )),
    dice: '',
    modifier: '',
    levelAdjustment: comboLevelAdjustment({ condition }),
  }
}

function addRow(combination = '') {
  const cells: TableRow = Object.fromEntries([...props.node.columns, ...(props.node.detailColumns ?? [])].map(column => [
    column.key, column.input === 'number' ? 0 : '',
  ]))
  if (props.node.detailKey) cells[props.node.detailKey] = ''
  if (props.node.effectSourceKey) cells.combination = combination
  const comboId = props.node.conditionColumns ? crypto.randomUUID() : null
  const created = comboId ? defaultComboConditions.map(condition => ({
    ...cells, ...conditionCells(condition), comboId, baseModifiers: 1,
  })) : [cells]
  emit('change', [...props.rows, ...created])
}

function addCondition(row: SheetTableRow, levelAdjustment = 0) {
  const current = membersByHead.value.get(row.cells) ?? []
  if (current.length >= maximumComboConditions) return
  setMembers(row, [...current, { ...row.cells, ...conditionCells(), levelAdjustment, checkBonus: '', abilityOverride: null, skillLevelOverride: null }])
}

function changeCondition(row: SheetTableRow, index: number, key: string, value: Cell) {
  const current = membersByHead.value.get(row.cells) ?? []
  setMembers(row, current.map((cells, i) => i === index ? { ...cells, [key]: value } : cells))
}

function removeCondition(row: SheetTableRow, index: number) {
  const current = membersByHead.value.get(row.cells) ?? []
  if (current.length > 1) setMembers(row, current.filter((_, i) => i !== index))
}

function removeRow(_groupId: string, rowId: string) {
  emit('change', entries.value.filter(([row]) => identify(row) !== rowId).flat())
}

function moveRow(_groupId: string, rowId: string, targetId: string, position: 'before' | 'after') {
  const next = [...entries.value]
  const source = next.findIndex(([row]) => identify(row) === rowId)
  if (source < 0 || rowId === targetId) return
  const [row] = next.splice(source, 1)
  const target = next.findIndex(([cells]) => identify(cells) === targetId)
  if (target < 0) return
  next.splice(target + Number(position === 'after'), 0, row)
  emit('change', next.flat())
}

function rowNumber(row: SheetTableRow) {
  return entries.value.findIndex(([cells]) => identify(cells) === row.id) + 1
}
function changeDetail(row: SheetTableRow, value: Cell) {
  if (props.node.detailKey) changeCell(row, props.node.detailKey, value)
}
</script>

<template>
  <SheetTable :title="node.label" :embedded="node.embedded" :columns="columns" :groups="groups" :row-actions="!readonly" :row-action-menu="node.rowActionMenu || Boolean(node.effectSourceKey)"
    :add-label="node.addLabel" :collapsible-details="readonly && !node.conditionColumns" @add-row="addRow()" @remove-row="removeRow" @move-row="moveRow">
    <template v-if="!readonly && node.effectSourceKey" #add-actions>
      <QBtn class="combo-auto-add" dense outline no-caps label="コンボを作成（自動）" :disable="!canAutoCreate"
        @click="effectPicker?.open()" />
      <ComboEffectPicker ref="effectPicker" :effects="effects" @create="addRow" />
    </template>
    <template #cell="{ row, column, value }">
      <CellInput v-if="!readonly" compact :kind="columnsByKey.get(column.key)?.input ?? 'text'"
        :suggestions="columnsByKey.get(column.key)?.suggestions" :style="{ inlineSize: columnsByKey.get(column.key)?.width }"
        :label="`${column.label} ${rowNumber(row)}行目`" :value="cellValue(row, column.key)"
        :placeholder="column.key === 'combination' ? '《エフェクト名》 + 《エフェクト名》' : undefined" @change="changeCell(row, column.key, $event)" />
      <StatusLabel v-else-if="typeof value === 'string' && value && columnsByKey.get(column.key)?.statusAccentValues"
        :accent="columnsByKey.get(column.key)?.statusAccentValues?.includes(value)">{{ value }}</StatusLabel>
      <template v-else>{{ cellValue(row, column.key) ?? '—' }}</template>
    </template>
    <template #detail="{ row }">
      <div v-if="node.detailColumns?.length" class="table-detail-fields" :class="{ 'combo-detail-fields': node.effectSourceKey }" :style="{ gridTemplateColumns: detailTracks }">
        <template v-for="column in node.detailColumns" :key="column.key">
          <CellInput v-if="!readonly" floating-label :kind="column.input" :caption="column.label"
            :label="`${column.label} ${rowNumber(row)}行目`" :value="row.cells[column.key] ?? null" :suggestions="column.suggestions"
            :placeholder="String(automaticValues.get(row.cells)?.[column.key] ?? '') || undefined"
            @change="changeCell(row, column.key, $event)" />
          <div v-else-if="cellValue(row, column.key) != null && cellValue(row, column.key) !== ''">
            <span class="detail-field-label">{{ column.label }}</span> {{ cellValue(row, column.key) }}
          </div>
        </template>
      </div>
      <ComboConditionRows v-if="node.conditionColumns" :columns="node.conditionColumns"
        :rows="membersByHead.get(row.cells) ?? []" :effects="combinations.get(row.cells) ?? []"
        :base="(row.cells.baseModifiers === 1 || (row.cells.baseModifiers == null && combinations.get(row.cells)?.length)) ? comboConditionBase(data, cellValue(row, 'skill')) : {}"
        :combo-number="rowNumber(row)" :readonly="readonly"
        @add="addCondition(row, $event)" @change="(index, key, value) => changeCondition(row, index, key, value)"
        @remove="removeCondition(row, $event)" />
      <AutoGrowInput v-if="!readonly && node.detailKey && node.detailInput === 'autogrow'" :caption="node.detailLabel ?? '効果・補足'"
        :label="`${node.detailLabel ?? '効果・補足'} ${rowNumber(row)}行目`" :value="row.detail ?? ''" @change="changeDetail(row, $event)" />
      <CellInput v-else-if="!readonly && node.detailKey" floating-label kind="textarea" :caption="node.detailLabel ?? '効果・補足'"
        :label="`${node.detailLabel ?? '効果・補足'} ${rowNumber(row)}行目`" :value="row.detail ?? ''"
        @change="changeDetail(row, $event)" />
      <div v-else-if="row.detail">
        <span v-if="node.detailLabel" class="detail-field-label">{{ node.detailLabel }} </span>{{ row.detail }}
      </div>
    </template>
  </SheetTable>
</template>

<style scoped>
.table-detail-fields {
  display: grid;
  grid-template-columns: minmax(6.5rem, 0.65fr) minmax(0, 1fr) minmax(0, 1fr);
  gap: 0.25rem;
}
.table-detail-fields:has(> *) { margin-block-end: 0.25rem; }
.combo-detail-fields { grid-template-columns: repeat(auto-fit, minmax(max(6rem, calc((100% - 1.25rem) / 6)), 1fr)); }
.combo-auto-add { margin-inline-start: 0.375rem; padding-inline: 0.375rem; font-size: inherit; }
.detail-field-label { font-weight: 650; }
</style>