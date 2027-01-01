<script setup lang="ts">
import { computed } from 'vue'
import { QTable, QTd, type QTableColumn } from 'quasar'
import { systemGroups } from '../catalog'

const props = defineProps<{
  counts: Readonly<Record<string, number | string>>
  loading: boolean
  dark: boolean
  categoryLabel?: (category: string) => string
  countLabel?: string
  sessionLabel?: string
}>()

const groups = computed(() => systemGroups.map(({ category, entries }) => ({
  category,
  rows: entries.map(({ system }) => ({
    id: system.id, name: system.id === 'session' ? props.sessionLabel ?? system.name : system.name,
    count: props.counts[system.id] ?? '—',
  })),
})))
const columns: QTableColumn[] = [
  { name: 'name', label: 'システム', field: 'name', align: 'left' },
  { name: 'count', label: 'シート数', field: 'count', align: 'right' },
]
</script>

<template>
  <div v-for="group in groups" :key="group.category" class="system-catalog-group">
    <h3 class="system-catalog-category">{{ categoryLabel?.(group.category) ?? group.category }}</h3>
    <QTable dense flat row-key="id" :rows="group.rows" :columns="columns" :loading="loading"
      :dark="dark" :rows-per-page-options="[0]" class="catalog-table" hide-header hide-pagination>
      <template #body-cell-name="slot">
        <QTd :props="slot"><RouterLink class="catalog-row-link"
          :to="{ name: 'system', params: { systemId: slot.row.id } }">{{ slot.row.name }}</RouterLink></QTd>
      </template>
      <template #body-cell-count="slot">
        <QTd :props="slot" :aria-label="(countLabel ?? 'シート数') + ' ' + slot.value">{{ slot.value }}</QTd>
      </template>
    </QTable>
  </div>
</template>

<style scoped>
.system-catalog-group + .system-catalog-group { border-block-start: 1px solid var(--rule); }
.system-catalog-category {
  background: var(--sheet-heading, var(--heading));
  margin: 0;
  padding: 0.375rem 1rem;
  font-size: 0.875rem;
  font-weight: 650;
  line-height: 1.5;
}
.catalog-table :deep(td:first-child) { width: 100%; }
</style>
