<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import type { Cell, SheetData, SkillGridView, TableRow } from '../core/contracts'
import CellInput from '../ui/CellInput.vue'
import ConfirmDialog from '../ui/ConfirmDialog.vue'

const props = defineProps<{ node: SkillGridView; data: SheetData; rows: readonly TableRow[]; readonly: boolean }>()
const emit = defineEmits<{ change: [rows: TableRow[]] }>()
const gridId = useId()
const groups = computed(() => {
  const defined = new Map(props.node.groups.map(group => [group.ability, group]))
  for (const row of props.rows) {
    const ability = String(row.ability ?? '')
    if (!defined.has(ability)) defined.set(ability, { ability, abilityKey: '', fixed: [], prefix: '' })
  }
  return [...defined.values()].map(group => {
    const used = new Set<number>()
    const fixed = group.fixed.map(name => {
      const index = props.rows.findIndex((row, rowIndex) => !used.has(rowIndex) && row.ability === group.ability
        && String(row.name ?? '').normalize('NFKC') === name.normalize('NFKC'))
      if (index !== -1) used.add(index)
      return { index, name, row: props.rows[index] ?? { ability: group.ability, name, level: 0 }, fixed: true }
    })
    const extra = props.rows.flatMap((row, index) => row.ability === group.ability && !used.has(index)
      ? [{ index, name: String(row.name ?? ''), row, fixed: false }]
      : [])
    const candidates = new Set(extra
      .map(entry => entry.name)
      .filter(name => group.prefix && name.replace('：', ':').startsWith(group.prefix)))
    if (group.prefix) candidates.add(group.prefix)
    return { ...group, entries: [...fixed, ...extra], candidates: [...candidates] }
  })
})
const requestedRowCount = ref(3)
const rowCount = computed(() => Math.max(
  props.readonly ? 0 : requestedRowCount.value,
  ...groups.value.map(group => group.entries.length),
))
const rowPositions = ref<(number | undefined)[]>([])
const visibleGroups = computed(() => groups.value.map(group => {
  if (props.readonly || !group.prefix) return group

  const entries = Array.from({ length: rowCount.value }, () => ({
    index: -1,
    name: '',
    row: { ability: group.ability, name: '', level: 0 } as TableRow,
    fixed: false,
  }))
  const unplaced = []
  for (const [position, entry] of group.entries.entries()) {
    const slot = entry.fixed ? position : rowPositions.value[entry.index]
    if (slot === undefined) unplaced.push(entry)
    else entries[slot] = entry
  }
  for (const entry of unplaced) entries[entries.findIndex(slot => slot.index < 0 && !slot.fixed)] = entry
  return { ...group, entries }
}))

function update(index: number, row: TableRow, position: number, key: string, value: Cell) {
  const updated = { ...row, [key]: value }
  if (index < 0 && !row.name) {
    rowPositions.value[props.rows.length] = position
  }
  emit('change', index < 0 ? [...props.rows, updated] : props.rows.map((entry, i) => i === index ? updated : entry))
}

function remove(index: number) {
  rowPositions.value.splice(index, 1)
  emit('change', props.rows.filter((_, i) => i !== index))
}
async function addRow() {
  requestedRowCount.value = rowCount.value + 1
  await nextTick()
  document.getElementById(`${gridId}-name-0-${rowCount.value - 1}`)?.focus()
}

const removeDialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('removeDialog')
const minimumRows = computed(() => Math.max(0, ...groups.value.map(group => group.fixed.length)))
const lastEntries = computed(() => visibleGroups.value.flatMap(group => {
  const entry = group.entries[rowCount.value - 1]
  return entry && !entry.fixed && entry.index >= 0 ? [entry] : []
}))

function removeLastRow() {
  if (rowCount.value <= minimumRows.value) return
  const indices = new Set(lastEntries.value.map(entry => entry.index))
  requestedRowCount.value = rowCount.value - 1
  if (!indices.size) return

  rowPositions.value = props.rows.flatMap((_, index) => indices.has(index) ? [] : [rowPositions.value[index]])
  emit('change', props.rows.filter((_, index) => !indices.has(index)))
}

function requestRemoveLastRow() {
  const hasInput = lastEntries.value.some(({ row, name }) =>
    name.length > 0 || Boolean(row.level) || Boolean(row.modifier))
  if (hasInput) removeDialog.value?.open()
  else removeLastRow()
}

function displayLevel(row: TableRow) {
  const base = typeof row.level === 'number' ? row.level : 0
  const modifier = typeof row.modifier === 'number' ? row.modifier : 0
  return base + modifier
}
</script>

<template>
  <div class="skill-scroll" role="region" aria-label="能力値別の技能" tabindex="0">
    <div class="skill-grid" :class="{ 'skill-grid-reading': readonly }">
      <section v-for="(group, groupIndex) in visibleGroups" :key="group.ability" class="skill-group">
        <h3 class="skill-heading">
          {{ group.ability || '未分類' }}
          <span v-if="group.abilityKey" class="skill-ability-value">{{ data[group.abilityKey] ?? '—' }}</span>
        </h3>
        <div v-if="!readonly" class="skill-line skill-column-labels" aria-hidden="true">
          <span class="skill-level-label">成長</span>
          <span class="skill-modifier-label">補正</span>
        </div>
        <datalist v-if="!readonly" :id="`${gridId}-options-${groupIndex}`">
          <option v-for="candidate in group.candidates" :key="candidate" :value="candidate" />
        </datalist>
        <ul class="skill-list">
          <li v-for="(entry, rowIndex) in group.entries" :key="rowIndex" class="skill-line">
            <span v-if="entry.fixed || readonly" class="skill-name" :title="entry.name">{{ entry.name || '—' }}</span>
            <input v-else :id="`${gridId}-name-${groupIndex}-${rowIndex}`" type="text" class="skill-name-input"
              :class="{ 'skill-name-empty': entry.index < 0 }" :placeholder="entry.index < 0 ? group.prefix : undefined"
              :aria-label="`${group.ability || '未分類'}の追加技能 ${rowIndex - group.fixed.length + 1}`"
              :list="`${gridId}-options-${groupIndex}`" :value="entry.name"
              @input="update(entry.index, entry.row, rowIndex, 'name', ($event.target as HTMLInputElement).value)" />
            <template v-if="!readonly">
              <button v-if="!entry.fixed && entry.index >= 0" class="skill-remove" type="button"
                :aria-label="`${entry.name || group.ability}を削除`"
                @click="remove(entry.index)">×</button>
              <CellInput compact kind="number" :label="`${entry.name || group.ability}の成長`" :value="entry.row.level ?? 0"
                @change="update(entry.index, entry.row, rowIndex, 'level', $event)" />
              <span aria-hidden="true" class="skill-plus">+</span>
              <CellInput compact kind="number" :label="`${entry.name || group.ability}の補正`" :value="entry.row.modifier ?? 0"
                @change="update(entry.index, entry.row, rowIndex, 'modifier', $event)" />
            </template>
            <span v-else class="skill-total" :aria-label="`${entry.name}の技能レベル`">{{ displayLevel(entry.row) }}</span>
          </li>
          <li v-for="blank in rowCount - group.entries.length" :key="`blank-${blank}`" class="skill-line" aria-hidden="true"></li>
        </ul>
      </section>
      <div v-if="!readonly && groups.some(group => group.prefix)" class="skill-footer">
        <button type="button" class="skill-add" @click="addRow">
          <span aria-hidden="true">＋</span> 行を追加
        </button>
        <button type="button" class="skill-add" :disabled="rowCount <= minimumRows" @click="requestRemoveLastRow">
          一番下の行を削除
        </button>
        <ConfirmDialog ref="removeDialog" title="一番下の行を削除しますか？"
          message="一番下の行に入力された技能名・成長・補正も削除されます。"
          confirm-label="削除" @confirm="removeLastRow" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.skill-scroll {
  container-type: inline-size;
  overflow-x: auto;
  border: 1px solid var(--sheet-border, #cbd5e1);
}

.skill-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  min-width: 17rem;
}

.skill-grid-reading {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  min-width: 20rem;
}

.skill-group {
  min-width: 0;
  border-inline-end: 1px solid var(--sheet-border, #cbd5e1);
}

.skill-group:nth-child(4n) { border-inline-end: 0; }
.skill-group:nth-child(n + 5) { border-top: 1px solid var(--sheet-border, #cbd5e1); }

@container (width < 34rem) {
  .skill-grid:not(.skill-grid-reading) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .skill-grid:not(.skill-grid-reading) .skill-group:nth-child(2n) { border-inline-end: 0; }
  .skill-grid:not(.skill-grid-reading) .skill-group:nth-child(n + 3) {
    border-top: 1px solid var(--sheet-border, #cbd5e1);
  }
}

.skill-heading {
  display: flex;
  justify-content: space-between;
  margin: 0;
  background: var(--sheet-heading, #f1f5f9);
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
  font-weight: 650;
}

.skill-list { margin: 0; padding: 0; list-style: none; }
.skill-line {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 1.125rem 1.75rem 0.625rem 1.75rem;
  align-items: center;
  gap: 0.125rem;
  height: 1.875rem;
  border-top: 1px solid var(--sheet-border, #cbd5e1);
  padding: 0.125rem 0.25rem;
  font-size: 0.875rem;
}

.skill-grid:not(.skill-grid-reading) .skill-name { grid-column: 1 / 3; }
.skill-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.skill-column-labels {
  height: auto;
  min-height: 1.125rem;
  padding-block: 0;
  color: var(--sheet-muted, #475569);
  text-align: center;
  font-size: 0.6875rem;
  white-space: nowrap;
}
.skill-level-label { grid-column: 3; }
.skill-modifier-label { grid-column: 5; }
.skill-plus { text-align: center; }
.skill-grid-reading .skill-line { grid-template-columns: minmax(0, 1fr) auto; }
.skill-line :deep(input[type='number']) { appearance: textfield; padding-inline: 0; }
.skill-line :deep(input[type='number']::-webkit-inner-spin-button) { appearance: none; }
.skill-name-input {
  min-width: 0;
  min-height: 1.5rem;
  border: 1px solid var(--sheet-border, #cbd5e1);
  border-radius: 0.25rem;
  background: var(--sheet-surface, white);
  padding-inline: 0.25rem;
}

.skill-total { grid-column: 2 / -1; justify-self: end; }
.skill-ability-value, .skill-total { font-variant-numeric: tabular-nums; }
.skill-add, .skill-remove { min-height: 1.5rem; font-size: 0.75rem; }
.skill-name-empty { grid-column: 1 / 3; }
.skill-footer { display: flex; gap: 0.5rem; grid-column: 1 / -1; padding: 0.25rem; border-top: 1px solid var(--sheet-border, #cbd5e1); }
.skill-add {
  padding-inline: 0.5rem;
  border: 1px solid var(--sheet-border, #cbd5e1);
  border-radius: 0.25rem;
  background: var(--sheet-surface, white);
}
.skill-add:disabled { opacity: 0.5; }
.skill-add:not(:disabled):hover { background: var(--sheet-heading, #f1f5f9); }
.skill-remove { width: 100%; padding-inline: 0; }
.skill-scroll:focus-visible, .skill-name-input:focus-visible, button:focus-visible {
  outline: 2px solid var(--sheet-focus, #4338ca);
  outline-offset: -2px;
}
</style>
