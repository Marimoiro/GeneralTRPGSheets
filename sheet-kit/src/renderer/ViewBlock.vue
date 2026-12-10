<script setup lang="ts">
import { computed } from 'vue'
import type { Cell, Column, SheetData, TableRow, ViewNode } from '../core/contracts'
import CellInput from '../ui/CellInput.vue'
import Parameter from '../ui/Parameter.vue'
import ParameterBox from '../ui/ParameterBox.vue'
import ParameterLayout from '../ui/ParameterLayout.vue'
import ViewProfile from './ViewProfile.vue'
import ViewTable from './ViewTable.vue'

const props = defineProps<{ node: ViewNode; data: SheetData; readonly: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
const field = computed(() => 'key' in props.node && Object.hasOwn(props.data, props.node.key) ? props.data[props.node.key] : null)
const rows = computed<TableRow[]>(() => Array.isArray(field.value) ? field.value : [])
const value = computed<Cell>(() => Array.isArray(field.value) ? null : field.value)
function parameterValue(key: string): Cell {
  const entry = Object.hasOwn(props.data, key) ? props.data[key] : null
  return Array.isArray(entry) ? null : entry
}
function displayParameter(key: string, unit = '') {
  const entry = parameterValue(key)
  return entry === null || entry === '' ? '—' : `${entry}${unit}`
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
  <ParameterBox v-else-if="node.type === 'parameters'" :title="node.title">
    <Parameter v-for="item in node.fields" :key="item.key" :title="item.label" :col-span="item.colSpan">
      <CellInput v-if="!readonly" compact :kind="item.input" :label="item.label"
        :value="parameterValue(item.key)" @change="emit('change', item.key, $event)" />
      <template v-else>{{ displayParameter(item.key, item.unit) }}</template>
    </Parameter>
  </ParameterBox>
  <section v-else-if="'children' in node" :class="node.type === 'section' ? 'grid gap-3 rounded-xl border border-slate-200 bg-white p-4' : node.type === 'row' ? 'flex flex-wrap gap-3 [&>*]:min-w-36 [&>*]:flex-1' : 'grid gap-3'">
    <h2 v-if="node.type === 'section'" class="text-lg font-semibold">{{ node.title }}</h2>
    <ViewBlock v-for="(child, index) in node.children" :key="index" :node="child" :data="data"
      :readonly="readonly" @change="(key, next) => emit('change', key, next)" />
  </section>
  <div v-else-if="node.type === 'field'" class="grid gap-1">
    <label v-if="!readonly" class="grid gap-1 text-sm font-medium">
      {{ node.label }}
      <CellInput :kind="node.input" :label="node.label" :value="value" @change="editField" />
    </label>
    <dl v-else>
      <dt class="text-sm text-slate-600">{{ node.label }}</dt>
      <dd class="whitespace-pre-wrap wrap-break-word font-medium">{{ value === '' || value === null ? '未入力' : value }}</dd>
    </dl>
  </div>
  <ViewTable v-else-if="node.type === 'table' && node.presentation === 'sheet'" :key="node.key"
    :node="node" :rows="rows" :readonly="readonly" @change="emit('change', node.key, $event)" />
  <div v-else-if="node.type === 'table'" class="grid min-w-0 gap-2">
    <div class="flex items-center justify-between gap-2">
      <h3 class="font-semibold">{{ node.label }}</h3>
      <button v-if="!readonly" type="button" class="rounded-lg border border-slate-300 px-3 py-1" @click="add">行を追加</button>
    </div>
    <p v-if="!rows.length" class="text-sm text-slate-600">項目なし</p>
    <div v-else class="overflow-x-auto">
      <table class="w-full text-left">
        <thead><tr class="border-b border-slate-200"><th v-for="column in node.columns" :key="column.key" class="p-2">{{ column.label }}</th><th v-if="!readonly" class="sr-only">操作</th></tr></thead>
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
