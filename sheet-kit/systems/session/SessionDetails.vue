<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import ConfirmDialog from '../../common/ui/ConfirmDialog.vue'
import { QInput } from 'quasar'
import type { SheetData, TableRow } from '../../common/core/contracts'
import { useSystemText } from '../../common/i18n'
import Section from '../../common/ui/Section.vue'
import SheetButton from '../../common/ui/SheetButton.vue'

const props = defineProps<{ data: SheetData; editing: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
const t = useSystemText()
const dates = computed(() => Array.isArray(props.data.dates) ? props.data.dates : [])
const confirm = useTemplateRef<InstanceType<typeof ConfirmDialog>>('confirm')
let pending: TableRow | undefined
function remove() {
  emit('change', 'dates', dates.value.filter(item => item !== pending))
  pending = undefined
}
function requestRemoval(row: TableRow) {
  pending = row
  if (row.date || row.memo) confirm.value?.open()
  else remove()
}
function update(row: TableRow, changes: TableRow) {
  emit('change', 'dates', dates.value.map(item => item === row ? { ...item, ...changes } : item))
}
function addDate() {
  emit('change', 'dates', [...dates.value, { id: crypto.randomUUID(), date: '', memo: '' }])
}
</script>

<template>
  <Section :title="t('details', 'セッション情報')" density="compact">
    <QInput v-if="editing" dense outlined :label="t('scenario', 'シナリオ名')" :model-value="String(data.scenarioName ?? '')"
      @update:model-value="emit('change', 'scenarioName', String($event ?? ''))" />
    <template v-else><strong>{{ t('scenario', 'シナリオ名') }}</strong><p>{{ data.scenarioName || '—' }}</p></template>
    <strong>{{ t('dates', '日付履歴') }}</strong>
    <div class="dates">
      <div v-for="(row, index) in dates" :key="String(row.id)" class="date">
        <template v-if="editing">
          <input type="date" max="9999-12-31" :value="row.date" :aria-label="t('date', '日付') + ' ' + (index + 1)"
            @change="update(row, { date: ($event.target as HTMLInputElement).value })" />
          <QInput dense outlined autogrow type="textarea" :label="t('memo', 'メモ')" :aria-label="t('memo', 'メモ') + ' ' + (index + 1)"
            :model-value="String(row.memo ?? '')" @update:model-value="update(row, { memo: String($event ?? '') })" />
          <SheetButton :label="t('remove', '削除')" :aria-label="t('removeDate', '日付を削除') + ' ' + (index + 1)"
            @click="requestRemoval(row)" />
        </template>
        <template v-else><time>{{ row.date || '—' }}</time><p>{{ row.memo || '—' }}</p></template>
      </div>
      <SheetButton v-if="editing" :label="t('addDate', '日付を追加')" @click="addDate" />
      <span v-else-if="!dates.length">—</span>
    </div>
    <ConfirmDialog ref="confirm" :title="t('confirmDate', 'この日付とメモを削除しますか？')"
      :cancel-label="t('cancel', 'キャンセル')" :confirm-label="t('remove', '削除')" @confirm="remove" />
  </Section>
</template>

<style scoped>
.dates { display: grid; gap: .5rem; }
.dates > .sheet-button { justify-self: start; }
.date { display: grid; grid-template-columns: 10rem minmax(0, 1fr) auto; align-items: start; gap: .5rem; }
@media (max-width: 36rem) {
  .date { grid-template-columns: minmax(0, 1fr) auto; }
  .date :is(.q-field, p) { grid-column: 1 / -1; grid-row: 2; }
}
.date input, time { border: 1px solid var(--sheet-border); border-radius: .25rem; padding: .25rem .5rem; font: inherit; }
strong, p, .dates { font-size: .875rem; }
p { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
