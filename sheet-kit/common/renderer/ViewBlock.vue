<script setup lang="ts">
import { computed, useId } from 'vue'
import type { Cell, Column, ParameterField, SheetData, TableRow, ViewNode } from '../core/contracts'
import CellInput from '../ui/CellInput.vue'
import Parameter from '../ui/Parameter.vue'
import ParameterBox from '../ui/ParameterBox.vue'
import ParameterLayout from '../ui/ParameterLayout.vue'
import Section from '../ui/Section.vue'
import ViewNoteSections from './ViewNoteSections.vue'
import ViewProfile from './ViewProfile.vue'
import ViewSkillGrid from './ViewSkillGrid.vue'
import ViewTable from './ViewTable.vue'

const props = defineProps<{ node: ViewNode; data: SheetData; readonly: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
const radioGroup = useId()
const field = computed(() => 'key' in props.node ? dataValue(props.node.key) : null)
const rows = computed<TableRow[]>(() => Array.isArray(field.value) ? field.value : [])
const value = computed<Cell>(() => Array.isArray(field.value) ? null : field.value)
function dataValue(key: string): SheetData[string] {
  const entry = props.data[key]
  return Object.hasOwn(props.data, key) ? entry : null
}
function parameterValue(key: string): Cell {
  const entry = dataValue(key)
  return Array.isArray(entry) ? null : entry
}
function displayParameter(item: ParameterField) {
  const entry = parameterValue(item.key) ?? item.defaultValue
  return entry == null || entry === '' ? '—' : `${entry}${item.unit ?? ''}`
}
function rowLabel(label: string, key?: string) {
  const value = key ? parameterValue(key) : null
  return typeof value === 'string' && value.trim() ? `${label}（${value.trim()}）` : label
}
function usesFloatingLabel(item: ParameterField) {
  return !props.readonly && props.node.type === 'parameters' && props.node.presentation === 'form'
    && !item.readonly && !item.adjustmentKey
    && !item.options?.length && !item.selectOptions?.length
}
function editField(input: Cell) {
  if (props.node.type === 'field') emit('change', props.node.key, input)
}
function add() {
  if (props.node.type !== 'table') return
  const row = Object.fromEntries(props.node.columns.map(c => [c.key, c.input === 'number' ? 0 : '']))
  emit('change', props.node.key, [...rows.value, row])
}
function editRow(index: number, column: Column, input: Cell) {
  if (props.node.type !== 'table') return
  const updated = rows.value.map((row, i) => i === index ? { ...row, [column.key]: input } : row)
  emit('change', props.node.key, updated)
}
function remove(index: number) {
  if (props.node.type === 'table') emit('change', props.node.key, rows.value.filter((_, i) => i !== index))
}
</script>

<template>
  <ParameterLayout v-if="node.type === 'layout'">
    <ViewBlock v-for="(child, index) in node.children" :key="index" :node="child" :data="data"
      :readonly="readonly" @change="(key, next) => emit('change', key, next)" />
  </ParameterLayout>
  <ViewProfile v-else-if="node.type === 'profile'" :title="node.title">
    <ViewBlock v-for="(child, index) in node.children" :key="index" :node="child" :data="data"
      :readonly="readonly" @change="(key, next) => emit('change', key, next)" />
  </ViewProfile>
  <ParameterBox v-else-if="node.type === 'parameters'" :title="node.title" :presentation="node.presentation">
    <Parameter v-for="item in node.fields" :key="item.key" :title="item.caption ?? item.label" :col-span="item.colSpan"
      :hide-title="usesFloatingLabel(item)">
      <div v-if="!readonly && item.adjustmentKey" class="parameter-calculation">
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
        :select-options="item.selectOptions" :floating-label="usesFloatingLabel(item)" :caption="item.caption"
        @change="emit('change', item.key, $event ?? item.defaultValue ?? null)" />
      <span v-else-if="item.baseKey && parameterValue(item.key) === null" class="calculation-unavailable"
        role="img" aria-label="計算できません">×</span>
      <span v-else :class="{ 'whitespace-pre-wrap': item.input === 'textarea' }">{{ displayParameter(item) }}</span>
    </Parameter>
  </ParameterBox>
  <div v-else-if="node.type === 'fieldRows'" class="field-rows" :class="{ 'field-rows-four': node.columns === 4 }">
    <ViewBlock v-for="(child, index) in node.children" :key="index" :node="child" :data="data"
      :readonly="readonly" @change="(key, next) => emit('change', key, next)" />
  </div>
  <div v-else-if="node.type === 'fieldRowHeader'" aria-hidden="true" class="field-row field-row-header text-xs text-[var(--sheet-muted,#475569)]">
    <div class="field-row-columns col-start-2">
      <span v-for="(column, index) in node.columns" :key="index" :style="{ gridColumn: `span ${column.colSpan}` }">
        {{ column.label }}
      </span>
    </div>
  </div>
  <div v-else-if="node.type === 'fieldRow'" class="field-row text-sm"
    :class="{ 'field-row-summary': node.summary }">
    <div v-if="node.selection && !readonly && !node.selection.readonly" class="ability-selection ability-selection--floating">
      <CellInput compact floating-label :kind="node.selection.input" :label="node.selection.label"
        :value="parameterValue(node.selection.key)" :select-options="node.selection.selectOptions"
        @change="emit('change', node.selection.key, $event)" />
    </div>
    <div v-else-if="node.selection" class="ability-selection">
      <span class="text-xs">{{ node.label }}</span>
      <span class="wrap-break-word">{{ parameterValue(node.selection.key) || '—' }}</span>
    </div>
    <span v-else class="wrap-break-word" :class="node.summary ? 'font-semibold' : 'font-medium'">
      {{ rowLabel(node.label, node.labelValueKey) }}
    </span>
    <div class="field-row-columns">
      <div v-for="item in node.fields" :key="item.key" class="min-w-0"
        :style="{ gridColumn: `${item.colStart ?? 'auto'} / span ${item.colSpan}` }">
        <label v-if="node.exclusive && !readonly" class="field-row-radio">
          <input type="radio" :name="radioGroup" :aria-label="item.label" :checked="parameterValue(item.key) === 1"
            @change="emit('change', item.key, 1)" />
        </label>
        <CellInput v-else-if="!readonly && !item.readonly" compact class="field-row-input" :kind="item.input" :label="item.label"
          :value="parameterValue(item.key) ?? item.defaultValue ?? null" :options="item.options" :option-colors="item.optionColors" :placeholder="item.placeholder"
          :select-options="item.selectOptions" :floating-label="item.floatingLabel" :caption="item.caption"
          @change="emit('change', item.key, $event ?? item.defaultValue ?? null)" />
        <div v-else-if="item.caption" role="group" :aria-label="item.label"
          class="flex flex-wrap items-baseline gap-x-1 gap-y-0">
          <span aria-hidden="true" class="whitespace-nowrap text-xs text-[var(--sheet-muted,#475569)]">{{ item.caption }}</span>
          <span class="font-medium tabular-nums">{{ displayParameter(item) }}</span>
        </div>
        <output v-else-if="node.summary" :aria-label="item.label"
          class="font-semibold tabular-nums">{{ displayParameter(item) }}</output>
        <span v-else class="whitespace-pre-wrap wrap-break-word" role="group" :aria-label="item.label">{{ displayParameter(item) }}</span>
      </div>
    </div>
  </div>
  <Section v-else-if="node.type === 'section'" :title="node.title" :collapsible="node.collapsible" :density="node.density">
    <ViewBlock v-for="(child, index) in node.children" :key="index" :node="child" :data="data"
      :readonly="readonly" @change="(key, next) => emit('change', key, next)" />
  </Section>
  <section v-else-if="'children' in node" :class="node.type === 'row' ? 'flex flex-wrap gap-3 [&>*]:min-w-36 [&>*]:flex-1' : 'grid gap-3'">
    <ViewBlock v-for="(child, index) in node.children" :key="index" :node="child" :data="data"
      :readonly="readonly" @change="(key, next) => emit('change', key, next)" />
  </section>
  <div v-else-if="node.type === 'field'" class="grid gap-1">
    <label v-if="!readonly" class="grid gap-1 text-sm font-medium">
      {{ node.label }}
      <CellInput :kind="node.input" :label="node.label" :value="value" @change="editField" />
    </label>
    <dl v-else>
      <dt class="text-sm text-[var(--sheet-muted,#475569)]">{{ node.label }}</dt>
      <dd class="whitespace-pre-wrap wrap-break-word font-medium">{{ value === '' || value === null ? '未入力' : value }}</dd>
    </dl>
  </div>
  <ViewTable v-else-if="node.type === 'table' && node.presentation === 'sheet'" :key="node.key"
    :node="node" :data="data" :rows="rows" :readonly="readonly" @change="emit('change', node.key, $event)" />
  <ViewSkillGrid v-else-if="node.type === 'skillGrid'" :node="node" :data="data" :rows="rows"
    :readonly="readonly" @change="emit('change', node.key, $event)" />
  <ViewNoteSections v-else-if="node.type === 'noteSections'" :rows="rows" :readonly="readonly"
    @change="emit('change', node.key, $event)" />
  <div v-else-if="node.type === 'table'" class="grid min-w-0 gap-2">
    <div class="flex items-center justify-between gap-2">
      <h3 class="font-semibold">{{ node.label }}</h3>
      <button v-if="!readonly" type="button" class="rounded-lg border border-slate-300 px-3 py-1" @click="add">行を追加</button>
    </div>
    <p v-if="!rows.length" class="text-sm text-slate-600">項目なし</p>
    <div v-else class="overflow-x-auto">
      <table class="w-full text-left">
        <thead><tr class="border-b border-slate-200"><th v-for="column in node.columns" :key="column.key" class="p-2 text-left">{{ column.label }}</th><th v-if="!readonly" class="sr-only">操作</th></tr></thead>
        <tbody>
          <tr v-for="(row, index) in rows" :key="index" class="border-b border-slate-100">
            <td v-for="column in node.columns" :key="column.key" class="min-w-24 p-1">
              <CellInput v-if="!readonly" :kind="column.input" :label="`${column.label} ${index + 1}`" :value="row[column.key] ?? null" @change="next => editRow(index, column, next)" />
              <span v-else>{{ row[column.key] ?? '未入力' }}</span>
            </td>
            <td v-if="!readonly"><button type="button" :aria-label="`${index + 1}行目を削除`" class="whitespace-nowrap rounded px-2 py-1 text-red-800" @click="remove(index)">削除</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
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

.field-row {
  display: grid;
  width: 100%;
  max-width: 36rem;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  align-items: center;
  column-gap: 0.5rem;
}

.field-row-columns {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  align-items: center;
  column-gap: 0.25rem;
}

.field-row-input {
  min-block-size: 1.75rem;
  text-align: start;
  padding-inline-start: 0.375rem;
}

.field-row-columns > :first-child > .field-row-input { max-inline-size: 5rem; }

.field-rows {
  --field-rule: var(--sheet-border, #cbd5e1);
  width: 100%;
  max-width: 36rem;
  border: 1px solid var(--field-rule);
}

.field-rows > .field-row {
  grid-template-columns: 6rem minmax(0, 1fr);
  align-items: stretch;
  column-gap: 0;
}

.field-rows > .field-row + .field-row { border-top: 1px solid var(--field-rule); }
.field-rows > .field-row-summary {
  background: var(--sheet-heading, #f1f5f9);
}

.field-rows > .field-row > span {
  align-self: center;
  padding-inline: 0.25rem;
}

.field-rows .field-row-columns {
  position: relative;
  column-gap: 0;
  border-inline-start: 1px solid var(--field-rule);
}

.field-rows .field-row-columns::before,
.field-rows .field-row-columns::after {
  position: absolute;
  inset-block: 0;
  border-inline-start: 1px solid var(--field-rule);
  pointer-events: none;
  content: '';
}

.field-rows .field-row-columns::before { inset-inline-start: 25%; }
.field-rows .field-row-columns::after { inset-inline-start: 50%; }
.field-rows .field-row-columns > * { padding: 0.0625rem 0.25rem; }
.field-rows .field-row-input { min-block-size: 1.5rem; }

.field-rows-four > .field-row {
  grid-template-columns: clamp(9.5rem, 46%, 13rem) minmax(0, 1fr);
}

.field-rows-four .field-row-columns {
  background-image: linear-gradient(var(--field-rule), var(--field-rule));
  background-repeat: no-repeat;
  background-position: 75% 0;
  background-size: 1px 100%;
}

.field-rows-four .field-row-columns > * { text-align: center; }
.field-row-header .field-row-columns > * { text-align: start; }
.field-rows-four .field-row-input { text-align: center; padding-inline: 0; }
.field-rows-four > .field-row + .field-row-summary { border-top: 2px solid var(--field-rule); }

.field-row-radio {
  display: grid;
  min-block-size: 1.5rem;
  place-items: center;
  cursor: pointer;
}

.field-row-radio input { accent-color: var(--sheet-focus, #4338ca); }

.ability-selection {
  --compact-select-width: none;
  display: grid;
  grid-template-columns: 5.25rem minmax(0, 1fr);
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
  padding: 0.125rem 0.25rem;
}
.ability-selection--floating { grid-template-columns: minmax(0, 1fr); }

.field-row-input::placeholder {
  color: var(--sheet-muted, #475569);
  opacity: 1;
}
</style>
