<script setup lang="ts">
import { computed, toRaw } from 'vue'
import type { Cell, SheetTableRow, TableRow, TableView } from '../core/contracts'
import CellInput from '../ui/CellInput.vue'
import SheetTable from '../ui/SheetTable.vue'
import StatusLabel from '../ui/StatusLabel.vue'

const props = defineProps<{ node: TableView; rows: readonly TableRow[]; readonly: boolean }>()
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

const columns = computed(() => props.node.columns.filter(column =>
  column.key !== props.node.detailKey && (!props.readonly || column.key !== props.node.groupKey),
))
const columnsByKey = computed(() => new Map(columns.value.map(column => [column.key, column])))
const groups = computed(() => {
  const groupKey = props.readonly ? props.node.groupKey : undefined
  const detailKey = props.node.detailKey
  const byLabel = new Map<string, SheetTableRow[]>()
  if (!groupKey) byLabel.set('', [])
  for (const cells of props.rows) {
    const label = groupKey ? String(cells[groupKey] || '名称未入力') : ''
    const detail = detailKey ? cells[detailKey] : null
    const row = {
      id: identify(cells),
      cells,
      detail: typeof detail === 'string' ? detail : undefined,
      hasDetail: Boolean(detailKey && !props.readonly),
    }
    const group = byLabel.get(label)
    if (group) group.push(row)
    else byLabel.set(label, [row])
  }
  return [...byLabel].map(([label, rows]) => ({ id: label, label: label || undefined, rows }))
})

function changeCell(row: SheetTableRow, key: string, value: Cell) {
  const updated = { ...row.cells, [key]: value }
  rowIds.set(updated, row.id)
  emit('change', props.rows.map(cells => identify(cells) === row.id ? updated : cells))
}

function addRow() {
  const cells: TableRow = Object.fromEntries(props.node.columns.map(column => [
    column.key, column.input === 'number' ? 0 : '',
  ]))
  if (props.node.detailKey) cells[props.node.detailKey] = ''
  emit('change', [...props.rows, cells])
}

function removeRow(_groupId: string, rowId: string) {
  emit('change', props.rows.filter(row => identify(row) !== rowId))
}

function moveRow(_groupId: string, rowId: string, targetId: string, position: 'before' | 'after') {
  const next = [...props.rows]
  const source = next.findIndex(row => identify(row) === rowId)
  if (source < 0 || rowId === targetId) return
  const [row] = next.splice(source, 1)
  const target = next.findIndex(cells => identify(cells) === targetId)
  if (target < 0) return
  next.splice(target + Number(position === 'after'), 0, row)
  emit('change', next)
}

function rowNumber(row: SheetTableRow) {
  return props.rows.findIndex(cells => identify(cells) === row.id) + 1
}
function changeDetail(row: SheetTableRow, value: Cell) {
  if (props.node.detailKey) changeCell(row, props.node.detailKey, value)
}
</script>

<template>
  <SheetTable :title="node.label" :columns="columns" :groups="groups" :row-actions="!readonly"
    :collapsible-details="readonly" @add-row="addRow" @remove-row="removeRow" @move-row="moveRow">
    <template #cell="{ row, column, value }">
      <CellInput v-if="!readonly" compact :kind="columnsByKey.get(column.key)?.input ?? 'text'"
        :suggestions="columnsByKey.get(column.key)?.suggestions"
        :label="`${column.label} ${rowNumber(row)}行目`" :value="value" @change="changeCell(row, column.key, $event)" />
      <StatusLabel v-else-if="typeof value === 'string' && value && columnsByKey.get(column.key)?.statusAccentValues"
        :accent="columnsByKey.get(column.key)?.statusAccentValues?.includes(value)">{{ value }}</StatusLabel>
      <template v-else>{{ value ?? '—' }}</template>
    </template>
    <template #detail="{ row }">
      <label v-if="!readonly && node.detailKey" class="grid gap-1">
        効果・補足
        <CellInput kind="textarea" :label="`効果・補足 ${rowNumber(row)}行目`" :value="row.detail ?? ''"
          @change="changeDetail(row, $event)" />
      </label>
      <template v-else>{{ row.detail }}</template>
    </template>
  </SheetTable>
</template>
