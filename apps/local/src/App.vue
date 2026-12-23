<script setup lang="ts">
import CatalogLayout from './layouts/CatalogLayout.vue'
import { provideSheetRuntime } from '@general-trpg-sheets/sheet-kit'
import { localSheetRuntime } from './localSheetRuntime'

provideSheetRuntime(localSheetRuntime)
</script>

<template>
  <CatalogLayout>
    <router-view />
  </CatalogLayout>
</template>
