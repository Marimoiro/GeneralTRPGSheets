<script setup lang="ts">
import { provide } from 'vue'
import type { SheetData, ViewNode } from '../core/contracts'
import { tableRendererKey, type TableRenderer } from './table-renderer'
import ViewBlock from './ViewBlock.vue'

const props = defineProps<{ nodes: readonly ViewNode[]; data: SheetData; readonly: boolean; compact?: boolean; resolveTable?: TableRenderer }>()
provide(tableRendererKey, node => props.resolveTable?.(node))
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
</script>

<template>
  <div class="grid gap-4">
    <template v-for="(node, index) in nodes" :key="index">
      <slot v-if="node.type === 'slot'" :name="node.key" :columns="node.columns" />
      <ViewBlock v-else :node="node" :data="data" :compact="compact"
        :readonly="readonly" @change="(key, value) => emit('change', key, value)">
        <template v-if="$slots.images" #images><slot name="images" /></template>
      </ViewBlock>
    </template>
  </div>
</template>
