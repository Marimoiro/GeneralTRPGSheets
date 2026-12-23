<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { ConfirmDialog, SheetButton } from '@general-trpg-sheets/sheet-kit'
import { maxSheetFileBytes, maxSheetFileMiB } from '../sheetFile'

defineProps<{ dx3rd: boolean; error: string }>()
const emit = defineEmits<{ submit: [json: string]; input: [] }>()
const dialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('dialog')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const source = ref('')
const filename = ref('')
const fileError = ref('')
const reading = ref(false)
let readId = 0

function open() {
  readId++
  source.value = ''
  filename.value = ''
  fileError.value = ''
  reading.value = false
  dialog.value?.open()
}

async function readFiles(files?: FileList | null) {
  if (!files?.length) return
  emit('input')
  const request = ++readId
  reading.value = false
  fileError.value = ''
  if (files.length !== 1) {
    fileError.value = 'JSON ファイルを1つ選んでください。'
    return
  }
  const file = files[0]
  if (file.size > maxSheetFileBytes) {
    fileError.value = `読み込める JSON は ${maxSheetFileMiB} MiB までです。`
    return
  }
  reading.value = true
  try {
    const raw = await file.text()
    if (request === readId) {
      source.value = raw
      filename.value = file.name
    }
  } catch {
    if (request === readId) fileError.value = 'ファイルを読み込めませんでした。'
  } finally {
    if (request === readId) reading.value = false
  }
}

function selectFile(event: Event) {
  const input = event.target as HTMLInputElement
  void readFiles(input.files)
  input.value = ''
}

function setText(value: string) {
  readId++
  reading.value = false
  source.value = value
  filename.value = ''
  fileError.value = ''
  emit('input')
}

function drop(event: DragEvent) {
  const transfer = event.dataTransfer
  if (transfer?.files.length) {
    void readFiles(transfer.files)
    return
  }
  const raw = transfer?.getData('text/plain')
  if (raw) setText(raw)
}

defineExpose({ open, close: () => dialog.value?.close() })
</script>

<template>
  <ConfirmDialog ref="dialog" title="JSON読み込み" confirm-label="下書きに読み込む"
    :confirm-disabled="reading || Boolean(fileError) || !source.trim()" keep-open-on-confirm
    message="読み込むと編集中の内容を置き換えます。保存済みの内容は「保存」を押すまで変わりません。"
    @confirm="emit('submit', source)">
    <div class="import-area" @dragover.prevent @drop.prevent="drop">
      <label for="sheet-import-json">{{ dx3rd ? 'ゆとシートまたはこのアプリのJSON' : 'このアプリのJSON' }}</label>
      <textarea id="sheet-import-json" :value="source" rows="6" spellcheck="false" @input="setText(($event.target as HTMLTextAreaElement).value)" />
      <div class="import-file">
        <SheetButton label="ファイルを選ぶ" @click="fileInput?.click()" />
        <span>{{ reading ? '読み込み中…' : filename || 'ここにファイルをドロップできます' }}</span>
        <input ref="fileInput" type="file" hidden accept=".json,.txt,application/json,text/plain" @change="selectFile" />
      </div>
    </div>
    <p v-if="fileError || error" class="import-error" role="alert">{{ fileError || error }}</p>
  </ConfirmDialog>
</template>

<style scoped>
.import-area { display: grid; gap: 0.375rem; margin-top: 0.75rem; font-size: 0.875rem; }
.import-area textarea {
  width: 100%;
  padding: 0.375rem;
  border: 1px solid var(--sheet-border, #cbd5e1);
  border-radius: 0.25rem;
  background: var(--sheet-surface, white);
  color: inherit;
  font-family: ui-monospace, monospace;
  overflow-wrap: anywhere;
}
.import-area textarea:focus-visible { outline: 2px solid var(--sheet-focus, #2563eb); }
.import-file { display: flex; align-items: center; flex-wrap: wrap; gap: 0.375rem; overflow-wrap: anywhere; }
.import-error { margin-top: 0.5rem; color: light-dark(#b91c1c, #fca5a5); }
</style>
