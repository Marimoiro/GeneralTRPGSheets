<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import ConfirmDialog from './ConfirmDialog.vue'
import SheetButton from './SheetButton.vue'

const props = defineProps<{
  formats: readonly { id: string; label: string; suffix: string; exportNote?: string; exportAction?: string }[]
  error: string
  maxBytes: number
  exportText?: string
  exporting?: boolean
}>()
const emit = defineEmits<{ submit: [json: string, format: string]; download: [format: string]; input: [] }>()
const mode = ref<'import' | 'export'>('import')
const selected = ref('')
const selectedFormat = computed(() => props.formats.find(format => format.id === selected.value))
const sourceId = useId()
const dialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('dialog')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const source = ref('')
const filename = ref('')
const fileError = ref('')
const reading = ref(false)
let readId = 0

function open(direction: 'import' | 'export') {
  readId++
  mode.value = direction
  selected.value = props.formats[0]?.id ?? ''
  source.value = ''
  filename.value = ''
  fileError.value = ''
  reading.value = false
  dialog.value?.open()
}

function confirm() {
  const format = selectedFormat.value
  if (!format) return
  if (mode.value === 'import') emit('submit', source.value, format.id)
  else emit('download', format.id)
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
  if (file.size > props.maxBytes) {
    fileError.value = `読み込める JSON は ${props.maxBytes / 1024 ** 2} MiB までです。`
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
  <ConfirmDialog ref="dialog" :title="mode === 'import' ? 'シートをインポート' : 'シートをエクスポート'"
    :confirm-label="mode === 'import' ? '下書きに読み込む' : selectedFormat?.exportAction ?? 'ダウンロード'" neutral
    :confirm-disabled="!selected || exporting || mode === 'import' && (reading || Boolean(fileError) || !source.trim())" keep-open-on-confirm
    :message="mode === 'import' ? '読み込むと編集中の内容を置き換えます。保存するかページを移動すると反映されます。' : undefined"
    @confirm="confirm">
    <fieldset class="transfer-formats">
      <legend>シート形式</legend>
      <label v-for="format in formats" :key="format.id">
        <input v-model="selected" type="radio" :name="sourceId + '-format'" :value="format.id" :disabled="exporting" @change="emit('input')" />
        {{ format.label }}
        <small>{{ format.suffix }}</small>
      </label>
    </fieldset>
    <p v-if="mode === 'export' && selectedFormat?.exportNote" class="import-note">
      {{ selectedFormat.exportNote }}
    </p>
    <div v-if="mode === 'export' && exportText" class="import-area">
      <label :for="sourceId">コピー用のJSON</label>
      <textarea :id="sourceId" :value="exportText" rows="4" readonly @focus="($event.target as HTMLTextAreaElement).select()" />
    </div>
    <div v-if="mode === 'import'" class="import-area" @dragover.prevent @drop.prevent="drop">
      <div class="import-file">
        <SheetButton label="ファイルを選ぶ" @click="fileInput?.click()" />
        <span>{{ reading ? '読み込み中…' : filename || 'ここにJSONファイルをドロップ' }}</span>
        <input ref="fileInput" type="file" hidden accept=".json,.txt,application/json,text/plain" @change="selectFile" />
      </div>
      <label :for="sourceId">JSONを貼り付け</label>
      <textarea :id="sourceId" :value="source" rows="4" spellcheck="false" @input="setText(($event.target as HTMLTextAreaElement).value)" />
    </div>
    <p v-if="fileError || error" class="import-error" role="alert">{{ fileError || error }}</p>
  </ConfirmDialog>
</template>

<style scoped>
.transfer-formats { display: grid; gap: 0.25rem; font-size: 0.875rem; }
.transfer-formats label { display: flex; align-items: center; gap: 0.5rem; border: 1px solid var(--sheet-border); padding: 0.375rem; }
.transfer-formats label:has(:checked) { background: var(--sheet-heading); }
.transfer-formats small { margin-inline-start: auto; }
.import-note { margin-block-start: 0.5rem; }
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
