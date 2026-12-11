<script setup lang="ts">
import { computed, nextTick, useId } from 'vue'
import type { Cell, SheetData, SkillGridView, TableRow } from '../core/contracts'
import CellInput from '../ui/CellInput.vue'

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
const rowCount = computed(() => Math.max(0, ...groups.value.map(group => group.entries.length)))

function update(index: number, row: TableRow, key: string, value: Cell) {
  const updated = { ...row, [key]: value }
  emit('change', index < 0 ? [...props.rows, updated] : props.rows.map((entry, i) => i === index ? updated : entry))
}

async function add(ability: string, prefix: string) {
  const index = props.rows.length
  emit('change', [...props.rows, { ability, name: prefix, level: 0 }])
  await nextTick()
  const input = document.getElementById(`${gridId}-name-${index}`)
  if (input instanceof HTMLInputElement) {
    input.focus()
    input.setSelectionRange(input.value.length, input.value.length)
  }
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
      <section v-for="(group, groupIndex) in groups" :key="group.ability" class="skill-group">
        <h3 class="skill-heading">
          {{ group.ability || '未分類' }}
          <span v-if="group.abilityKey" class="skill-ability-value">{{ data[group.abilityKey] ?? '—' }}</span>
        </h3>
        <datalist v-if="!readonly" :id="`${gridId}-options-${groupIndex}`">
          <option v-for="candidate in group.candidates" :key="candidate" :value="candidate" />
        </datalist>
        <ul class="skill-list">
          <li v-for="(entry, rowIndex) in group.entries" :key="entry.fixed ? entry.name : entry.index" class="skill-line">
            <span v-if="entry.fixed || readonly" class="skill-name" :title="entry.name">{{ entry.name || '—' }}</span>
            <input v-else :id="`${gridId}-name-${entry.index}`" type="text" class="skill-name-input"
              :aria-label="`${group.ability || '未分類'}の追加技能 ${rowIndex - group.fixed.length + 1}`"
              :list="`${gridId}-options-${groupIndex}`" :value="entry.name"
              @input="update(entry.index, entry.row, 'name', ($event.target as HTMLInputElement).value)" />
            <template v-if="!readonly">
              <CellInput compact kind="number" :label="`${entry.name || group.ability}のLv`" :value="entry.row.level ?? 0"
                @change="update(entry.index, entry.row, 'level', $event)" />
              <span aria-hidden="true">+</span>
              <CellInput compact kind="number" :label="`${entry.name || group.ability}の補正`" :value="entry.row.modifier ?? 0"
                @change="update(entry.index, entry.row, 'modifier', $event)" />
              <button v-if="!entry.fixed" class="skill-remove" type="button"
                :aria-label="`${entry.name || group.ability}を削除`"
                @click="emit('change', rows.filter((_, i) => i !== entry.index))">×</button>
            </template>
            <span v-else class="skill-total" :aria-label="`${entry.name}の技能レベル`">{{ displayLevel(entry.row) }}</span>
          </li>
          <li v-for="blank in rowCount - group.entries.length" :key="`blank-${blank}`" class="skill-line" aria-hidden="true"></li>
        </ul>
        <div v-if="!readonly" class="skill-footer">
          <button v-if="group.prefix" type="button" class="skill-add"
            :aria-label="`${group.ability}の技能を追加`" @click="add(group.ability, group.prefix)">行を追加</button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.skill-scroll {
  overflow-x: auto;
  border: 1px solid var(--sheet-border, #cbd5e1);
}

.skill-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(10rem, 1fr));
  min-width: 40rem;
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
  grid-template-columns: minmax(0, 1fr) 1.75rem auto 1.75rem 1.5rem;
  align-items: center;
  gap: 0.125rem;
  height: 1.875rem;
  border-top: 1px solid var(--sheet-border, #cbd5e1);
  padding: 0.125rem 0.25rem;
  font-size: 0.875rem;
}

.skill-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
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
.skill-footer { min-height: 1.75rem; border-top: 1px solid var(--sheet-border, #cbd5e1); }
.skill-add { margin: 0.125rem 0.25rem; padding-inline: 0.25rem; text-decoration: underline; }
.skill-remove { width: 1.5rem; }
.skill-scroll:focus-visible, .skill-name-input:focus-visible, button:focus-visible {
  outline: 2px solid var(--sheet-focus, #4338ca);
  outline-offset: -2px;
}
</style>
