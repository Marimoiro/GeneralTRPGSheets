<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { createValidator, type Sheet } from '@general-trpg-sheets/sheet-kit'
import { initializeEffects, initializeInventory, initializeLoisSlots } from '@general-trpg-sheets/sheet-kit/systems'
import SheetEditor from '../components/SheetEditor.vue'
import { catalog, sheetName, systemLinks } from '../catalog'
import { browserSheetRepository } from '../browserSheetRepository'
import CatalogLayout from '../layouts/CatalogLayout.vue'
import SheetLayout from '../layouts/SheetLayout.vue'
import { checkSheet } from '../sheetFile'

const route = useRoute()
const validators = new Map(catalog.map(({ system }) => [system.id, createValidator(system)]))
const system = computed(() => catalog.find(entry => entry.system.id === route.params.systemId))
const editing = computed(() => route.name === 'sheet-edit')
const sheetId = computed(() => typeof route.params.sheetId === 'string' ? route.params.sheetId : '')
const draft = ref<Sheet>()
const loading = ref(false)
const error = ref('')
const heading = computed(() => draft.value && system.value
  ? sheetName(draft.value, system.value.system.name)
  : system.value?.system.name ?? 'ページが見つかりません')

watch(() => route.path, async (_path, _previous, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  const entry = system.value
  const id = sheetId.value
  const edit = editing.value
  draft.value = undefined
  error.value = ''
  loading.value = Boolean(entry && id)
  if (!entry || !id) return
  const blueprint = entry.system
  const sample = entry.sheets.find(item => item.id === id)
  try {
    const stored = await browserSheetRepository(blueprint.id, blueprint.version, id, Boolean(sample && sample === entry.sheets[0])).load()
    if (!active) return
    if (stored) draft.value = checkSheet(stored, validators)
    else if (sample) draft.value = { systemId: blueprint.id, blueprintVersion: blueprint.version, data: structuredClone(blueprint.initialData) }
    if (draft.value && blueprint.id === 'dx3rd') {
      initializeEffects(draft.value.data, { includeConcentrate: !stored })
      initializeInventory(draft.value.data)
      initializeLoisSlots(draft.value.data, { fillSlots: edit })
    }
  } catch {
    if (active) error.value = '保存したシートを読み込めませんでした。'
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })
</script>

<template>
  <SheetLayout v-if="system && draft" :key="route.path" :title="heading" :layout="system.layout">
    <SheetEditor :blueprint="system.system" :sheet="draft" :sheet-id="sheetId" :editing="editing" />
  </SheetLayout>

  <CatalogLayout v-else :systems="systemLinks">
    <h1 class="border-b border-slate-300 pb-3 text-2xl font-bold">{{ heading }}</h1>
    <p v-if="error" role="alert" class="text-sm text-red-800">{{ error }}</p>
    <p v-else-if="loading" role="status" class="text-sm text-slate-600">読み込み中…</p>
    <p v-else class="text-sm text-slate-600">指定されたシステムまたはシートが見つかりません。</p>
  </CatalogLayout>
</template>
