<script setup lang="ts">
import { QInput } from 'quasar'
import { computed } from 'vue'
import type { Column, SheetData, TableRow, TableView } from '../core/contracts'
import Section from '../ui/Section.vue'
import ViewTable from './ViewTable.vue'

const props = defineProps<{ data: SheetData; readonly: boolean; columns?: readonly Column[] }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
const memos = [
  { key: 'notes', label: '設定メモ' },
  { key: 'historyNotes', label: '経歴メモ' },
]
const history = computed<TableView>(() => ({
  type: 'table', key: 'history', label: 'セッション履歴', compact: true, embedded: true,
  rowActionMenu: true, striped: true, addLabel: 'セッション履歴を追加',
  columns: [
    { key: 'date', label: '日付', input: 'text', width: '8rem', align: 'start' },
    { key: 'detail', label: 'セッション内容', input: 'text', width: '14rem', fill: true, align: 'start' },
    ...(props.columns ?? []),
  ],
}))

function createRows(defaults: TableRow) {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return [{ ...defaults, date: [now.getFullYear(), month, day].join('-') }]
}

</script>

<template>
  <Section title="メモ・セッション履歴" density="compact" collapsible>
    <template v-for="{ key, label } in memos" :key="key">
      <div v-if="readonly">
        <strong>{{ label }}</strong>
        <p class="memo">{{ data[key] || '—' }}</p>
      </div>
      <QInput v-else class="sheet-q-field memo-input" dense outlined type="textarea" :rows="2"
        :label="label" :aria-label="label" :model-value="String(data[key] ?? '')"
        @update:model-value="emit('change', key, String($event ?? ''))" />
    </template>
    <ViewTable :node="history" :rows="Array.isArray(data.history) ? data.history : []"
      :readonly="readonly" :create-rows="createRows" @change="emit('change', 'history', $event)" />
  </Section>
</template>

<style scoped>
.memo { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; text-align: start; }
.memo-input :deep(textarea.q-field__native) { resize: vertical; overflow-y: auto; }
</style>
