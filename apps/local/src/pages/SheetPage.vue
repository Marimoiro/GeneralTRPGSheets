<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { createValidator, useSheetRuntime, type Sheet } from '@general-trpg-sheets/sheet-kit'
import { prepareSheet } from '@general-trpg-sheets/sheet-kit/systems'
import SheetEditor from '../components/SheetEditor.vue'
import { catalog, sheetName } from '../catalog'
import SheetLayout from '../layouts/SheetLayout.vue'
import { rememberSheet } from '../recentSheets'
import { checkSheet } from '../sheetFile'

const route = useRoute()
const { authentication: { session }, authorization, storage } = useSheetRuntime()
const validators = new Map(catalog.map(({ system }) => [system.id, createValidator(system)]))
const system = computed(() => catalog.find(entry => entry.system.id === route.params.systemId))
const editing = computed(() => route.name === 'sheet-edit')
const sheetId = computed(() => typeof route.params.sheetId === 'string' ? route.params.sheetId : '')
const target = computed(() => system.value && sheetId.value ? {
  systemId: system.value.system.id, version: system.value.system.version, id: sheetId.value,
} : undefined)
const canRead = computed(() => Boolean(target.value && authorization.allows(session.value, { action: 'read', target: target.value })))
const canEdit = computed(() => Boolean(target.value && authorization.allows(session.value, { action: 'write', target: target.value })))
const draft = ref<Sheet>()
const loading = ref(false)
const error = ref('')
const heading = computed(() => draft.value && system.value
  ? sheetName(draft.value, system.value.system.name)
  : system.value?.system.name ?? 'ページが見つかりません')

watch([() => route.path, session, canRead, canEdit], async (_current, _previous, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  const entry = system.value
  const address = target.value
  const edit = editing.value
  draft.value = undefined
  error.value = ''
  loading.value = false
  if (!entry || !address) return
  if (!canRead.value || (edit && !canEdit.value)) {
    error.value = 'このシートを開く権限がありません。'
    return
  }
  loading.value = true
  const blueprint = entry.system
  try {
    const stored = await storage.load(address)
    if (!active) return
    if (stored) draft.value = checkSheet(stored, validators)
    if (draft.value) prepareSheet(draft.value, { editing: edit })
    if (draft.value) rememberSheet(blueprint.id, address.id)
  } catch {
    if (active) error.value = '保存したシートを読み込めませんでした。'
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })
</script>

<template>
  <SheetLayout v-if="system && draft" :key="route.path" :title="heading" :layout="system.layout">
    <SheetEditor :blueprint="system.system" :sheet="draft" :sheet-id="sheetId" :editing="editing" :can-edit="canEdit" />
  </SheetLayout>

  <div v-else class="catalog-content">
    <h1 class="catalog-title border-b border-(--rule) pb-3">{{ heading }}</h1>
    <p v-if="error" role="alert" class="text-sm text-(--status-accent)">{{ error }}</p>
    <p v-else-if="loading" role="status" class="text-sm text-(--muted)">読み込み中…</p>
    <p v-else class="text-sm text-(--muted)">指定されたシステムまたはシートが見つかりません。</p>
  </div>
</template>
