<script setup lang="ts">
import { catalog } from '../catalog'
import AppearanceControls from '../components/AppearanceControls.vue'
import CatalogPanel from '../components/CatalogPanel.vue'
import { appearance } from '../layouts/sheet-appearance'
import { useSheetRuntime } from '@general-trpg-sheets/sheet-kit'

const { storage } = useSheetRuntime()
</script>

<template>
  <div class="catalog-content">
    <header class="catalog-page-heading"><h1 class="catalog-title">設定</h1></header>
    <CatalogPanel title="表示">
      <div class="settings-body settings-appearance">
        <AppearanceControls v-model:palette="appearance.palette" v-model:mode="appearance.mode" />
      </div>
    </CatalogPanel>
    <CatalogPanel title="保存と JSON">
      <div class="settings-body">
        <p>保存先 <span>{{ storage.label }}</span></p>
        <p>JSON の読み込みはシートの編集画面から、書き出しは閲覧・編集画面から行えます。</p>
        <ul class="flex flex-wrap gap-3">
          <li v-for="{ system } in catalog" :key="system.id">
            <RouterLink class="underline" :to="{ name: 'system', params: { systemId: system.id } }">{{ system.name }}</RouterLink>
          </li>
        </ul>
      </div>
    </CatalogPanel>
  </div>
</template>

<style scoped>
.settings-body { display: grid; gap: 0.75rem; padding: 1rem; font-size: 0.875rem; }
.settings-appearance { max-width: 25rem; }
</style>
