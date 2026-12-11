<script setup lang="ts">
import { computed, ref } from 'vue'
import MainLayout from './MainLayout.vue'
import { paletteProperties, palettes, type ColorMode, type PaletteName } from './sheet-palettes'
import type { SheetLayoutSettings } from './sheet-layout-settings'
import './sheet-theme.css'

const props = defineProps<{ title: string; systemId: string; layout?: SheetLayoutSettings }>()
const palette = ref<PaletteName>(props.layout?.theme.palette ?? '残響')
const mode = ref<ColorMode>(props.layout?.theme.mode ?? 'light')
const theme = computed(() => props.layout ? paletteProperties(palette.value, mode.value) : undefined)
</script>

<template>
  <div :class="{ 'sheet-theme sheet-canvas': layout }" :data-mode="layout ? mode : undefined" :style="theme">
    <MainLayout navigation :system-id="systemId" :wide="layout?.width === 'wide'" :paper="Boolean(layout)">
      <template #toolbar><div id="sheet-toolbar"></div></template>
      <header class="sheet-header flex flex-wrap items-baseline justify-between gap-2 border-b pb-4">
        <h1 class="text-2xl font-bold">{{ title }}</h1>
        <div v-if="layout" class="flex flex-wrap gap-3 text-sm">
          <label>配色
            <select v-model="palette"><option v-for="name in Object.keys(palettes)" :key="name">{{ name }}</option></select>
          </label>
          <label>表示モード
            <select v-model="mode"><option value="light">ライト</option><option value="dark">ダーク</option></select>
          </label>
        </div>
      </header>
      <slot />
    </MainLayout>
  </div>
</template>

<style scoped>
.sheet-canvas { min-height: 100vh; background: var(--canvas); color: var(--ink); }
.sheet-header { border-color: var(--rule, #cbd5e1); }
.sheet-header select {
  border: 1px solid var(--rule-strong);
  border-radius: 0.25rem;
  background: var(--surface);
  padding: 0.125rem 0.25rem;
}
.sheet-header select:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
</style>
