<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { SheetView, createValidator, type Blueprint, type Sheet, type SheetData } from '@general-trpg-sheets/sheet-kit'
import { initializeEffects, initializeInventory, initializeLoisSlots, resolveDx3rdTable, updateDx3rdSheetData, withDx3rdSheetData } from '@general-trpg-sheets/sheet-kit/systems'
import { browserSheetRepository } from '../browserSheetRepository'
import { checkSheet, maxSheetFileBytes, parseSheetFile, serializeSheetFile } from '../sheetFile'
import SheetImportDialog from './SheetImportDialog.vue'
import SheetToolbar from './SheetToolbar.vue'

const props = defineProps<{
  blueprint: Blueprint
  sheet: Sheet
  sheetId: string
  editing: boolean
}>()
const validate = createValidator(props.blueprint)
const validators = new Map([[props.blueprint.id, validate]])
const problems = computed(() => validate(props.sheet))
const viewData = computed(() => props.blueprint.id === 'dx3rd' ? withDx3rdSheetData(props.sheet.data) : props.sheet.data)
const repository = browserSheetRepository(props.blueprint.id, props.blueprint.version, props.sheetId)
const status = ref('')
const busy = ref(false)
const importDialog = useTemplateRef<InstanceType<typeof SheetImportDialog>>('importDialog')
const importError = ref('')

async function save() {
  if (busy.value || problems.value.length) return
  busy.value = true
  try {
    await repository.save(props.sheet)
    status.value = '保存しました'
  } catch {
    status.value = '保存できませんでした。JSON 書き出しをお試しください。'
  } finally { busy.value = false }
}

function downloadJSON() {
  if (busy.value || problems.value.length) return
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

function importJSON(raw: string) {
  if (!props.editing || busy.value) return
  importError.value = ''
  try {
    const incoming = parseSheetFile(raw, validators, props.blueprint)
    if (props.blueprint.id === 'dx3rd') {
      initializeEffects(incoming.data)
      initializeInventory(incoming.data)
      initializeLoisSlots(incoming.data)
    }
    props.sheet.data = checkSheet(incoming, validators).data
    importDialog.value?.close()
    status.value = 'JSON を読み込みました。残すには「保存」を押してください。'
  } catch (cause) {
    importError.value = cause instanceof Error ? cause.message : 'ファイルを読み込めませんでした。'
  }
}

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
  <SheetToolbar :system-id="blueprint.id" :sheet-id="sheetId" :editing="editing"
    :busy="busy" :invalid="problems.length > 0" :status="status"
    @save="save" @download="downloadJSON" @import="importError = ''; importDialog?.open()" />
  <SheetImportDialog v-if="editing" ref="importDialog" :dx3rd="blueprint.id === 'dx3rd'" :error="importError"
    @submit="importJSON" @input="importError = ''" />
  <ul v-if="problems.length" class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm" aria-label="スキーマエラー">
    <li v-for="problem in problems" :key="problem">{{ problem }}</li>
  </ul>
  <SheetView :nodes="editing ? blueprint.editView : blueprint.displayView" :data="viewData"
    :readonly="!editing" :resolve-table="blueprint.id === 'dx3rd' ? resolveDx3rdTable : undefined" @change="update" />
</template>
