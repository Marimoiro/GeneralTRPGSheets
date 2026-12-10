<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { catalog } from './catalog'
import SheetEditor from './SheetEditor.vue'
import { paletteProperties, palettes, type ColorMode, type PaletteName } from './sheet-palettes'
import './sheet-theme.css'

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
const themedSheet = computed(() => route.name === 'sheet' && system.value?.system.id === 'dx3rd' && Boolean(draft.value))
const palette = ref<PaletteName>('残響')
const mode = ref<ColorMode>('light')
const theme = computed(() => themedSheet.value ? paletteProperties(palette.value, mode.value) : undefined)
const heading = computed(() => {
  if (route.name === 'index') return 'システム一覧'
  const name = themedSheet.value ? draft.value?.data.name : undefined
  return (typeof name === 'string' && name) || sheet.value?.name || system.value?.system.name || 'ページが見つかりません'
})
</script>

<template>
  <div :class="{ 'sheet-theme app-sheet-canvas': themedSheet }" :data-mode="themedSheet ? mode : undefined" :style="theme">
    <main class="mx-auto grid gap-5 p-4 sm:p-8" :class="themedSheet ? 'app-sheet-page sheet-paper-edge max-w-6xl' : 'max-w-4xl'">
      <header class="grid gap-3 border-b border-slate-300 pb-4">
        <nav v-if="route.name !== 'index'" class="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="ページ移動">
          <RouterLink :to="{ name: 'index' }" class="text-indigo-700 underline">システム一覧</RouterLink>
          <RouterLink v-if="route.name === 'sheet' && system"
            :to="{ name: 'system', params: { systemId: system.system.id } }"
            class="text-indigo-700 underline">シート一覧</RouterLink>
        </nav>
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <h1 class="text-2xl font-bold">{{ heading }}</h1>
          <div v-if="themedSheet" class="flex flex-wrap gap-3 text-sm">
            <label>配色
              <select v-model="palette"><option v-for="name in Object.keys(palettes)" :key="name">{{ name }}</option></select>
            </label>
            <label>表示モード
              <select v-model="mode"><option value="light">ライト</option><option value="dark">ダーク</option></select>
            </label>
          </div>
        </div>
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
        :key="route.path" :blueprint="system.system" :sheet="draft" :initial-mode="themedSheet ? 'display' : 'edit'" />

      <p v-else class="text-sm text-slate-600">指定されたシステムまたはシートが見つかりません。</p>
    </main>
  </div>
</template>

<style scoped>
.app-sheet-canvas { min-height: 100vh; background: var(--canvas); color: var(--ink); }
.app-sheet-page { background: var(--paper); }
.app-sheet-page header { border-color: var(--rule); }
.app-sheet-page nav a { color: var(--accent); }
.app-sheet-page select {
  border: 1px solid var(--rule-strong);
  border-radius: 0.25rem;
  background: var(--surface);
  padding: 0.125rem 0.25rem;
}
.app-sheet-page select:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
</style>
