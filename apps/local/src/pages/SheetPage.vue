<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { createValidator, useSheetRuntime, type Blueprint, type Sheet } from '@general-trpg-sheets/sheet-kit'
import { loadPreset, prepareSheet } from '@general-trpg-sheets/sheet-kit/systems'
import SheetEditor from '../components/SheetEditor.vue'
import { catalog, sheetName } from '../catalog'
import SheetLayout from '../layouts/SheetLayout.vue'
import { rememberSheet } from '../recentSheets'
import { checkSheet } from '../sheetFile'

const props = defineProps<{ createDraft?: (blueprint: Blueprint) => Sheet }>()
const emit = defineEmits<{ created: [] }>()
const route = useRoute()
const { authentication: { session }, authorization, storage } = useSheetRuntime()
const system = computed(() => catalog.find(entry => entry.system.id === route.params.systemId))
const editing = computed(() => route.name === 'sheet-edit' || Boolean(props.createDraft))
const requestedVersion = computed(() => {
  const raw = route.query.version
  const version = Number(raw)
  return typeof raw === 'string' && /^\d+$/.test(raw) && Number.isSafeInteger(version) ? version : undefined
})
const sheetId = computed(() => typeof route.params.sheetId === 'string' ? route.params.sheetId : '')
const target = computed(() => system.value && sheetId.value ? {
  systemId: system.value.system.id, version: requestedVersion.value ?? system.value.system.version, id: sheetId.value,
} : undefined)
const canRead = computed(() => Boolean(target.value && authorization.allows(session.value, { action: 'read', target: target.value })))
const canEdit = computed(() => Boolean(target.value && authorization.allows(session.value, { action: 'write', target: target.value })))
const loaded = shallowRef<Awaited<ReturnType<typeof catalog[number]["load"]>>>()
const draft = ref<Sheet>()
const legacy = ref<Sheet>()
const loading = ref(false)
const error = ref('')
const heading = computed(() => (legacy.value ?? draft.value) && system.value
  ? sheetName((legacy.value ?? draft.value)!, system.value.system.name)
  : system.value?.system.name ?? 'ページが見つかりません')

watch([() => route.fullPath, session, canRead, canEdit], async (_current, _previous, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  const entry = system.value
  const address = target.value
  const edit = editing.value
  draft.value = undefined
  legacy.value = undefined
  error.value = ''
  loading.value = false
  if (!entry || !address) return
  if (props.createDraft && !authorization.allows(session.value, { action: 'create', systemId: address.systemId })) {
    error.value = 'ログインすると新規シートを作成できます。'
    return
  }
  if (!canRead.value || (edit && !canEdit.value)) {
    error.value = 'このシートを開く権限がありません。'
    return
  }
  loading.value = true
  try {
    const result = await entry.load()
    if (!active) return
    loaded.value = result
    const { blueprint } = result
    const validators = new Map([[blueprint.id, createValidator(blueprint)]])
    if (props.createDraft) {
      const blank = props.createDraft(blueprint)
      const key = route.query.preset
      const initial = typeof key === 'string' ? await loadPreset(blueprint, key) : blank
      if (!active) return
      if (key && blank.profile?.playerName) initial.profile = { ...initial.profile, playerName: blank.profile.playerName }
      const checked = checkSheet(initial, validators)
      prepareSheet(checked, { editing: true })
      draft.value = checked
      return
    }
    const stored = await storage.load(address)
    if (!active) return
    if (!stored || stored.systemId !== blueprint.id) return
    if (stored.blueprintVersion !== blueprint.version) {
      legacy.value = stored
      try {
        const compatible = checkSheet({ ...structuredClone(stored), blueprintVersion: blueprint.version }, validators)
        prepareSheet(compatible, { editing: false })
        draft.value = compatible
      } catch { /* Keep the original data available as text when the current renderer cannot load it. */ }
    } else {
      const checked = checkSheet(stored, validators)
      prepareSheet(checked, { editing: edit })
      draft.value = checked
    }
    rememberSheet(blueprint.id, address.id)
  } catch {
    if (active) error.value = '保存したシートを読み込めませんでした。'
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })
</script>

<template>
  <SheetLayout v-if="loaded && draft" :key="route.fullPath" :title="heading" :layout="loaded.layout">
    <p v-if="legacy" class="px-3 py-2 text-sm text-(--muted)">定義 v{{ legacy.blueprintVersion }} のシートを閲覧しています。</p>
    <SheetEditor :blueprint="loaded.blueprint" :sheet="draft" :sheet-id="sheetId" :editing="editing && !legacy"
      :can-edit="canEdit && !legacy" :new-sheet="Boolean(createDraft)" @created="emit('created')" />
  </SheetLayout>

  <div v-else class="catalog-content">
    <h1 class="catalog-title border-b border-(--rule) pb-3">{{ heading }}</h1>
    <template v-if="legacy">
      <p class="text-sm text-(--muted)">定義 v{{ legacy.blueprintVersion }} のシートです。保存されている内容を表示しています。</p>
      <pre class="overflow-auto whitespace-pre-wrap break-words text-sm">{{ JSON.stringify({ profile: legacy.profile, data: legacy.data }, null, 2) }}</pre>
    </template>
    <p v-else-if="error" role="alert" class="text-sm text-(--status-accent)">{{ error }}</p>
    <p v-else-if="loading" role="status" class="text-sm text-(--muted)">読み込み中…</p>
    <p v-else class="text-sm text-(--muted)">指定されたシステムまたはシートが見つかりません。</p>
  </div>
</template>
