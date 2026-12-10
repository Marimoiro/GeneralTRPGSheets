<script setup lang="ts">
import type { SheetData, ViewNode } from '../core/contracts'
import ViewBlock from './ViewBlock.vue'

defineProps<{ nodes: readonly ViewNode[]; data: SheetData; readonly: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
</script>

<template>
  <div class="grid gap-4">
    <ViewBlock v-for="(node, index) in nodes" :key="index" :node="node" :data="data"
      :readonly="readonly" @change="(key, value) => emit('change', key, value)" />
  </div>
</template>
