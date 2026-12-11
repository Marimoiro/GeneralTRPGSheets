<script lang="ts">
const restoredDrafts = new WeakMap<object, Promise<void>>()
</script>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { SheetView, createValidator, type Blueprint, type Sheet, type SheetData } from '@general-trpg-sheets/sheet-kit'
import { updateDx3rdSheetData, withDx3rdSheetData } from '@general-trpg-sheets/sheet-kit/systems'
import { browserSheetRepository } from './browserSheetRepository'
import { checkSheet, maxSheetFileBytes, parseSheetFile, serializeSheetFile } from './sheetFile'

const props = withDefaults(defineProps<{
  blueprint: Blueprint
  sheet: Sheet
  sheetId: string
  legacySystemDraft?: boolean
  initialMode?: 'edit' | 'display'
}>(), {
  initialMode: 'edit',
})
const mode = ref(props.initialMode)
const validate = createValidator(props.blueprint)
const validators = new Map([[props.blueprint.id, validate]])
const problems = computed(() => validate(props.sheet))
const viewData = computed(() => props.blueprint.id === 'dx3rd' ? withDx3rdSheetData(props.sheet.data) : props.sheet.data)
const repository = browserSheetRepository(props.blueprint.id, props.blueprint.version, props.sheetId, props.legacySystemDraft)
const status = ref('')
const restoring = ref(true)
const busy = ref(false)
const fileInput = ref<HTMLInputElement>()
let active = true
onUnmounted(() => { active = false })

async function restore() {
  const sheet = props.sheet
  let pending = restoredDrafts.get(sheet)
  if (!pending) {
    pending = repository.load().then(saved => {
      if (saved !== null) sheet.data = checkSheet(saved, validators).data
    })
    restoredDrafts.set(sheet, pending)
  }
  try {
    await pending
  } catch {
    status.value = 'ブラウザ保存を読み込めませんでした。JSON ファイルは利用できます。'
  } finally {
    restoring.value = false
  }
}

async function save() {
  if (restoring.value || busy.value || problems.value.length) return
  busy.value = true
  try {
    await repository.save(props.sheet)
    status.value = '保存しました'
  } catch {
    status.value = '保存できませんでした。JSON 書き出しをお試しください。'
  } finally { busy.value = false }
}

function downloadJSON() {
  if (restoring.value || busy.value || problems.value.length) return
  const blob = new Blob([serializeSheetFile(props.sheet)], { type: 'application/json' })
  if (blob.size > maxSheetFileBytes) {
    status.value = 'JSON に書き出せるサイズは 2 MiB までです。'
    return
  }
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = props.sheetId + '.sheet.json'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function importJSON(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || restoring.value || busy.value) return
  busy.value = true
  try {
    if (file.size > maxSheetFileBytes) throw new Error('読み込める JSON は 2 MiB までです。')
    const raw = await file.text()
    if (!active) return
    const incoming = parseSheetFile(raw, validators)
    if (serializeSheetFile(props.sheet) !== serializeSheetFile(incoming) &&
        !window.confirm('このシートを JSON の内容で置き換えますか？ 保存済みの内容は変わりません。')) return
    props.sheet.data = incoming.data
    status.value = 'JSON を読み込みました。残すには「保存」を押してください。'
  } catch (cause) {
    status.value = cause instanceof Error ? cause.message : 'ファイルを読み込めませんでした。'
  } finally { busy.value = false }
}

void restore()

function update(key: string, value: SheetData[string]) {
  status.value = ''
  if (props.blueprint.id === 'dx3rd') {
    updateDx3rdSheetData(props.sheet.data, key, value)
  } else {
    props.sheet.data[key] = value
  }
}
</script>

<template>
  <Teleport defer to="#sheet-toolbar">
    <div class="sheet-toolbar" role="group" aria-label="シート操作">
      <button type="button" :disabled="restoring || busy || problems.length > 0" @click="save">保存</button>
      <button type="button" :disabled="restoring || busy || problems.length > 0" @click="downloadJSON">JSON書き出し</button>
      <button type="button" :disabled="restoring || busy" @click="fileInput?.click()">JSON読み込み</button>
      <input ref="fileInput" type="file" hidden accept=".json,application/json" @change="importJSON" />
      <div class="sheet-mode" role="group" aria-label="編集・表示">
        <button v-for="tab in (['edit', 'display'] as const)" :key="tab" type="button"
          :aria-pressed="mode === tab" @click="mode = tab">{{ tab === 'edit' ? '編集' : '表示' }}</button>
      </div>
      <span role="status" class="sheet-toolbar-status">{{ status }}</span>
    </div>
  </Teleport>
  <ul v-if="problems.length" class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm" aria-label="スキーマエラー">
    <li v-for="problem in problems" :key="problem">{{ problem }}</li>
  </ul>
  <SheetView v-if="!restoring" :nodes="mode === 'edit' ? blueprint.editView : blueprint.displayView" :data="viewData"
    :readonly="mode === 'display'" @change="update" />
</template>

<style scoped>
.sheet-toolbar {
  --toolbar-divider: var(--sheet-divider, #cbd5e1);
  --toolbar-selected: var(--sheet-heading, #dbeafe);
  display: flex;
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
  flex-wrap: wrap;
  padding: 0.25rem 0.5rem;
  color: var(--sheet-foreground, #0f172a);
}
.sheet-mode {
  display: flex;
  flex: none;
  gap: 0.125rem;
  padding-inline: 0.375rem;
  border-inline-start: 1px solid var(--toolbar-divider);
}
.sheet-toolbar button {
  flex: none;
  border: 1px solid transparent;
  border-radius: 0.1875rem;
  padding: 0.25rem 0.625rem;
  font-size: 0.875rem;
  white-space: nowrap;
}
.sheet-toolbar button:not(:disabled):hover {
  background: color-mix(in srgb, var(--toolbar-selected) 50%, transparent);
}
.sheet-toolbar button[aria-pressed="true"],
.sheet-toolbar button[aria-pressed="true"]:hover {
  border-color: var(--sheet-border, #93c5fd);
  background: var(--toolbar-selected);
  font-weight: 650;
}
.sheet-toolbar button:disabled { opacity: 0.5; }
.sheet-toolbar-status { margin-inline-start: auto; font-size: 0.75rem; }
.sheet-toolbar button:focus-visible { outline: 2px solid var(--sheet-focus, #2563eb); outline-offset: -2px; }
</style>
