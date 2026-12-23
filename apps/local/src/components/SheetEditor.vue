<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { SheetContent, createValidator, useSheetRuntime, type Blueprint, type Sheet, type SheetImage } from '@general-trpg-sheets/sheet-kit'
import { prepareSheet } from '@general-trpg-sheets/sheet-kit/systems'
import { checkSheet, maxSheetFileBytes, maxSheetFileMiB, parseSheetFile, serializeSheetFile } from '../sheetFile'
import SheetImageGallery from './SheetImageGallery.vue'
import SheetImportDialog from './SheetImportDialog.vue'
import SheetToolbar from './SheetToolbar.vue'

const props = defineProps<{
  blueprint: Blueprint
  sheet: Sheet
  sheetId: string
  editing: boolean
  canEdit: boolean
}>()
const validate = createValidator(props.blueprint)
const validators = new Map([[props.blueprint.id, validate]])
const problems = computed(() => validate(props.sheet))
const { storage } = useSheetRuntime()
const status = ref('')
const busy = ref(false)
const readingImages = ref(false)
const importDialog = useTemplateRef<InstanceType<typeof SheetImportDialog>>('importDialog')
const importError = ref('')
let savedSnapshot = serializeSheetFile(props.sheet)

async function save(snapshot = serializeSheetFile(props.sheet)) {
  if (!props.canEdit || !props.editing || busy.value || readingImages.value) return false
  if (problems.value.length) {
    status.value = '入力エラーを修正してから保存してください。'
    return false
  }
  busy.value = true
  try {
    const snapshotSheet = JSON.parse(snapshot) as Sheet
    await storage.save({ systemId: props.blueprint.id, version: props.blueprint.version, id: props.sheetId }, snapshotSheet)
    savedSnapshot = snapshot
    status.value = '保存しました'
    return true
  } catch {
    status.value = '保存できませんでした。JSON 書き出しをお試しください。'
    return false
  } finally { busy.value = false }
}

async function saveBeforeLeaving() {
  if (!props.editing) return true
  if (busy.value || readingImages.value) {
    status.value = '処理が完了してから移動してください。'
    return false
  }
  const snapshot = serializeSheetFile(props.sheet)
  if (snapshot === savedSnapshot) return true
  if (!await save(snapshot)) return false
  if (serializeSheetFile(props.sheet) === savedSnapshot) return true
  status.value = '保存中に変更されました。もう一度移動してください。'
  return false
}

onBeforeRouteLeave(saveBeforeLeaving)
onBeforeRouteUpdate((to, from) => to.path === from.path || saveBeforeLeaving())

function downloadJSON() {
  if (busy.value || problems.value.length) return
  const blob = new Blob([serializeSheetFile(props.sheet)], { type: 'application/json' })
  if (blob.size > maxSheetFileBytes) {
    status.value = `JSON に書き出せるサイズは ${maxSheetFileMiB} MiB までです。`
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

function importJSON(raw: string) {
  if (!props.editing || busy.value) return
  importError.value = ''
  try {
    const incoming = parseSheetFile(raw, validators, props.blueprint)
    prepareSheet(incoming, { editing: true })
    const checked = checkSheet(incoming, validators)
    props.sheet.data = checked.data
    props.sheet.images = checked.images
    importDialog.value?.close()
    status.value = 'JSONを読み込みました。移動時に保存します。'
  } catch (cause) {
    importError.value = cause instanceof Error ? cause.message : 'ファイルを読み込めませんでした。'
  }
}

function updateImages(images: SheetImage[]) {
  props.sheet.images = images.length ? images : undefined
  status.value = '画像を変更しました。移動時に保存します。'
}

</script>

<template>
  <SheetToolbar :system-id="blueprint.id" :sheet-id="sheetId" :editing="editing"
    :can-edit="canEdit"
    :busy="busy || readingImages" :invalid="problems.length > 0" :status="status"
    @save="save" @download="downloadJSON" @import="importError = ''; importDialog?.open()" />
  <SheetImportDialog v-if="editing" ref="importDialog" :dx3rd="blueprint.id === 'dx3rd'" :error="importError"
    @submit="importJSON" @input="importError = ''" />
  <ul v-if="problems.length" class="rounded-lg border border-(--status-accent) bg-(--overlay-surface) p-3 text-sm text-(--status-accent)" aria-label="スキーマエラー">
    <li v-for="problem in problems" :key="problem">{{ problem }}</li>
  </ul>
  <SheetContent :blueprint="blueprint" :sheet="sheet" :editing="editing" @change="status = ''">
    <template v-if="editing || sheet.images?.length" #images>
      <SheetImageGallery :sheet="sheet" :editing="editing" @change="updateImages" @reading="readingImages = $event" />
    </template>
  </SheetContent>
</template>
