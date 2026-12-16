<script setup lang="ts">
import { provide } from 'vue'
import type { SheetData, ViewNode } from '../core/contracts'
import { tableRendererKey, type TableRenderer } from './table-renderer'
import ViewBlock from './ViewBlock.vue'

const props = defineProps<{ nodes: readonly ViewNode[]; data: SheetData; readonly: boolean; resolveTable?: TableRenderer }>()
provide(tableRendererKey, node => props.resolveTable?.(node))
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
</script>

<template>
  <div class="grid gap-4">
    <ViewBlock v-for="(node, index) in nodes" :key="index" :node="node" :data="data"
      :readonly="readonly" @change="(key, value) => emit('change', key, value)" />
  </div>
</template>
