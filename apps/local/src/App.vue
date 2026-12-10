<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useRoute } from 'vue-router'
import { catalog } from './catalog'
import SheetEditor from './SheetEditor.vue'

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
</script>

<template>
  <main class="mx-auto grid max-w-4xl gap-5 p-4 sm:p-8">
    <header class="grid gap-3 border-b border-slate-300 pb-4">
      <nav v-if="route.name !== 'index'" class="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="ページ移動">
        <RouterLink :to="{ name: 'index' }" class="text-indigo-700 underline">システム一覧</RouterLink>
        <RouterLink v-if="route.name === 'sheet' && system"
          :to="{ name: 'system', params: { systemId: system.system.id } }"
          class="text-indigo-700 underline">シート一覧</RouterLink>
      </nav>
      <h1 class="text-2xl font-bold">
        {{ route.name === 'index' ? 'システム一覧' : sheet?.name ?? system?.system.name ?? 'ページが見つかりません' }}
      </h1>
    </header>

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

    <SheetEditor v-else-if="route.name === 'sheet' && system && sheet && draft"
      :key="route.path" :blueprint="system.system" :sheet="draft" />

    <p v-else class="text-sm text-slate-600">指定されたシステムまたはシートが見つかりません。</p>
  </main>
</template>
