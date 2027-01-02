<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { QToggle } from 'quasar'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { ConfirmDialog, SheetContent, SheetProfileFields, SheetSaveConflictError, SheetTransferDialog, createValidator, useSheetRuntime, type Blueprint, type Sheet, type SheetImage, type SheetProfile } from '@general-trpg-sheets/sheet-kit'
import { parseSheetProfile } from '@general-trpg-sheets/sheet-kit/profile'
import { prepareSheet } from '@general-trpg-sheets/sheet-kit/systems'
import { rememberSheetEdit } from '../recentSheets'
import { checkSheet, downloadFileName, maxSheetFileBytes, maxSheetFileMiB, parseSheetFile, serializeSheetFile, sheetFileFormats } from '../sheetFile'
import SheetImageGallery from './SheetImageGallery.vue'
import SheetToolbar from './SheetToolbar.vue'
import { provideSystemText } from '@general-trpg-sheets/sheet-kit/i18n'

const props = defineProps<{
  blueprint: Blueprint
  sheet: Sheet
  sheetId: string
  editing: boolean
  canEdit: boolean
  newSheet?: boolean
  guest?: boolean
  backedUp?: boolean
  beforeSave?: (sheet: Sheet) => Promise<boolean>
}>()
const emit = defineEmits<{ created: [] }>()
provideSystemText(() => props.blueprint.id)
const validate = createValidator(props.blueprint)
const validators = new Map([[props.blueprint.id, validate]])
const problems = computed(() => validate(props.sheet))
const { storage } = useSheetRuntime()
const status = ref('')
const preview = ref(false)
const showInputs = computed(() => props.editing && !preview.value)
const compact = ref(false)
const hasCompactView = computed(() => props.blueprint.displayView.some(node => node.type === 'section' && node.collapseInCompact))
const busy = ref(false)
const readingImages = ref(false)
const saveError = ref('')
const saveErrorDialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('saveErrorDialog')
const transferDialog = useTemplateRef<InstanceType<typeof SheetTransferDialog>>('transferDialog')
const transferError = ref('')
const transferDirection = ref<'import' | 'export'>('import')
const formats = computed(() => sheetFileFormats(props.blueprint.id, transferDirection.value))
const exportText = ref('')
const copying = ref(false)
const draftSnapshot = computed(() => serializeSheetFile(props.sheet))
const initialSnapshot = draftSnapshot.value
const savedSnapshot = ref(props.newSheet ? undefined : initialSnapshot)
const saveState = computed(() => busy.value ? 'saving' :
  draftSnapshot.value === savedSnapshot.value ? 'saved' : 'unsaved')
const unsavedNewSheet = computed(() => props.newSheet && !savedSnapshot.value)

watch(() => unsavedNewSheet.value && !props.backedUp && draftSnapshot.value !== initialSnapshot, (dirty, _previous, onCleanup) => {
  if (!dirty) return
  const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true }
  window.addEventListener('beforeunload', warn)
  onCleanup(() => window.removeEventListener('beforeunload', warn))
})

async function save(snapshot = draftSnapshot.value) {
  if (!props.canEdit || !props.editing || busy.value || readingImages.value) return false
  const profile = parseSheetProfile(props.sheet.profile)
  if (!profile?.title) {
    status.value = profile === null ? 'タイトルとプレイヤー名の入力を確認してください。' : 'タイトルを入力してください。'
    return false
  }
  if (problems.value.length) {
    status.value = '入力エラーを修正してから保存してください。'
    return false
  }
  busy.value = true
  status.value = ''
  try {
    const snapshotSheet = JSON.parse(snapshot) as Sheet
    snapshotSheet.profile = profile
    if (props.beforeSave && !await props.beforeSave(snapshotSheet)) return false
    await storage.save({ systemId: props.blueprint.id, version: props.blueprint.version, id: props.sheetId }, snapshotSheet)
    rememberSheetEdit(props.blueprint.id, props.sheetId)
    savedSnapshot.value = snapshot
    if (props.newSheet && draftSnapshot.value === snapshot) emit('created')
    return true
  } catch (error) {
    saveError.value = error instanceof SheetSaveConflictError ? error.message
      : '時間をおいてもう一度お試しください。編集中の内容はJSONに書き出せます。'
    await nextTick()
    saveErrorDialog.value?.open()
    return false
  } finally { busy.value = false }
}

async function saveBeforeLeaving() {
  if (!props.editing) return true
  if (busy.value || readingImages.value) {
    status.value = '処理が完了してから移動してください。'
    return false
  }
  const snapshot = draftSnapshot.value
  if (unsavedNewSheet.value) {
    return props.backedUp || snapshot === initialSnapshot || window.confirm('未保存のシートを破棄しますか？')
  }
  if (snapshot === savedSnapshot.value) return true
  if (!await save(snapshot)) return false
  if (draftSnapshot.value === savedSnapshot.value) return true
  status.value = '保存中に変更されました。もう一度移動してください。'
  return false
}

onBeforeRouteLeave(saveBeforeLeaving)
onBeforeRouteUpdate((to, from) => to.path === from.path || saveBeforeLeaving())

function openTransfer(direction: 'import' | 'export') {
  if (copying.value) return
  transferDirection.value = direction
  transferError.value = ''
  exportText.value = ''
  transferDialog.value?.open(direction)
}

async function downloadSheet(formatId: string) {
  if (busy.value || copying.value || problems.value.length) return
  const format = formats.value.find(item => item.id === formatId)
  if (!format) return
  let output: string | Blob
  transferError.value = ''
  copying.value = true
  try {
    output = 'archive' in format ? await format.archive(props.sheet) : format.serialize(props.sheet)
  } catch (cause) {
    transferError.value = cause instanceof Error ? cause.message : 'シートを書き出せませんでした。'
    return
  } finally {
    copying.value = false
  }
  if ('exportAction' in format && format.exportAction && typeof output === 'string') {
    copying.value = true
    try {
      await navigator.clipboard.writeText(output)
      transferDialog.value?.close()
      status.value = 'コマをコピーしました'
    } catch {
      exportText.value = output
      transferError.value = '自動でコピーできませんでした。JSONを選択してコピーしてください。'
    } finally {
      copying.value = false
    }
    return
  }
  const blob = typeof output === 'string' ? new Blob([output], { type: 'application/json' }) : output
  if (typeof output === 'string' && blob.size > maxSheetFileBytes) {
    transferError.value = `JSON に書き出せるサイズは ${maxSheetFileMiB} MiB までです。`
    return
  }
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = downloadFileName(props.sheet, format.suffix)
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  transferDialog.value?.close()
}

function importJSON(raw: string, formatId: string) {
  if (!props.editing || busy.value) return
  const format = formats.value.find(item => item.id === formatId)
  if (!format) return
  transferError.value = ''
  try {
    const incoming = parseSheetFile(raw, validators, props.blueprint, format.id)
    prepareSheet(incoming, { editing: true })
    const checked = checkSheet(incoming, validators)
    if (props.guest && checked.images?.length) {
      transferError.value = '画像を含むシートはログイン後に読み込んでください。'
      return
    }
    props.sheet.data = checked.data
    if (checked.profile) props.sheet.profile = checked.profile
    props.sheet.images = checked.images
    preview.value = false
    transferDialog.value?.close()
    status.value = unsavedNewSheet.value ? 'JSONを読み込みました。保存ボタンでシートを作成できます。' : 'JSONを読み込みました。移動時に保存します。'
  } catch (cause) {
    transferError.value = cause instanceof Error ? cause.message : 'ファイルを読み込めませんでした。'
  }
}

function updateImages(images: SheetImage[]) {
  props.sheet.images = images.length ? images : undefined
  status.value = unsavedNewSheet.value ? '画像を変更しました。保存ボタンでシートを作成できます。' : '画像を変更しました。移動時に保存します。'
}

function updateProfile(field: keyof SheetProfile, value: string) {
  props.sheet.profile = { ...props.sheet.profile, [field]: value }
  status.value = ''
}

</script>

<template>
  <SheetToolbar :system-id="blueprint.id" :sheet-id="sheetId" :editing="editing" :guest="guest"
    :can-edit="canEdit" :new-sheet="newSheet" :preview="preview" @toggle-preview="preview = !preview"
    :busy="busy || readingImages" :invalid="problems.length > 0" :save-state="saveState" :status="status"
    @save="save" @download="openTransfer('export')" @import="openTransfer('import')" />
  <ConfirmDialog ref="saveErrorDialog" title="保存できませんでした" :message="saveError"
    cancel-label="閉じる" confirm-label="JSONを書き出す" neutral @confirm="openTransfer('export')" />
  <SheetTransferDialog ref="transferDialog" :formats="formats" :error="transferError" :max-bytes="maxSheetFileBytes"
    :export-text="exportText" :exporting="copying"
    @submit="importJSON" @download="downloadSheet" @input="transferError = ''; exportText = ''" />
  <ul v-if="problems.length" class="rounded-lg border border-(--status-accent) bg-(--overlay-surface) p-3 text-sm text-(--status-accent)" aria-label="スキーマエラー">
    <li v-for="problem in problems" :key="problem">{{ problem }}</li>
  </ul>
  <SheetProfileFields :profile="sheet.profile" :editing="showInputs" :gm="blueprint.id === 'session'" @change="updateProfile">
    <template v-if="!showInputs && hasCompactView" #actions>
      <QToggle v-model="compact" dense size="sm" label="コンパクト" class="text-sm no-wrap" />
    </template>
  </SheetProfileFields>
  <SheetContent :blueprint="blueprint" :sheet="sheet" :editing="showInputs" :compact="!showInputs && compact" @change="status = ''">
    <template v-if="!guest && (showInputs || sheet.images?.length)" #images>
      <SheetImageGallery :sheet="sheet" :editing="showInputs" @change="updateImages" @reading="readingImages = $event" />
    </template>
  </SheetContent>
</template>
