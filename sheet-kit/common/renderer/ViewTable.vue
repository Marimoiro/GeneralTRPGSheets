<script setup lang="ts">
import { computed, toRaw } from 'vue'
import type { Cell, SheetData, SheetTableRow, TableRow, TableView } from '../core/contracts'
import CellInput from '../ui/CellInput.vue'
import CheckField from '../ui/CheckField.vue'
import AutoGrowInput from '../ui/AutoGrowInput.vue'
import SheetTable from '../ui/SheetTable.vue'
import SheetLabel from '../ui/SheetLabel.vue'
import StatusLabel from '../ui/StatusLabel.vue'

const props = defineProps<{
  node: TableView
  data?: SheetData
  rows: readonly TableRow[]
  readonly: boolean
  totalsOnly?: boolean
  groupedRows?: readonly (readonly TableRow[])[]
  prepareGroup?: (head: TableRow, members: TableRow[]) => TableRow[]
  createRows?: (defaults: TableRow) => TableRow[]
  resolveValue?: (cells: TableRow, key: string) => Cell
  hasExtraDetails?: (cells: TableRow) => boolean
  detailTracks?: string
  collapsibleDetails?: boolean
  placeholder?: (cells: TableRow, key: string, detail: boolean) => string | undefined
}>()
defineSlots<{
  'add-actions'?: (scope: { addRow: (overrides?: TableRow) => void }) => unknown
  'extra-details'?: (scope: {
    cells: TableRow
    members: readonly TableRow[]
    rowNumber: number
    replaceRows: (rows: TableRow[]) => void
  }) => unknown
}>()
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

const columns = computed(() => {
  const bonuses = new Set(props.node.columns.map(column => column.bonusKey))
  return props.node.columns.filter(column => column.key !== props.node.detailKey &&
    (!props.readonly || (column.key !== props.node.groupKey && !bonuses.has(column.key))))
    .map(column => column.fillOnEdit && !props.readonly ? { ...column, fill: true } : column)
})
const detailTracks = computed(() => {
  const columns = props.node.detailColumns
  if (props.readonly) return undefined
  if (!columns?.some(column => column.width)) return props.detailTracks
  return columns.map(column => column.width ?? 'minmax(0, 1fr)').join(' ')
})
const columnsByKey = computed(() => new Map(columns.value.map(column => [column.key, column])))
const emphasisColumns = computed(() => columns.value.filter(column => column.emphasizeWhen))
function cellEnabled(cells: TableRow, key: string) {
  const condition = columnsByKey.value.get(key)?.enabledWhen
  return !condition || condition.values.includes(cells[condition.key])
}

function displayValue(value: Cell, labels?: Readonly<Record<string, string>>) {
  return typeof value === 'string' && labels && Object.hasOwn(labels, value) ? labels[value] : value
}

function cellSuggestions(row: SheetTableRow, key: string) {
  const column = columnsByKey.value.get(key)
  const config = column?.suggestionsByCell
  const value = config && row.cells[config.key]
  if (config && typeof value === 'string' && Object.hasOwn(config.values, value)) return config.values[value]
  return column?.suggestions
}

function cellValue(row: SheetTableRow, key: string) {
  if (!cellEnabled(row.cells, key)) return null
  const column = columnsByKey.value.get(key)
  if (props.readonly && column?.bonusKey) {
    const base = row.cells[key] ?? column.defaultValue
    const bonus = row.cells[column.bonusKey]
    if (typeof base === 'number' && typeof bonus === 'number' && bonus !== 0) {
      return `${base + bonus}(${base}${bonus > 0 ? '+' : ''}${bonus})`
    }
    return base ?? null
  }
  return props.resolveValue ? props.resolveValue(row.cells, key) : row.cells[key] ?? null
}

const subtotals = computed(() => {
  const config = props.node.subtotals
  if (!config) return []
  const { activeKey, includeInactive, keys } = config
  const other = config.includeTable && props.data?.[config.includeTable]
  const all = Array.isArray(other) ? [...props.rows, ...other] : props.rows
  const active = activeKey ? all.filter(row => row[activeKey] !== 0) : all
  const fields = [...props.node.columns, ...(props.node.detailColumns ?? [])]
  return keys.map(key => ({
    key, label: fields.find(field => field.key === key)?.label ?? key,
    value: (includeInactive?.includes(key) ? all : active).reduce((sum, row) => sum + Number(row[key] ?? 0), 0),
  }))
})
const entries = computed(() => props.groupedRows ?? props.rows.map(row => [row]))
const membersByHead = computed(() => new Map(entries.value.map(members => [members[0], members])))

function rowSurface(cells: TableRow) {
  const config = props.node.rowSurface
  const value = config ? cells[config.key] : null
  return config && typeof value === 'string' && Object.hasOwn(config.values, value) ? config.values[value] : undefined
}

function isPinned(cells: TableRow) {
  return Boolean(props.node.pinnedRowKey && cells[props.node.pinnedRowKey])
}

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
      surface: rowSurface(cells),
      pinned: isPinned(cells),
      emphasizedCells: emphasisColumns.value
        .filter(({ emphasizeWhen }) => emphasizeWhen && cells[emphasizeWhen.key] === emphasizeWhen.value
          && cellEnabled(cells, emphasizeWhen.key))
        .map(column => column.key),
      detail: typeof detail === 'string' ? detail : undefined,
      hasDetail: Boolean(props.hasExtraDetails?.(cells))
        || Boolean(!props.readonly && props.node.detailColumns?.length)
        || Boolean(detailKey && !props.readonly)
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
  const updated = props.prepareGroup?.(row.cells, next) ?? next
  if (updated.length) rowIds.set(updated[0], row.id)
  emit('change', props.rows.flatMap(cells => cells === row.cells ? updated : originals.has(cells) ? [] : [cells]))
}

function changeCell(row: SheetTableRow, key: string, value: Cell) {
  if (!cellEnabled(row.cells, key)) return
  const members = membersByHead.value.get(row.cells) ?? []
  setMembers(row, members.map(cells => ({ ...cells, [key]: value })))
}

const canAdd = computed(() => props.node.maxRows === undefined || props.rows.length < props.node.maxRows)

function addRow(overrides: TableRow = {}) {
  if (!canAdd.value) return
  const cells: TableRow = Object.fromEntries([...props.node.columns, ...(props.node.detailColumns ?? [])].map(column => [
    column.key, column.defaultValue ?? (column.input === 'number' ? 0 : ''),
  ]))
  if (props.node.detailKey) cells[props.node.detailKey] = ''
  Object.assign(cells, overrides)
  const created = props.createRows?.(cells) ?? [cells]
  emit('change', [...props.rows, ...created])
}

function removeRow(_groupId: string, rowId: string) {
  const index = entries.value.findIndex(([row]) => identify(row) === rowId)
  if (index < 0 || isPinned(entries.value[index][0])) return
  emit('change', entries.value.filter((_, i) => i !== index).flat())
}

function moveRow(_groupId: string, rowId: string, targetId: string, position: 'before' | 'after') {
  const next = [...entries.value]
  const source = next.findIndex(([row]) => identify(row) === rowId)
  if (source < 0 || rowId === targetId || isPinned(next[source][0])) return
  const [row] = next.splice(source, 1)
  const target = next.findIndex(([cells]) => identify(cells) === targetId)
  if (target < 0 || isPinned(next[target][0])) return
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
  <SheetTable :title="node.label" :class="{ 'table-reading': readonly, 'table-compact': node.compact, 'dense-columns': node.denseColumns }" :embedded="node.embedded" :striped="node.striped" :columns="columns" :groups="groups" :row-actions="!readonly" :row-action-menu="node.rowActionMenu"
    :footer-only="totalsOnly" :can-add="canAdd" :add-label="node.addLabel" :row-label-key="node.rowLabelKey" :collapsible-details="readonly && (collapsibleDetails ?? true)" @add-row="addRow()" @remove-row="removeRow" @move-row="moveRow">
    <template v-if="subtotals.length" #footer>
      <div class="table-subtotals" :class="{ 'table-subtotals--prominent': node.subtotals?.prominent }">
        <strong>{{ node.subtotals?.label ?? '小計' }}</strong>
        <span v-for="item in subtotals" :key="item.key">{{ item.label }} <b>{{ item.value }}</b></span>
      </div>
    </template>
    <template v-if="$slots['add-actions']" #add-actions>
      <slot name="add-actions" :add-row="addRow" />
    </template>
    <template #cell="{ row, column, value }">
      <template v-if="columnsByKey.get(column.key)?.toggle">
        <span v-if="readonly">{{ (value ?? columnsByKey.get(column.key)?.defaultValue) === 1 ? '✓' : '—' }}</span>
        <CheckField v-else :label="`${column.label} ${rowNumber(row)}行目`" :show-label="false"
          :model-value="(value ?? columnsByKey.get(column.key)?.defaultValue) === 1"
          @update:model-value="changeCell(row, column.key, Number($event))" />
      </template>
      <AutoGrowInput v-else-if="!readonly && columnsByKey.get(column.key)?.input === 'textarea'" class="table-note-input"
        caption="" :label="`${column.label} ${rowNumber(row)}行目`" :value="String(value ?? '')"
        @change="changeCell(row, column.key, $event)" />
      <CellInput v-else-if="!readonly" compact :kind="columnsByKey.get(column.key)?.input ?? 'text'"
        :class="{ 'table-status-input': node.rowSurface?.key === column.key, 'align-start': column.align === 'start' }"
        :suggestions="cellSuggestions(row, column.key)" :value-labels="columnsByKey.get(column.key)?.valueLabels"
        :style="column.fill ? { minInlineSize: columnsByKey.get(column.key)?.width } : { inlineSize: columnsByKey.get(column.key)?.width }"
        :select-options="columnsByKey.get(column.key)?.selectOptions" :disabled="cellEnabled(row.cells, column.key) ? undefined : true"
        :readonly="row.pinned && column.key === (node.rowLabelKey ?? columns[0]?.key) ? true : undefined"
        :label="`${column.label} ${rowNumber(row)}行目`" :value="cellValue(row, column.key)"
        :placeholder="placeholder?.(row.cells, column.key, false)" @change="changeCell(row, column.key, $event)" />
      <StatusLabel v-else-if="typeof value === 'string' && value && (node.rowSurface?.key === column.key || columnsByKey.get(column.key)?.statusAccentValues)"
        :accent="columnsByKey.get(column.key)?.statusAccentValues?.includes(value)">{{ value }}</StatusLabel>
      <span v-else-if="columnsByKey.get(column.key)?.input === 'textarea'" class="table-note-text">{{ value }}</span>
      <template v-else>{{ displayValue(cellValue(row, column.key), columnsByKey.get(column.key)?.valueLabels) ?? '—' }}</template>
    </template>
    <template #detail="{ row }">
      <div v-if="node.detailColumns?.length" class="table-detail-fields"
        :class="{ 'table-detail-with-note': node.detailColumns.some(column => column.input === 'textarea') }"
        :style="{ gridTemplateColumns: detailTracks }">
        <template v-for="column in node.detailColumns" :key="column.key">
          <AutoGrowInput v-if="!readonly && column.input === 'textarea'" :caption="column.label"
            :label="`${column.label} ${rowNumber(row)}行目`" :value="String(row.cells[column.key] ?? '')"
            @change="changeCell(row, column.key, $event)" />
          <CellInput v-else-if="!readonly" :floating-label="!column.plain" :compact="column.plain"
            :class="{ 'table-plain-input': column.plain }" :kind="column.input" :caption="column.caption ?? column.label" :short-label="column.shortLabel"
            :label="`${column.label} ${rowNumber(row)}行目`" :value="row.cells[column.key] ?? null" :suggestions="column.suggestions" :select-options="column.selectOptions" :value-labels="column.valueLabels" :required="column.plain"
            :placeholder="placeholder?.(row.cells, column.key, true)"
            @change="changeCell(row, column.key, $event)" />
          <div v-else-if="cellValue(row, column.key) != null && cellValue(row, column.key) !== ''"
            :class="{ 'table-note-text': column.input === 'textarea' }">
            <span v-if="node.compact && !column.plain" class="detail-field-label"
              :title="column.shortLabel ? column.label : undefined">{{ column.shortLabel ?? column.label }}</span>
            <SheetLabel v-else-if="!column.plain && column.shortLabel" class="detail-field-label"
              :label="column.label" :short-label="column.shortLabel" />
            <span v-else-if="!column.plain" class="detail-field-label">{{ column.label }} </span>{{ displayValue(cellValue(row, column.key), column.valueLabels) }}
          </div>
        </template>
      </div>
      <slot name="extra-details" :cells="row.cells" :members="membersByHead.get(row.cells) ?? []"
        :row-number="rowNumber(row)" :replace-rows="next => setMembers(row, next)" />
      <AutoGrowInput v-if="!readonly && node.detailKey && node.detailInput === 'autogrow'" :caption="node.detailLabel ?? '効果・補足'"
        :label="`${node.detailLabel ?? '効果・補足'} ${rowNumber(row)}行目`" :value="row.detail ?? ''" @change="changeDetail(row, $event)" />
      <CellInput v-else-if="!readonly && node.detailKey" floating-label kind="textarea" :caption="node.detailLabel ?? '効果・補足'"
        :label="`${node.detailLabel ?? '効果・補足'} ${rowNumber(row)}行目`" :value="row.detail ?? ''"
        @change="changeDetail(row, $event)" />
      <div v-else-if="row.detail" class="table-note-text">
        <span v-if="node.detailLabel" class="detail-field-label">{{ node.detailLabel }} </span>{{ row.detail }}
      </div>
    </template>
  </SheetTable>
</template>

<style scoped>
.table-subtotals {
  display: flex;
  flex-wrap: wrap;
  gap: .25rem .875rem;
  padding: .375rem .5rem;
  background: var(--sheet-label);
  border-top: 1px solid var(--sheet-divider);
  font-variant-numeric: tabular-nums;
}
.table-subtotals span { white-space: nowrap; }
.table-subtotals--prominent {
  padding: .625rem;
  font-size: .9375rem;
  align-items: baseline;
  background: var(--sheet-heading);
}
.table-subtotals--prominent :is(strong, b) { font-size: 1.0625rem; }
.table-compact { --sheet-table-cell-padding: .25rem; --compact-select-width: none; }
.dense-columns :deep(.sheet-table__scroll) { container-type: inline-size; }
.dense-columns :deep(thead th), .dense-columns :deep(.sheet-table__item > td) {
  padding-inline: 1px;
  font-size: .75rem;
}
.dense-columns :deep(.compact-input) { font-size: .75rem; padding-inline: 0; }
.dense-columns :deep(input[type=number]) { appearance: textfield; }
.dense-columns :deep(input[type=number]::-webkit-inner-spin-button),
.dense-columns :deep(input[type=number]::-webkit-outer-spin-button) { -webkit-appearance: none; margin: 0; }
.dense-columns :deep(.sheet-table__detail > td > :is(.sheet-q-field, .table-note-text)) {
  position: sticky;
  inset-inline-start: .25rem;
  max-inline-size: calc(100cqi - .625rem);
}
.table-compact :deep(.suggested-input) { container: suggestion / inline-size; }
@container suggestion (max-width: 5.5rem) {
  .table-compact :deep(.suggested-input > input) { font-size: .75rem; padding-inline: 0; }
  .table-compact :deep(.suggestion-picker) { width: 1.125rem; }
}
.table-detail-fields {
  display: grid;
  align-items: start;
  grid-template-columns: minmax(6.5rem, 0.65fr) minmax(0, 1fr) minmax(0, 1fr);
  gap: 0.25rem;
}
.table-detail-fields:has(> *) { margin-block-end: 0.25rem; }
.table-reading :deep(.sheet-table__scroll) { container-type: inline-size; }
.table-reading :deep(.sheet-table__item > td) { white-space: nowrap; }
.table-reading .table-detail-fields {
  grid-template-columns: none;
  grid-auto-flow: column;
  grid-auto-columns: minmax(max-content, 1fr);
  white-space: nowrap;
  gap: 0.75rem;
}
.detail-field-label { font-weight: 650; }
.table-reading .table-detail-with-note {
  display: flex;
  justify-content: flex-start;
  flex-wrap: wrap;
  row-gap: .25rem;
}
.table-reading .table-detail-with-note .table-note-text { flex: 1 1 12rem; inline-size: auto; }
.table-detail-with-note .detail-field-label { display: inline-grid; vertical-align: top; margin-inline-end: .375rem; }
.table-compact .table-detail-fields .detail-field-label {
  display: block;
  margin: 0;
  font-size: .6875rem;
  line-height: 1.3;
}
:deep(.table-plain-input) {
  max-inline-size: none;
  min-block-size: var(--sheet-floating-field-height, 2.0625rem);
  border-color: transparent;
  background: transparent;
  text-align: start;
  cursor: pointer;
}
:deep(.table-plain-input:hover) { background: var(--sheet-heading, #eee6e3); }
.table-note-input { min-inline-size: 10rem; }
.table-note-text {
  display: block;
  inline-size: max-content;
  /* Allow one horizontal swipe on phones. Don't stretch wider sheets for a long note. */
  max-inline-size: calc(clamp(100cqi, 44rem, 200cqi) - 1.25rem);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
:deep(td.sheet-table__emphasized) {
  background: color-mix(in srgb, var(--highlight-surface, #ddf4e7) 74%, light-dark(#66c587, #398558));
}
:deep(.align-start.compact-input) { text-align: start; }
:deep(td.sheet-table__emphasized .compact-input) { background: transparent; font-weight: inherit; }
:deep(tr[data-surface] :is(.compact-input, .status-label, .q-field__control)) { background: transparent; }
:deep(.table-status-input .suggestion-picker) {
  border-color: var(--sheet-focus, #86566a);
  color: var(--sheet-focus, #86566a);
  font-weight: 700;
}
:deep(.table-status-input .suggestion-picker:hover) { background: var(--accent-surface, #ebe5f6); }
:deep(.compact-select:disabled) { opacity: 0.55; }
</style>
