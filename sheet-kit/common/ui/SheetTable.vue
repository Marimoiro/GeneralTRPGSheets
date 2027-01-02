<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'
import type { Cell, SheetTableColumn, SheetTableGroup, SheetTableRow } from '../core/contracts'
import SheetButton from './SheetButton.vue'
import SheetLabel from './SheetLabel.vue'

const props = withDefaults(defineProps<{
  title: string
  embedded?: boolean
  footerOnly?: boolean
  striped?: boolean
  /** 表示順に並べた列定義。key でセルの値を参照します。 */
  columns: readonly SheetTableColumn[]
  /** 行のまとまり。label を付けたグループには見出しが出ます。 */
  groups: readonly SheetTableGroup[]
  /** 詳細を行ごとに開閉します。false の場合は常時表示します。 */
  collapsibleDetails?: boolean
  /** 開閉する範囲を特定の列に限定します。省略時は行全体です。 */
  detailColumn?: string
  /** グループIDをキーにした、開いている行IDの一覧。指定すると親が開閉を管理します。 */
  openDetails?: Readonly<Record<string, readonly string[]>>
  /** 行の追加・削除・並べ替えの操作を表示します。 */
  rowActions?: boolean
  canAdd?: boolean
  addLabel?: string
  rowActionMenu?: boolean
  rowLabelKey?: string
}>(), { collapsibleDetails: true, canAdd: true })

const emit = defineEmits<{
  /** 親が開閉を管理する場合に、開閉用のセルを押すと発火します。 */
  detailToggle: [groupId: string, rowId: string]
  /** マウスがデータ行に入る、または出ると発火します。 */
  rowHover: [groupId: string, rowId: string, hovering: boolean]
  addRow: [groupId: string]
  removeRow: [groupId: string, rowId: string]
  /** 行を移動先の直前または直後に置く操作です。 */
  moveRow: [groupId: string, rowId: string, targetId: string, position: 'before' | 'after']
}>()

const slots = defineSlots<{
  /** セルに入力欄などを配置します。省略時はセルの値を表示します。 */
  cell?(props: { row: SheetTableRow; column: SheetTableColumn; value: Cell }): unknown
  /** 開閉用のセル内に表示する内容。既定はそのセルの値です。 */
  'detail-trigger'?(props: { row: SheetTableRow; column: SheetTableColumn; value: Cell; expanded: boolean }): unknown
  /** 追加ボタンの隣に並べる操作。 */
  'add-actions'?(): unknown
  footer?(): unknown
  /** 詳細行の内容。省略時は行の detail を表示します。 */
  detail?(props: { row: SheetTableRow; group: SheetTableGroup }): unknown
}>()

const tableId = useId()
const visibleGroups = computed(() => props.groups.filter(group => props.rowActions || group.rows.length))
const columnCount = computed(() => props.columns.length + Number(Boolean(props.rowActions)))
const actionColumnKey = Symbol('row actions')
const displayColumns = computed(() => {
  if (!props.rowActions) return props.columns
  return props.rowActionMenu ? [null, ...props.columns] : [...props.columns, null]
})
const toggleColumn = computed(() => props.detailColumn ?? props.columns[0]?.key)
const expanded = reactive(new Map<string, Set<string>>())
const dragged = ref<{ groupId: string; rowId: string }>()
const dropTarget = ref<{ rowId: string; position: 'before' | 'after' }>()

function hasDetail(row: SheetTableRow) {
  return Boolean(row.detail || (row.hasDetail && slots.detail))
}

function onRowClick(event: MouseEvent, groupId: string, row: SheetTableRow) {
  if (!props.collapsibleDetails || props.detailColumn || !hasDetail(row)) return
  const target = event.target
  if (target instanceof Element && target.closest('button, input, textarea, select, a, label, [contenteditable], [role="button"], [draggable="true"]')) return
  if (window.getSelection()?.isCollapsed === false) return
  toggleDetail(groupId, row.id)
}

function clearDrag() {
  dragged.value = undefined
  dropTarget.value = undefined
}

function startDrag(event: DragEvent, groupId: string, row: SheetTableRow) {
  if (!event.dataTransfer) return
  const trigger = event.currentTarget
  if (trigger instanceof HTMLButtonElement) {
    const panel = trigger.popoverTargetElement
    if (panel instanceof HTMLElement && panel.matches(':popover-open')) panel.hidePopover()
  }
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('application/x-sheet-table-row', row.id)
  dragged.value = { groupId, rowId: row.id }
}

function trackDrop(event: DragEvent, groupId: string, row: SheetTableRow, detail = false) {
  if (row.pinned || dragged.value?.groupId !== groupId || dragged.value.rowId === row.id) {
    dropTarget.value = undefined
    return
  }
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  const target = event.currentTarget as HTMLTableRowElement
  const mainRow = detail ? target.previousElementSibling : target
  const detailRow = detail ? target : target.nextElementSibling
  const bounds = mainRow?.getBoundingClientRect() ?? target.getBoundingClientRect()
  const detailBounds = detailRow?.matches('.sheet-table__detail') ? detailRow.getBoundingClientRect() : undefined
  const bottom = detailBounds?.height ? detailBounds.bottom : bounds.bottom
  dropTarget.value = { rowId: row.id, position: event.clientY < (bounds.top + bottom) / 2 ? 'before' : 'after' }
}

function clearDropOnLeave(event: DragEvent) {
  const table = event.currentTarget
  if (table instanceof Element && event.relatedTarget instanceof Node && table.contains(event.relatedTarget)) return
  dropTarget.value = undefined
}

function finishDrop(event: DragEvent, groupId: string, row: SheetTableRow, detail = false) {
  trackDrop(event, groupId, row, detail)
  if (dragged.value && dropTarget.value) {
    emit('moveRow', groupId, dragged.value.rowId, row.id, dropTarget.value.position)
  }
  clearDrag()
}

function rowLabel(row: SheetTableRow, index: number) {
  const key = props.rowLabelKey ?? props.columns[0]?.key
  const value = key ? row.cells[key] : null
  return value === '' || value == null ? `${index + 1}行目` : value
}

function toggleDetail(groupId: string, rowId: string) {
  if (props.openDetails) {
    emit('detailToggle', groupId, rowId)
    return
  }
  const rows = expanded.get(groupId)
  if (!rows) expanded.set(groupId, new Set([rowId]))
  else if (!rows.delete(rowId)) rows.add(rowId)
}

function isExpanded(groupId: string, rowId: string) {
  return props.openDetails
    ? props.openDetails[groupId]?.includes(rowId) ?? false
    : expanded.get(groupId)?.has(rowId) ?? false
}

function onRowPointer(event: PointerEvent, groupId: string, rowId: string, hovering: boolean) {
  if (event.pointerType === 'mouse') emit('rowHover', groupId, rowId, hovering)
}

function closeRowActions(event: MouseEvent) {
  const panel = event.currentTarget
  if (props.rowActionMenu && panel instanceof HTMLElement && event.target instanceof HTMLButtonElement) {
    panel.hidePopover()
  }
}

function detailId(groupIndex: number, rowIndex: number) {
  return `${tableId}-detail-${groupIndex}-${rowIndex}`
}
</script>

<template>
  <slot v-if="footerOnly" name="footer" />
  <section v-else class="sheet-table" :class="{ 'sheet-table--embedded': embedded }" :aria-labelledby="tableId">
    <h3 :id="tableId" :class="{ 'sr-only': embedded }">{{ title }}</h3>
    <p v-if="!visibleGroups.length" class="sheet-table__empty">項目なし</p>
    <div v-else class="sheet-table__scroll" tabindex="0" role="region" :aria-labelledby="tableId">
      <table :aria-labelledby="tableId" @dragleave="clearDropOnLeave">
        <thead>
          <tr>
            <template v-for="column in displayColumns" :key="column?.key ?? actionColumnKey">
              <th v-if="column" :id="`${tableId}-col-${column.key}`" scope="col"
                :class="{ 'sheet-table__fill-column': column.fill, 'sheet-table__sticky': column.sticky }">
                <SheetLabel v-if="column.shortLabel" :label="column.label" :short-label="column.shortLabel" />
                <template v-else>{{ column.label }}</template>
              </th>
              <th v-else scope="col" :class="{ 'sheet-table__menu-cell': rowActionMenu }">操作</th>
            </template>
          </tr>
        </thead>
        <tbody v-for="(group, groupIndex) in visibleGroups" :key="group.id">
          <tr v-if="group.label" class="sheet-table__group">
            <th :id="`${tableId}-group-${groupIndex}`" :colspan="columnCount" scope="rowgroup">
              {{ group.label }}
            </th>
          </tr>
          <tr v-if="!group.rows.length"><td :colspan="columnCount">項目なし</td></tr>
          <template v-for="(row, rowIndex) in group.rows" :key="row.id">
            <tr class="sheet-table__item" :data-surface="row.surface" :class="{
                'sheet-table__stripe': striped && rowIndex % 2 === 1,
                'sheet-table__emphasized': row.emphasized,
                'sheet-table__clickable': collapsibleDetails && !detailColumn && hasDetail(row),
                'sheet-table__drop-before': dragged?.groupId === group.id && dropTarget?.rowId === row.id && dropTarget.position === 'before',
                'sheet-table__drop-after': dragged?.groupId === group.id && dropTarget?.rowId === row.id && dropTarget.position === 'after'
                  && !(hasDetail(row) && (!collapsibleDetails || isExpanded(group.id, row.id))),
              }"
              @dragover="trackDrop($event, group.id, row)"
              @drop="finishDrop($event, group.id, row)"
              @click="onRowClick($event, group.id, row)"
              @pointerenter="onRowPointer($event, group.id, row.id, true)"
              @pointerleave="onRowPointer($event, group.id, row.id, false)">
              <template v-for="column in displayColumns" :key="column?.key ?? actionColumnKey">
                <td v-if="column" :style="{ textAlign: column.align ?? 'start' }"
                  :class="{
                    'sheet-table__emphasized': row.emphasizedCells?.includes(column.key),
                    'sheet-table__sticky': column.sticky,
                    'sheet-table__trigger-cell': collapsibleDetails && hasDetail(row) && column.key === toggleColumn,
                  }"
                  :headers="group.label ? `${tableId}-group-${groupIndex} ${tableId}-col-${column.key}` : undefined">
                  <button v-if="collapsibleDetails && hasDetail(row) && column.key === toggleColumn" type="button"
                    class="sheet-table__toggle"
                    :aria-label="column.key === columns[0]?.key
                      ? `${rowLabel(row, rowIndex)}の詳細`
                      : `${rowLabel(row, rowIndex)}の詳細（${column.label} ${row.cells[column.key] ?? '—'}）`"
                    :aria-expanded="isExpanded(group.id, row.id)"
                    :aria-controls="detailId(groupIndex, rowIndex)" @click="toggleDetail(group.id, row.id)">
                    <slot name="detail-trigger" :row="row" :column="column" :value="row.cells[column.key] ?? null"
                      :expanded="isExpanded(group.id, row.id)">{{ row.cells[column.key] ?? '—' }}</slot>
                  </button>
                  <slot v-else name="cell" :row="row" :column="column" :value="row.cells[column.key] ?? null">
                    {{ row.cells[column.key] ?? '—' }}
                  </slot>
                </td>
                <td v-else :class="{ 'sheet-table__menu-cell': rowActionMenu }">
                  <button v-if="rowActionMenu && !row.pinned" type="button" class="sheet-table__menu-trigger"
                    :aria-label="`${rowLabel(row, rowIndex)}の操作`"
                    :popovertarget="`${detailId(groupIndex, rowIndex)}-actions`"
                    :title="group.rows.length > 1 ? 'クリックで操作を開く・ドラッグで並べ替え' : '操作を開く'"
                    :draggable="group.rows.length > 1" @dragstart="startDrag($event, group.id, row)"
                    @dragend="clearDrag">⋯</button>
                  <span v-if="row.pinned" class="sheet-table__pinned">固定</span>
                  <div v-else class="sheet-table__actions" :class="{ 'sheet-table__menu': rowActionMenu }"
                    :id="rowActionMenu ? `${detailId(groupIndex, rowIndex)}-actions` : undefined"
                    :popover="rowActionMenu ? 'auto' : undefined" @click.capture="closeRowActions">
                    <span v-if="!rowActionMenu && group.rows.length > 1" class="sheet-table__handle" draggable="true"
                      title="ドラッグして並べ替え" aria-hidden="true"
                      @dragstart="startDrag($event, group.id, row)" @dragend="clearDrag">⠿</span>
                    <button type="button" :disabled="rowIndex === 0 || group.rows[rowIndex - 1].pinned" :aria-label="`${rowLabel(row, rowIndex)}を上へ`"
                      @click="emit('moveRow', group.id, row.id, group.rows[rowIndex - 1].id, 'before')">上へ</button>
                    <button type="button" :disabled="rowIndex === group.rows.length - 1 || group.rows[rowIndex + 1].pinned" :aria-label="`${rowLabel(row, rowIndex)}を下へ`"
                      @click="emit('moveRow', group.id, row.id, group.rows[rowIndex + 1].id, 'after')">下へ</button>
                    <button type="button" :aria-label="`${rowLabel(row, rowIndex)}を削除`"
                      @click="emit('removeRow', group.id, row.id)">削除</button>
                  </div>
                </td>
              </template>
            </tr>
            <tr v-if="hasDetail(row)" v-show="!collapsibleDetails || isExpanded(group.id, row.id)"
              :id="detailId(groupIndex, rowIndex)" class="sheet-table__detail"
              :class="{
                'sheet-table__stripe': striped && rowIndex % 2 === 1,
                'sheet-table__drop-after': dragged?.groupId === group.id && dropTarget?.rowId === row.id && dropTarget.position === 'after',
              }"
              @dragover="trackDrop($event, group.id, row, true)"
              @drop="finishDrop($event, group.id, row, true)">
              <td :colspan="columnCount"><slot name="detail" :row="row" :group="group">{{ row.detail }}</slot></td>
            </tr>
          </template>
          <tr v-if="rowActions && canAdd" @dragover="dropTarget = undefined"><td :colspan="columnCount">
            <div class="sheet-table__add-buttons">
              <SheetButton :label="addLabel ?? '行を追加'" @click="emit('addRow', group.id)" />
              <slot name="add-actions" />
            </div>
          </td></tr>
        </tbody>
      </table>
    </div>
    <slot name="footer" />
  </section>
</template>

<style scoped>
.sheet-table {
  min-width: 0;
  border: 1px solid var(--sheet-border, #c8beb5);
  border-radius: 0.125rem 0.25rem 0.25rem 0.25rem;
  background: var(--sheet-surface, #fffdf9);
  color: var(--sheet-foreground, #342d2b);
  font: 0.8125rem/1.4 system-ui, sans-serif;
}

.sheet-table--embedded { border-block-start: 0; border-radius: 0; background: transparent; }

.sheet-table h3:not(.sr-only) {
  margin: 0;
  padding: 0.1875rem 0.5rem;
  border-radius: 0.0625rem 0.1875rem 0 0;
  background: var(--sheet-heading, #eee6e3);
  font-size: 0.875rem;
}

.sheet-table__empty { margin: 0; padding: 0.375rem 0.5rem; }
.sheet-table__scroll { overflow-x: auto; }
.sheet-table__scroll:focus-visible { outline: 2px solid var(--sheet-focus, #86566a); outline-offset: -2px; }
.sheet-table table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.sheet-table th, .sheet-table td {
  padding: var(--sheet-table-cell-padding, 0.25rem 0.5rem);
  border-top: 1px solid var(--sheet-divider, #ded5ce);
  border-inline-end: 1px solid var(--sheet-column-divider, #95857c);
}
.sheet-table tr > :last-child { border-inline-end: 0; }
.sheet-table__item > td { border-block-start-color: var(--sheet-column-divider, #95857c); }
.sheet-table__detail > td { border-block-start-style: dotted; }
.sheet-table thead { background: var(--sheet-label, #f6f0eb); }
.sheet-table thead th { text-align: start; white-space: nowrap; }
.sheet-table__fill-column { width: 100%; }
.sheet-table__sticky {
  position: sticky;
  left: 0;
  z-index: 1;
  background: var(--sheet-surface, white);
  box-shadow: 1px 0 var(--sheet-column-divider, #95857c);
}
th.sheet-table__sticky { background: var(--sheet-label, #f6f0eb); }
.sheet-table__group th { background: var(--sheet-heading, #eee6e3); text-align: start; }
.sheet-table__detail td { color: var(--sheet-muted, #635651); white-space: pre-wrap; overflow-wrap: anywhere; }
.sheet-table__stripe {
  background: color-mix(in srgb, var(--sheet-stripe-tint, var(--sheet-foreground, #342d2b)) 12%, var(--sheet-surface, #fffdf9));
}
.sheet-table__emphasized { background: var(--sheet-label, #f6f0eb); font-weight: 650; }
.sheet-table tr[data-surface="highlight"] { background: var(--highlight-surface, #ddf4e7); }
.sheet-table tr[data-surface="inactive"] { background: var(--inactive-surface, #e7e8ed); }
.sheet-table tr[data-surface="accent"] { background: var(--accent-surface, #ebe5f6); }
.sheet-table__drop-before { box-shadow: inset 0 2px var(--sheet-focus, #86566a); }
.sheet-table__drop-after { box-shadow: inset 0 -2px var(--sheet-focus, #86566a); }
.sheet-table__actions { display: flex; align-items: center; gap: 0.25rem; white-space: nowrap; }
.sheet-table__add-buttons { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.sheet-table__actions button {
  border: 1px solid var(--sheet-column-divider, #95857c);
  border-radius: 0.25rem;
  padding: 0.125rem 0.25rem;
  background: var(--sheet-surface, #fffdf9);
  color: inherit;
  font: inherit;
}
.sheet-table__menu-cell { width: 1%; text-align: center; white-space: nowrap; }
.sheet-table__pinned { color: var(--sheet-muted, #635651); font-size: 0.75rem; }
.sheet-table__menu-trigger {
  min-width: 1.75rem;
  min-height: 1.5rem;
  border-radius: 0.25rem;
  font-size: 1rem;
  line-height: 1;
}
.sheet-table__menu-trigger[draggable="true"] { cursor: grab; user-select: none; }
.sheet-table__menu-trigger[draggable="true"]:active { cursor: grabbing; }
.sheet-table__menu-trigger:hover, .sheet-table__menu button:not(:disabled):hover {
  background: var(--sheet-label, #f6f0eb);
}
.sheet-table__menu-trigger:focus-visible { outline: 2px solid var(--sheet-focus, #86566a); }
.sheet-table__menu {
  display: none;
  inset: auto;
  position-area: bottom span-right;
  position-try-fallbacks: flip-block, flip-inline;
  margin: 0.25rem 0;
  padding: 0.25rem;
  border: 1px solid var(--sheet-border, #c8beb5);
  border-radius: 0.375rem;
  background: var(--sheet-surface, #fffdf9);
  color: inherit;
  box-shadow: 0 0.25rem 0.75rem rgb(0 0 0 / 16%);
}
.sheet-table__menu:popover-open { display: grid; gap: 0.125rem; }
.sheet-table__menu button { border: 0; padding: 0.25rem 0.75rem; text-align: start; }
.sheet-table__actions button:disabled { opacity: 0.5; }
.sheet-table__actions button:focus-visible {
  outline: 2px solid var(--sheet-focus, #86566a);
  outline-offset: 1px;
}
.sheet-table__handle { padding: 0.125rem 0.25rem; cursor: grab; user-select: none; }

.sheet-table td.sheet-table__trigger-cell { padding: 0; }
.sheet-table__toggle {
  display: block;
  width: 100%;
  padding: 0.25rem 0.5rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: inherit;
  cursor: pointer;
}
.sheet-table__clickable { cursor: pointer; }
.sheet-table__clickable:hover { background: var(--sheet-label, #f6f0eb); }
.sheet-table__toggle:hover { background: var(--sheet-label, #f6f0eb); }

.sheet-table__toggle:focus-visible { outline: 2px solid var(--sheet-focus, #86566a); outline-offset: 1px; }
</style>
