<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { SheetView, createValidator, type Blueprint, type Sheet, type SheetData } from '@general-trpg-sheets/sheet-kit'
import { systems } from '@general-trpg-sheets/sheet-kit/systems'

import { browserSheetRepository } from './browserSheetRepository'
import { checkSheet, maxSheetFileBytes, parseSheetFile, serializeSheetFile } from './sheetFile'

function initial(blueprint: Blueprint): Sheet {
  return { systemId: blueprint.id, blueprintVersion: blueprint.version, data: structuredClone(blueprint.initialData) }
}
const selected = ref(systems[0].id)
const mode = ref<'edit' | 'display'>('edit')
const drafts = ref(Object.fromEntries(systems.map(system => [system.id, initial(system)])))
const validators = new Map(systems.map(system => [system.id, createValidator(system)]))
const blueprint = computed(() => systems.find(system => system.id === selected.value)!)
const sheet = computed(() => drafts.value[selected.value])
const problems = computed(() => validators.get(selected.value)!(sheet.value))

const message = ref('')
const error = ref(false)
const busy = ref(true)

function feedback(text: string, failed = false) {
  message.value = text
  error.value = failed
}

onMounted(async () => {
  const results = await Promise.allSettled(systems.map(async system => {
    const saved = await browserSheetRepository(system.id, system.version).load()
    if (saved) drafts.value[system.id] = checkSheet(saved, validators)
  }))
  if (results.some(result => result.status === 'rejected')) {
    feedback('ブラウザ保存を読み込めませんでした。JSON ファイルは利用できます。', true)
  }
  busy.value = false
})

async function saveInBrowser() {
  if (busy.value || problems.value.length) return
  const current = sheet.value
  busy.value = true
  try {
    await browserSheetRepository(current.systemId, current.blueprintVersion).save(current)
    feedback('このブラウザに保存しました。')
  } catch {
    feedback('ブラウザに保存できませんでした。JSON 書き出しをお試しください。', true)
  } finally { busy.value = false }
}

function downloadJSON() {
  if (busy.value || problems.value.length) return
  const blob = new Blob([serializeSheetFile(sheet.value)], { type: 'application/json' })
  if (blob.size > maxSheetFileBytes) {
    feedback('JSON に書き出せるサイズは 2 MiB までです。', true)
    return
  }
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = sheet.value.systemId + '.sheet.json'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  feedback('JSON のダウンロードを開始しました。')
}

async function importJSON(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || busy.value) return
  busy.value = true
  try {
    if (file.size > maxSheetFileBytes) throw new Error('読み込める JSON は 2 MiB までです。')
    const incoming = parseSheetFile(await file.text(), validators)
    if (serializeSheetFile(drafts.value[incoming.systemId]) !== serializeSheetFile(incoming) &&
        !window.confirm('同じシステムの編集中のシートを、この JSON で置き換えますか？ ブラウザ保存済みの内容は変わりません。')) return
    drafts.value[incoming.systemId] = incoming
    selected.value = incoming.systemId
    feedback('JSON を読み込みました。残すには「ブラウザに保存」を押してください。')
  } catch (cause) {
    feedback(cause instanceof Error ? cause.message : 'ファイルを読み込めませんでした。', true)
  } finally { busy.value = false }
}

function update(key: string, value: SheetData[string]) {
  sheet.value.data = { ...sheet.value.data, [key]: value }
}
</script>

<template>
  <main class="mx-auto grid max-w-4xl gap-5 p-4 sm:p-8">
    <header class="grid gap-3 border-b border-slate-300 pb-4">
      <p class="text-sm font-medium text-indigo-700">ローカル開発</p>
      <h1 class="text-2xl font-bold">General TRPG Sheets</h1>
      <div class="flex flex-wrap items-end justify-between gap-3">
        <label class="grid gap-1 text-sm">
          システム
          <select v-model="selected" class="rounded-lg border border-slate-300 bg-white px-3 py-2">
            <option v-for="system in systems" :key="system.id" :value="system.id">{{ system.name }}</option>
          </select>
        </label>
        <div class="flex gap-2" aria-label="ビュー">
          <button v-for="tab in (['edit','display'] as const)" :key="tab" type="button"
            :aria-pressed="mode === tab" class="rounded-lg border px-4 py-2"
            :class="mode === tab ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-slate-300 bg-white'"
            @click="mode = tab">{{ tab === 'edit' ? '編集' : '表示' }}</button>
        </div>
      </div>
    </header>
    <ul v-if="problems.length" class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm" aria-label="スキーマエラー">
      <li v-for="problem in problems" :key="problem">{{ problem }}</li>
    </ul>
    <SheetView :nodes="mode === 'edit' ? blueprint.editView : blueprint.displayView" :data="sheet.data"
      v-if="!busy" :readonly="mode === 'display'" @change="update" />
    <div class="flex flex-wrap gap-2">
      <button type="button" :disabled="busy || problems.length > 0" class="rounded-lg bg-indigo-700 px-3 py-2 text-white disabled:opacity-50" @click="saveInBrowser">ブラウザに保存</button>
      <button type="button" :disabled="busy || problems.length > 0" class="rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:opacity-50" @click="downloadJSON">JSONを書き出す</button>
      <label class="grid gap-1 text-sm">
        JSONを読み込む
        <input type="file" :disabled="busy" accept=".json,application/json" class="max-w-full text-sm file:mr-2 file:rounded file:border file:border-slate-300 file:bg-white file:px-2 file:py-1" @change="importJSON" />
      </label>
    </div>
    <p v-if="message" role="status" :class="error ? 'text-red-800' : 'text-slate-700'">{{ message }}</p>
    <p class="text-sm text-slate-600">データはサーバーへ送信しません。ブラウザ保存はシステム・版ごとに1件です。別の端末で開くときは JSON を使ってください。</p>
  </main>
</template>
