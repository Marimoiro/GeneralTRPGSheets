<script setup lang="ts">
import { computed, inject } from 'vue'
import { SheetSurface } from '@general-trpg-sheets/sheet-kit'
import { appearance, sheetThemeDefaults } from './sheet-appearance'
import { paletteProperties } from './sheet-palettes'
import type { SheetLayoutSettings } from '../sheet-layout-settings'
import '../css/sheet-theme.css'

const props = defineProps<{ title: string; layout?: SheetLayoutSettings }>()
const defaults = inject(sheetThemeDefaults, undefined)
const activePalette = computed(() => appearance.palette || defaults?.palette || props.layout?.theme.palette || '残響')
const activeMode = computed(() => appearance.mode || defaults?.mode || props.layout?.theme.mode || 'light')
const theme = computed(() => paletteProperties(activePalette.value, activeMode.value))
</script>

<template>
  <div class="sheet-theme sheet-canvas" :data-mode="activeMode" :style="theme">
    <SheetSurface :width="layout?.width">
      <template #heading><h1 class="catalog-title">{{ title }}</h1></template>
      <slot />
    </SheetSurface>
  </div>
</template>

<style scoped>
.sheet-canvas { padding: clamp(0.5rem, 2vw, 1.5rem); color: var(--ink); }
</style>
