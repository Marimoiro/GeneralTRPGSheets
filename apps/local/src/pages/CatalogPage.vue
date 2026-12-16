<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { QBtn, QInput, QTable, type QTableColumn } from 'quasar'
import { createValidator, type Blueprint, type Sheet, type SheetData } from '@general-trpg-sheets/sheet-kit'
import { initializeEffects, initializeInventory, initializeLoisSlots, initializeSecondaryAbilities } from '@general-trpg-sheets/sheet-kit/systems'
import CatalogLayout from '../layouts/CatalogLayout.vue'
import { catalog, sheetName } from '../catalog'
import { browserSheetRepository, listBrowserSheets } from '../browserSheetRepository'
import { checkSheet } from '../sheetFile'

const route = useRoute()
const router = useRouter()
const validators = new Map(catalog.map(({ system }) => [system.id, createValidator(system)]))
const system = computed(() => catalog.find(entry => entry.system.id === route.params.systemId))
const saved = ref<Awaited<ReturnType<typeof listBrowserSheets>>>([])
const search = ref('')
const loading = ref(false)
const creating = ref(false)
const error = ref('')
function sheetLinks(entry: typeof catalog[number]) {
  const links = new Map(entry.sheets.map(item => [item.id, item]))
  for (const { id, sheet } of saved.value) {
    if (sheet?.systemId !== entry.system.id || sheet.blueprintVersion !== entry.system.version || !sheet.data) continue
    links.set(id, { id, name: sheetName(sheet, links.get(id)?.name ?? '新規シート') })
  }
  return [...links.values()]
}

const systemsList = computed(() => catalog.map(entry => ({
  id: entry.system.id, name: entry.system.name, count: sheetLinks(entry).length,
})))
const sheetsList = computed(() => system.value ? sheetLinks(system.value) : [])
const heading = computed(() => {
  if (route.name === 'index') return 'システム一覧'
  return system.value?.system.name ?? 'ページが見つかりません'
})
const systemsColumns: QTableColumn[] = [
  { name: 'name', label: 'システム', field: 'name', align: 'left', sortable: true },
  { name: 'count', label: 'シート数', field: 'count', align: 'left', style: 'text-align: right', sortable: true },
]
const sheetsColumns: QTableColumn[] = [
  { name: 'name', label: 'シート名', field: 'name', align: 'left', sortable: true },
  { name: 'edit', label: '操作', field: 'id', align: 'left' },
]

watch(() => route.path, async (_path, _previous, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  error.value = ''
  search.value = ''
  loading.value = true
  try {
    const records = await listBrowserSheets()
    if (active) saved.value = records
  } catch {
    if (active) error.value = '保存済みシートの一覧を読み込めませんでした。'
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })

function newSheet(blueprint: Blueprint): Sheet {
  const data: SheetData = Object.fromEntries(Object.entries(blueprint.initialData).map(([key, value]) => [
    key, Array.isArray(value) ? [] : typeof value === 'string' ? '' : typeof value === 'number' ? 0 : value,
  ]))
  data.name = '新規シート'
  if (blueprint.id === 'dx3rd') {
    initializeEffects(data, { includeConcentrate: true })
    initializeInventory(data)
    initializeLoisSlots(data)
    initializeSecondaryAbilities(data)
  }
  return checkSheet({ systemId: blueprint.id, blueprintVersion: blueprint.version, data }, validators)
}

async function createSheet() {
  const blueprint = system.value?.system
  if (!blueprint || creating.value) return
  creating.value = true
  error.value = ''
  const id = crypto.randomUUID()
  try {
    await browserSheetRepository(blueprint.id, blueprint.version, id).save(newSheet(blueprint))
    await router.push({ name: 'sheet-edit', params: { systemId: blueprint.id, sheetId: id } })
  } catch {
    error.value = '新規シートを保存できませんでした。'
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <CatalogLayout :systems="systemsList">
    <header class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
      <div>
        <h1 class="text-2xl font-bold">{{ heading }}</h1>
      </div>
      <QBtn v-if="route.name === 'system' && system" dense outline no-caps label="＋ 新規シート"
        :loading="creating" class="px-3" @click="createSheet" />
    </header>
    <p v-if="error" role="alert" class="text-sm text-red-800">{{ error }}</p>

    <QTable v-if="route.name === 'index'" dense flat bordered row-key="id" :rows="systemsList" :columns="systemsColumns" :loading="loading" hide-pagination>
      <template #body-cell-name="slot">
        <td><RouterLink class="block py-1 font-medium underline" :to="{ name: 'system', params: { systemId: slot.row.id } }">{{ slot.row.name }}</RouterLink></td>
      </template>
    </QTable>

    <template v-else-if="route.name === 'system' && system">
      <QInput v-model="search" dense outlined label="シート名で検索" class="max-w-sm" />
      <QTable dense flat bordered row-key="id" :rows="sheetsList" :columns="sheetsColumns" :filter="search"
        :loading="loading" no-data-label="登録されているシートはありません" no-results-label="一致するシートがありません">
        <template #body-cell-name="slot">
          <td><RouterLink class="block py-1 font-medium underline"
            :to="{ name: 'sheet', params: { systemId: system.system.id, sheetId: slot.row.id } }">{{ slot.row.name }}</RouterLink></td>
        </template>
        <template #body-cell-edit="slot">
          <td class="text-right"><RouterLink class="underline" :aria-label="`${slot.row.name}を編集`"
            :to="{ name: 'sheet-edit', params: { systemId: system.system.id, sheetId: slot.row.id } }">編集</RouterLink></td>
        </template>
      </QTable>
    </template>

    <p v-else-if="!error" class="text-sm text-slate-600">指定されたシステムまたはシートが見つかりません。</p>
  </CatalogLayout>
</template>
