<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import SystemAboutButton from '../components/SystemAboutButton.vue'
import SystemPresets from '../components/SystemPresets.vue'
import { useRoute, useRouter } from 'vue-router'
import { QBtn, QInput, QTable, QTd, type QTableColumn } from 'quasar'
import { createValidator, useSheetRuntime, type SheetRecord } from '@general-trpg-sheets/sheet-kit'
import { createBlankSheet, loadPreset } from '@general-trpg-sheets/sheet-kit/systems'
import { newSheetName } from '@general-trpg-sheets/sheet-kit/i18n'
import { catalog, categorizedSystems, sheetName } from '../catalog'
import { appearance } from '../layouts/sheet-appearance'
import { recentSheets } from '../recentSheets'
import SystemCatalogTable from '../components/SystemCatalogTable.vue'
import CatalogPanel from '../components/CatalogPanel.vue'
import { checkSheet } from '../sheetFile'

const route = useRoute()
const router = useRouter()
const { authentication: { session }, authorization, storage } = useSheetRuntime()
const system = computed(() => catalog.find(entry => entry.system.id === route.params.systemId))
const saved = ref<SheetRecord[]>([])
const search = ref('')
const loading = ref(false)
const creating = ref(false)
const error = ref('')
const canList = computed(() => authorization.allows(session.value, { action: 'list' }))
const canCreate = computed(() => Boolean(system.value && authorization.allows(session.value, {
  action: 'create', systemId: system.value.system.id,
})))

function sheetLinks(entry: typeof catalog[number]) {
  const { id: systemId, version } = entry.system
  return saved.value
    .filter(({ id, sheet }) => sheet?.systemId === systemId && sheet.blueprintVersion === version && sheet.data &&
      authorization.allows(session.value, { action: 'read', target: { systemId, version, id } }))
    .map(({ id, sheet }) => ({
      id, name: sheetName(sheet, newSheetName()), playerName: sheet.profile?.playerName ?? '',
      canEdit: authorization.allows(session.value, { action: 'write', target: { systemId, version, id } }),
    }))
}

const systemCounts = computed(() => Object.fromEntries(categorizedSystems.map(entry => [
  entry.system.id, sheetLinks(entry).length,
])))
const sheetsList = computed(() => system.value ? sheetLinks(system.value) : [])
const recent = computed(() => recentSheets().flatMap(({ systemId, id }) => {
  const entry = catalog.find(({ system }) => system.id === systemId)
  const sheet = entry && sheetLinks(entry).find(item => item.id === id)
  return entry && sheet ? [{ ...sheet, systemId, systemName: entry.system.name }] : []
}))
const heading = computed(() => {
  if (route.name === 'index') return 'システム一覧'
  return system.value?.system.name ?? 'ページが見つかりません'
})
const sheetsColumns: QTableColumn[] = [
  { name: 'name', label: 'タイトル', field: 'name', align: 'left', sortable: true },
  { name: 'playerName', label: 'プレイヤー名', field: 'playerName', align: 'left', sortable: true },
  { name: 'edit', label: '操作', field: 'id', align: 'right' },
]

watch([() => route.path, session, canList], async (_current, _previous, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  error.value = ''
  search.value = ''
  saved.value = []
  loading.value = canList.value
  if (!canList.value) return
  try {
    const records = await storage.list()
    if (active) saved.value = records
  } catch {
    if (active) error.value = '保存済みシートの一覧を読み込めませんでした。'
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })

async function createSheet(preset?: string) {
  const entry = system.value
  if (!entry || !canCreate.value || creating.value) return
  creating.value = true
  error.value = ''
  const id = crypto.randomUUID()
  const currentSession = session.value
  try {
    const { blueprint } = await entry.load()
    const sheet = preset ? await loadPreset(blueprint, preset) : createBlankSheet(blueprint, newSheetName())
    if (session.value !== currentSession || entry !== system.value || !canCreate.value) return
    const target = { systemId: blueprint.id, version: blueprint.version, id }
    const validators = new Map([[blueprint.id, createValidator(blueprint)]])
    await storage.save(target, checkSheet(sheet, validators))
    if (session.value === currentSession) {
      const editable = authorization.allows(session.value, { action: 'write', target })
      await router.push({ name: editable ? 'sheet-edit' : 'sheet', params: { systemId: blueprint.id, sheetId: id } })
    }
  } catch {
    error.value = '新規シートを保存できませんでした。'
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="catalog-content">
    <header class="catalog-page-heading">
      <h1 class="catalog-title">{{ route.name === 'index' ? 'シート管理' : heading }}</h1>
      <div v-if="route.name === 'system' && system" class="flex flex-wrap items-center gap-2">
        <SystemPresets v-if="canCreate" :key="system.system.id" :system-id="system.system.id" :busy="creating" @select="createSheet" />
        <SystemAboutButton :key="system.system.id" :system="system.system" />
        <QBtn v-if="canCreate" unelevated no-caps :label="'＋ ' + newSheetName()"
          :loading="creating" class="catalog-primary px-3" @click="createSheet()" />
      </div>
    </header>
    <p v-if="error" role="alert" class="text-sm text-red-800">{{ error }}</p>

    <template v-if="route.name === 'index'">
      <CatalogPanel title="システム一覧">
        <SystemCatalogTable :counts="systemCounts" :loading="loading" :dark="appearance.mode === 'dark'" />
      </CatalogPanel>
      <CatalogPanel title="最近開いたシート">
        <p v-if="!recent.length" class="p-4 text-sm">シートを開くと、ここに表示されます。</p>
        <ul v-else class="index-recent">
          <li v-for="sheet in recent" :key="sheet.systemId + '/' + sheet.id">
            <RouterLink :to="{ name: 'sheet', params: { systemId: sheet.systemId, sheetId: sheet.id } }">
              <strong>{{ sheet.name }}</strong><small>{{ sheet.systemName }}</small><span aria-hidden="true">→</span>
            </RouterLink>
          </li>
        </ul>
      </CatalogPanel>
    </template>

    <template v-else-if="route.name === 'system' && system">
      <QInput v-model="search" dense outlined :dark="appearance.mode === 'dark'" label="シート名で検索" class="max-w-sm" />
      <QTable dense flat row-key="id" :rows="sheetsList" :columns="sheetsColumns" :filter="search"
        :dark="appearance.mode === 'dark'" class="catalog-panel catalog-table"
        :hide-pagination="sheetsList.length <= 5"
        :loading="loading" no-data-label="登録されているシートはありません" no-results-label="一致するシートがありません">
        <template #body-cell-name="slot">
          <QTd :props="slot"><RouterLink class="catalog-row-link"
            :to="{ name: 'sheet', params: { systemId: system.system.id, sheetId: slot.row.id } }">{{ slot.row.name }}</RouterLink></QTd>
        </template>
        <template #body-cell-edit="slot">
          <QTd :props="slot"><RouterLink v-if="slot.row.canEdit" class="underline" :aria-label="`${slot.row.name}を編集`"
            :to="{ name: 'sheet-edit', params: { systemId: system.system.id, sheetId: slot.row.id } }">編集</RouterLink></QTd>
        </template>
      </QTable>
    </template>

    <p v-else-if="!error" class="text-sm text-slate-600">指定されたシステムまたはシートが見つかりません。</p>
  </div>
</template>

<style scoped>
.index-recent a { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.125rem 1rem; padding: 0.55rem 0.875rem; border-top: 1px solid var(--rule); }
.index-recent small { color: var(--muted); grid-row: 2; }
.index-recent a > span { grid-column: 2; grid-row: 1 / span 2; align-self: center; }
.index-recent a:hover { background: var(--sheet-label); }
.catalog-table { background: var(--surface); color: var(--ink); }
.catalog-row-link { display: block; padding-block: 0.25rem; font-weight: 550; text-decoration: underline; white-space: normal; overflow-wrap: anywhere; }
.catalog-table :deep(thead) {
  background: color-mix(in oklab, var(--accent) 14%, var(--heading));
}
.catalog-table :deep(tbody tr + tr td) { border-top: 1px solid var(--rule); }
</style>
