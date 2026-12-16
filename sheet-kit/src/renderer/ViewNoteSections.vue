<script setup lang="ts">
import { nextTick, useId } from 'vue'
import { QBtn, QInput } from 'quasar'
import type { TableRow } from '../core/contracts'
import Section from '../ui/Section.vue'

const props = defineProps<{ rows: readonly TableRow[]; readonly: boolean }>()
const emit = defineEmits<{ change: [rows: TableRow[]] }>()
const titleId = useId()

function change(index: number, field: 'title' | 'text', value: string) {
  emit('change', props.rows.map((row, i) => i === index ? { ...row, [field]: value } : row))
}

async function add() {
  const index = props.rows.length
  emit('change', [...props.rows, { title: 'メモ', text: '' }])
  await nextTick()
  const input = document.getElementById(`${titleId}-${index}`)
  if (input instanceof HTMLInputElement) {
    input.focus()
    input.select()
  }
}
</script>

<template>
  <div class="note-sections">
    <Section v-for="(row, index) in rows" :key="index" density="compact"
      :title="String(row.title ?? '').trim() || 'メモ'">
      <template v-if="!readonly" #heading>
        <input :id="`${titleId}-${index}`" class="note-title" type="text"
          :aria-label="`メモ ${index + 1} のタイトル`" placeholder="メモ" :value="row.title ?? ''"
          @input="change(index, 'title', ($event.target as HTMLInputElement).value)" />
      </template>
      <p v-if="readonly" class="note-text">{{ row.text }}</p>
      <QInput v-else class="note-field" dense borderless autogrow type="textarea" :rows="1"
        :aria-label="`メモ ${index + 1} の本文`" :model-value="String(row.text ?? '')"
        @update:model-value="change(index, 'text', String($event ?? ''))" />
    </Section>
    <QBtn v-if="!readonly" class="note-add" dense outline no-caps label="＋ メモを追加" @click="add" />
    <p v-else-if="!rows.length" class="note-text">メモなし</p>
  </div>
</template>

<style scoped>
.note-sections { display: grid; min-width: 0; gap: 0.5rem; }
.note-title {
  display: block;
  width: 100%;
  min-height: 1.5rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
}
.note-field :deep(textarea) { color: var(--sheet-foreground, #0f172a); }
.note-title:focus-visible, .note-field :deep(textarea:focus-visible) {
  outline: 2px solid var(--sheet-focus, #2563eb);
  outline-offset: -2px;
}
.note-text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.note-add { justify-self: start; min-height: 1.5rem; padding-inline: 0.375rem; }
</style>
