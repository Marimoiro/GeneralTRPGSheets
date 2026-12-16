<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { SheetView, createValidator, type Blueprint, type Sheet, type SheetData } from '@general-trpg-sheets/sheet-kit'
import { initializeEffects, initializeInventory, initializeLoisSlots, resolveDx3rdTable, updateDx3rdSheetData, withDx3rdSheetData } from '@general-trpg-sheets/sheet-kit/systems'
import { browserSheetRepository } from '../browserSheetRepository'
import { maxSheetFileBytes, parseSheetFile, serializeSheetFile } from '../sheetFile'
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
let active = true
onUnmounted(() => { active = false })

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

async function importJSON(file: File) {
  if (busy.value) return
  busy.value = true
  try {
    if (file.size > maxSheetFileBytes) throw new Error('読み込める JSON は 2 MiB までです。')
    const raw = await file.text()
    if (!active) return
    const incoming = parseSheetFile(raw, validators)
    if (serializeSheetFile(props.sheet) !== serializeSheetFile(incoming) &&
        !window.confirm('このシートを JSON の内容で置き換えますか？ 保存済みの内容は変わりません。')) return
    props.sheet.data = incoming.data
    if (props.blueprint.id === 'dx3rd') {
      initializeEffects(props.sheet.data)
      initializeInventory(props.sheet.data)
      initializeLoisSlots(props.sheet.data)
    }
    status.value = 'JSON を読み込みました。残すには「保存」を押してください。'
  } catch (cause) {
    status.value = cause instanceof Error ? cause.message : 'ファイルを読み込めませんでした。'
  } finally { busy.value = false }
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
    @save="save" @download="downloadJSON" @upload="importJSON" />
  <ul v-if="problems.length" class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm" aria-label="スキーマエラー">
    <li v-for="problem in problems" :key="problem">{{ problem }}</li>
  </ul>
  <SheetView :nodes="editing ? blueprint.editView : blueprint.displayView" :data="viewData"
    :readonly="!editing" :resolve-table="blueprint.id === 'dx3rd' ? resolveDx3rdTable : undefined" @change="update" />
</template>
