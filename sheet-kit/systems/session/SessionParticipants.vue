<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, useId } from 'vue'
import type { SheetData, TableRow } from '../../common/core/contracts'
import { useSystemText } from '../../common/i18n'
import SessionDetails from './SessionDetails.vue'
import { useSheetRuntime } from '../../common/runtime'
import Section from '../../common/ui/Section.vue'
import SheetButton from '../../common/ui/SheetButton.vue'

const props = defineProps<{ rows: TableRow[]; data: SheetData; editing: boolean }>()
const emit = defineEmits<{ change: [rows: TableRow[]]; detail: [key: string, value: SheetData[string]] }>()
const t = useSystemText()
const { resolveParticipant } = useSheetRuntime()
const helpId = useId()
const requests = new Map<string, AbortController>()
const feedback = reactive(new Map<string, string>())
let active = true
onBeforeUnmount(() => {
  active = false
  requests.forEach(controller => controller.abort())
})

const fields = computed(() => [
  { key: 'url', label: t('url', 'シートURL') },
  { key: 'characterName', label: t('character', 'キャラクター名') },
  { key: 'playerName', label: t('player', 'プレイヤー名') },
] as const)
const lookupError = () => t('lookupError', '名前を取得できません。手入力できます。')

function webLink(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) return
  try {
    const url = new URL(value, window.location.origin)
    if (/^https?:$/.test(url.protocol) && !url.username && !url.password &&
      (/^https?:\/\//i.test(value.trim()) || /^\/(?!\/)/.test(value.trim()) && url.origin === window.location.origin)) return url.href
  } catch { /* Keep the entered value available for correction. */ }
}

function lookupLink(value: unknown) {
  const url = webLink(value)
  return url && new URL(url).origin === window.location.origin ? url : undefined
}

function update(id: string, changes: TableRow) {
  emit('change', props.rows.map(row => row.id === id ? { ...row, ...changes } : row))
}

function add() {
  emit('change', [...props.rows, participant('')])
}

function participant(url: string) {
  return { id: crypto.randomUUID(), url, characterName: '', playerName: '' }
}

function stop(id: string) {
  requests.get(id)?.abort()
  requests.delete(id)
  feedback.delete(id)
}

function remove(id: string) {
  stop(id)
  emit('change', props.rows.filter(row => row.id !== id))
}

function change(id: string, key: string, value: string) {
  if (key === 'url') stop(id)
  update(id, { [key]: value })
}

async function pasteLinks(id: string, event: ClipboardEvent) {
  const links = (event.clipboardData?.getData('text/plain') ?? '').trim().split(/\s+/)
  if (!links.every(link => webLink(link))) return
  const index = props.rows.findIndex(row => row.id === id)
  if (index < 0) return
  event.preventDefault()
  stop(id)
  const inserted = links.slice(1).map(participant)
  emit('change', [
    ...props.rows.slice(0, index),
    { ...props.rows[index], url: links[0] },
    ...inserted,
    ...props.rows.slice(index + 1),
  ])
  await nextTick()
  await refresh(id, links[0])
  for (const row of inserted) {
    await nextTick()
    if (!props.rows.some(item => item.id === row.id && item.url === row.url)) continue
    await refresh(row.id, row.url)
  }
}

async function refresh(id: string, value: string, explicit = false) {
  const url = lookupLink(value)
  if (!active || !url || !resolveParticipant || !props.editing) return
  stop(id)
  const controller = new AbortController()
  requests.set(id, controller)
  feedback.set(id, t('loading', '取得中…'))
  const previous = props.rows.find(row => row.id === id)
  try {
    const names = await resolveParticipant(url, controller.signal)
    if (controller.signal.aborted) return
    const current = props.rows.find(row => row.id === id && row.url === value)
    if (!current) return
    if (!names) {
      feedback.set(id, explicit ? lookupError() : '')
      return
    }
    const changes: TableRow = {}
    for (const key of ['characterName', 'playerName'] as const) {
      if (current[key] === previous?.[key]) changes[key] = names[key]
    }
    update(id, changes)
    feedback.set(id, t('loaded', '取得しました'))
  } catch {
    if (!controller.signal.aborted) feedback.set(id, lookupError())
  } finally {
    if (requests.get(id) === controller) requests.delete(id)
  }
}
</script>

<template>
  <SessionDetails :data="data" :editing="editing" @change="(key, value) => emit('detail', key, value)" />
  <Section :title="t('participants', '参加者')" density="compact">
    <p v-if="editing" :id="helpId" class="session-help">
      {{ resolveParticipant ? t('paste', 'シートURLを貼ると、Libシートから名前を取得できます。') : t('manual', 'シートURLと名前を入力できます。') }}
      {{ t('editable', '名前は手入力でも編集できます。') }}
    </p>
    <p v-if="!rows.length && !editing">{{ t('empty', '参加者は登録されていません。') }}</p>
    <div v-if="rows.length" class="session-table-wrap" role="region" :aria-label="t('participants', '参加者一覧')" tabindex="0">
      <table class="session-table">
        <thead><tr>
          <th v-for="field in fields" :key="field.key" scope="col">{{ field.label }}</th>
          <th v-if="editing" scope="col">{{ t('actions', '操作') }}</th>
        </tr></thead>
        <tbody><tr v-for="(row, index) in rows" :key="String(row.id)">
          <td v-for="field in fields" :key="field.key">
            <template v-if="editing">
              <input type="text" :value="row[field.key] ?? ''" :aria-label="field.label + ' ' + (index + 1)"
                :aria-describedby="field.key === 'url' ? helpId : undefined"
                @input="change(String(row.id), field.key, ($event.target as HTMLInputElement).value)"
                @paste="field.key === 'url' && pasteLinks(String(row.id), $event)"
                @change="field.key === 'url' && refresh(String(row.id), ($event.target as HTMLInputElement).value)" />
              <small v-if="field.key === 'url'" role="status">{{ feedback.get(String(row.id)) }}</small>
            </template>
            <a v-else-if="field.key === 'url' && webLink(row.url)" :href="webLink(row.url)" target="_blank" rel="noopener noreferrer">{{ t('open', 'シートを開く') }}</a>
            <template v-else>{{ field.key === 'url' ? '—' : row[field.key] || '—' }}</template>
          </td>
          <td v-if="editing" class="session-actions">
            <SheetButton v-if="resolveParticipant && lookupLink(row.url)" :label="t('refresh', '更新')"
              :aria-label="t('refreshName', '名前を更新') + ' ' + (index + 1)" @click="refresh(String(row.id), String(row.url), true)" />
            <SheetButton :label="t('remove', '削除')" :aria-label="t('removePerson', '参加者を削除') + ' ' + (index + 1)" @click="remove(String(row.id))" />
          </td>
        </tr></tbody>
      </table>
    </div>
    <div v-if="editing"><SheetButton :label="t('add', '参加者を追加')" @click="add" /></div>
  </Section>
</template>

<style scoped>
.session-help { font-size: .875rem; }
.session-table-wrap { overflow: auto; }
.session-table { width: 100%; border-collapse: collapse; font-size: .875rem; }
.session-table :is(th, td) { border: 1px solid var(--sheet-border); padding: .375rem; text-align: start; vertical-align: top; }
.session-table th { background: var(--sheet-heading); }
.session-table input { width: 100%; min-width: 8rem; border: 1px solid var(--sheet-border); border-radius: .1875rem; padding: .25rem; }
.session-table td:first-child input { min-width: 13rem; }
.session-table a { text-decoration: underline; }
.session-actions { white-space: nowrap; }
.session-actions > * + * { margin-inline-start: .25rem; }
</style>
