<script setup lang="ts">
import { computed, inject, useId } from 'vue'
import type { Cell, Column, ParameterField, SheetData, TableRow, ViewNode } from '../core/contracts'
import CellInput from '../ui/CellInput.vue'
import ParameterLayout from '../ui/ParameterLayout.vue'
import Section from '../ui/Section.vue'
import SheetField from '../ui/SheetField.vue'
import ViewNoteSections from './ViewNoteSections.vue'
import ViewParameters from './ViewParameters.vue'
import { readCell, parameterText } from './parameter-value'
import ViewProfile from './ViewProfile.vue'
import ViewSkillGrid from './ViewSkillGrid.vue'
import ViewTable from './ViewTable.vue'
import { tableRendererKey } from './table-renderer'
import { useSystemText } from '../i18n'

const systemText = useSystemText()

const props = defineProps<{ node: ViewNode; data: SheetData; readonly: boolean; compact?: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
const resolveTable = inject(tableRendererKey, () => undefined)
const customTable = computed(() =>
  props.node.type === 'table' && props.node.presentation === 'sheet' ? resolveTable(props.node) : undefined,
)
const radioGroup = useId()
const field = computed(() => 'key' in props.node ? dataValue(props.node.key) : null)
const rows = computed<TableRow[]>(() => Array.isArray(field.value) ? field.value : [])
const tableNode = computed(() => {
  const node = props.node
  if (node.type !== 'table' || props.readonly ||
      !(node.columns.some(c => c.suggestionsFrom) || node.detailColumns?.some(c => c.suggestionsFrom))) return node
  function withSuggestions(column: Column) {
    if (!column.suggestionsFrom) return column
    const suggestions = new Set<string>()
    for (const path of column.suggestionsFrom) {
      const [key, field] = path.split('.')
      const source = dataValue(key)
      const values = Array.isArray(source) ? source.map(row => row[field]) : [source]
      for (const value of values) {
        if (typeof value === 'string' && value.trim()) suggestions.add(value.trim())
      }
    }
    for (const value of column.suggestions ?? []) suggestions.add(value)
    return { ...column, suggestions: [...suggestions] }
  }
  return { ...node, columns: node.columns.map(withSuggestions), detailColumns: node.detailColumns?.map(withSuggestions) }
})
const value = computed<Cell>(() => Array.isArray(field.value) ? null : field.value)
function dataValue(key: string): SheetData[string] {
  const entry = props.data[key]
  return Object.hasOwn(props.data, key) ? entry : null
}
function parameterValue(key: string) {
  return readCell(props.data, key)
}

function displayParameter(item: ParameterField) {
  return parameterText(props.data, item)
}

const sectionTitle = computed(() => {
  const node = props.node
  if (node.type !== 'section') return ''
  const title = systemText(node.title, node.title)
  if (!props.readonly) return title
  const summary = node.children.flatMap(child =>
    child.type === 'parameters' && child.inSectionTitle
      ? child.fields.map(item => `${item.shortLabel ?? item.label} ${displayParameter(item)}`)
      : [],
  )
  return summary.length ? `${title}（${summary.join('、')}）` : title
})
const sectionChildren = computed(() => props.node.type === 'section'
  ? props.node.children.filter(child => !props.readonly || child.type !== 'parameters' || !child.inSectionTitle)
  : [])

function rowLabel(label: string, key?: string) {
  const value = key ? parameterValue(key) : null
  return typeof value === 'string' && value.trim() ? `${label}（${value.trim()}）` : label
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
      :readonly="readonly" @change="(key, next) => emit('change', key, next)">
      <template v-if="$slots.images" #images><slot name="images" /></template>
    </ViewBlock>
  </ParameterLayout>
  <ViewProfile v-else-if="node.type === 'profile'" :title="node.title">
    <ViewBlock v-for="(child, index) in node.children" :key="index" :node="child" :data="data"
      :readonly="readonly" @change="(key, next) => emit('change', key, next)" />
  </ViewProfile>
  <ViewParameters v-else-if="node.type === 'parameters'" :node="node" :data="data" :readonly="readonly"
    @change="(key, next) => emit('change', key, next)" />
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
        :value="parameterValue(node.selection.key)" :select-options="node.selection.selectOptions" :suggestions="node.selection.suggestions"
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
        <CellInput v-else-if="!readonly && !item.readonly && (!item.editableWhen || parameterValue(item.editableWhen.key) === item.editableWhen.value)" compact class="field-row-input" :kind="item.input" :label="item.label"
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
  <component v-else-if="node.type === 'section'" :is="node.imageGallery && $slots.images ? ParameterLayout : 'div'"
    :class="{ contents: !node.imageGallery || !$slots.images }">
    <template #default>
      <Section :title="sectionTitle" :help="node.help" :collapsible="node.collapsible" :collapsed="compact && node.collapseInCompact" :density="node.density">
        <ViewBlock v-for="(child, index) in sectionChildren" :key="index" :node="child" :data="data"
          :readonly="readonly" :compact="compact" @change="(key, next) => emit('change', key, next)">
          <template v-if="$slots.images && !node.imageGallery" #images><slot name="images" /></template>
        </ViewBlock>
      </Section>
    </template>
    <template v-if="node.imageGallery && $slots.images" #aside><slot name="images" /></template>
  </component>
  <section v-else-if="'children' in node" :class="node.type === 'row' ? 'flex flex-wrap gap-3 [&>*]:min-w-36 [&>*]:flex-1' : 'grid gap-3'">
    <ViewBlock v-for="(child, index) in node.children" :key="index" :node="child" :data="data"
      :readonly="readonly" :compact="compact" @change="(key, next) => emit('change', key, next)">
      <template v-if="$slots.images" #images><slot name="images" /></template>
    </ViewBlock>
  </section>
  <SheetField v-else-if="node.type === 'field'" :label="node.label" :kind="node.input" :value="value"
    :readonly="readonly" @change="editField" />
  <template v-else-if="node.type === 'table' && readonly && compact && node.compactView === 'hide'" />
  <component v-else-if="node.type === 'table' && node.presentation === 'sheet'" :is="customTable ?? ViewTable" :key="node.key"
    v-bind:totals-only="readonly && compact && node.compactView === 'totals'"
    :node="tableNode" v-bind="customTable || node.subtotals?.includeTable ? { data } : {}" :rows="rows" :readonly="readonly" @change="emit('change', node.key, $event)" />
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
