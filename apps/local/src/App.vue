<script setup lang="ts">
import CatalogLayout from './layouts/CatalogLayout.vue'
import { provideSheetRuntime } from '@general-trpg-sheets/sheet-kit'
import { localSheetRuntime } from './localSheetRuntime'
import { useAppLanguage } from '@general-trpg-sheets/sheet-kit/i18n'

useAppLanguage()
provideSheetRuntime(localSheetRuntime)
</script>

<template>
  <CatalogLayout>
    <router-view />
  </CatalogLayout>
</template>
