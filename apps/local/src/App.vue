<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useRoute } from 'vue-router'
import { catalog } from './catalog'
import SheetEditor from './SheetEditor.vue'
import MainLayout from './MainLayout.vue'
import SheetLayout from './SheetLayout.vue'

const route = useRoute()
const system = computed(() => catalog.find(entry => entry.system.id === route.params.systemId))
const sheet = computed(() => system.value?.sheets.find(entry => entry.id === route.params.sheetId))

const drafts = reactive(catalog.map(({ system, sheets }) => ({
  systemId: system.id,
  sheets: new Map(sheets.map(sheet => [sheet.id, {
    systemId: system.id,
    blueprintVersion: system.version,
    data: structuredClone(system.initialData),
  }])),
})))
const draft = computed(() => drafts.find(entry => entry.systemId === route.params.systemId)
  ?.sheets.get(sheet.value?.id ?? ''))
const heading = computed(() => {
  if (route.name === 'index') return 'システム一覧'
  const name = system.value?.layout?.heading === 'characterName' ? draft.value?.data.name : undefined
  return (typeof name === 'string' && name) || sheet.value?.name || system.value?.system.name || 'ページが見つかりません'
})
</script>

<template>
  <SheetLayout v-if="route.name === 'sheet' && system && sheet && draft" :key="system.system.id"
    :title="heading" :system-id="system.system.id" :layout="system.layout">
    <SheetEditor :key="route.path" :blueprint="system.system" :sheet="draft" :sheet-id="sheet.id" :legacy-system-draft="system.sheets[0]?.id === sheet.id"
      :initial-mode="system.layout?.initialView ?? 'edit'" />
  </SheetLayout>
  <MainLayout v-else :navigation="route.name !== 'index'"
    :system-id="route.name === 'sheet' ? system?.system.id : undefined">
      <h1 class="border-b border-slate-300 pb-4 text-2xl font-bold">{{ heading }}</h1>

      <ul v-if="route.name === 'index'" class="grid gap-3">
        <li v-for="{ system } in catalog" :key="system.id">
          <RouterLink :to="{ name: 'system', params: { systemId: system.id } }"
            class="block rounded-lg border border-slate-300 bg-white px-4 py-3 font-medium hover:border-indigo-700">
            {{ system.name }}
          </RouterLink>
        </li>
      </ul>

      <template v-else-if="route.name === 'system' && system">
        <ul v-if="system.sheets.length" class="grid gap-3">
          <li v-for="entry in system.sheets" :key="entry.id">
            <RouterLink :to="{ name: 'sheet', params: { systemId: system.system.id, sheetId: entry.id } }"
              class="block rounded-lg border border-slate-300 bg-white px-4 py-3 font-medium hover:border-indigo-700">
              {{ entry.name }}
            </RouterLink>
          </li>
        </ul>
        <p v-else class="text-sm text-slate-600">登録されているシートはありません。</p>
      </template>

      <p v-else class="text-sm text-slate-600">指定されたシステムまたはシートが見つかりません。</p>
  </MainLayout>
</template>
