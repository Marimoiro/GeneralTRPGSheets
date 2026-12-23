<script setup lang="ts">
import { palettes, type ColorMode, type PaletteName } from '../layouts/sheet-palettes'

const palette = defineModel<PaletteName | ''>('palette', { required: true })
const mode = defineModel<ColorMode | ''>('mode', { required: true })
</script>

<template>
  <div class="appearance-controls">
    <label>配色
      <select v-model="palette">
        <option value="">システム既定</option>
        <option v-for="name in Object.keys(palettes)" :key="name">{{ name }}</option>
      </select>
    </label>
    <label>表示モード
      <select v-model="mode">
        <option value="">システム既定</option>
        <option value="light">ライト</option>
        <option value="dark">ダーク</option>
      </select>
    </label>
  </div>
</template>

<style scoped>
.appearance-controls { display: grid; gap: 0.75rem; color: var(--ink); font-size: 0.875rem; }
.appearance-controls label { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
.appearance-controls select { padding: 0.375rem 0.625rem; border: 1px solid var(--rule-strong); border-radius: 0.25rem; background: var(--paper); color: inherit; }
.appearance-controls select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
</style>
