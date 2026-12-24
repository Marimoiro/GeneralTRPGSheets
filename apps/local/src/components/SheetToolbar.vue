<script setup lang="ts">
import { QIcon } from 'quasar'
import { matSave, matFileDownload, matFileUpload, matVisibility, matEdit } from '@quasar/extras/material-icons'

defineProps<{
  systemId: string
  sheetId: string
  editing: boolean
  canEdit: boolean
  busy: boolean
  invalid: boolean
  status: string
}>()

const emit = defineEmits<{ save: []; download: []; import: [] }>()
</script>

<template>
  <Teleport defer to="#sheet-toolbar">
    <div class="sheet-toolbar" role="group" aria-label="シート操作">
      <button v-if="editing" class="catalog-primary" type="button" title="保存" aria-label="保存"
        :disabled="busy || invalid" @click="emit('save')"><QIcon :name="matSave" size="1.125rem" /></button>
      <button type="button" title="エクスポート" aria-label="エクスポート"
        :disabled="busy || invalid" @click="emit('download')"><QIcon :name="matFileDownload" size="1.125rem" /></button>
      <button v-if="editing" type="button" title="インポート" aria-label="インポート"
        :disabled="busy" @click="emit('import')"><QIcon :name="matFileUpload" size="1.125rem" /></button>
      <RouterLink v-if="editing || canEdit" class="sheet-route-link"
        :title="editing ? '閲覧' : '編集'" :aria-label="editing ? '閲覧' : '編集'"
        :to="{ name: editing ? 'sheet' : 'sheet-edit', params: { systemId, sheetId } }">
        <QIcon :name="editing ? matVisibility : matEdit" size="1.125rem" />
      </RouterLink>
      <span role="status" class="sheet-toolbar-status" :title="status">{{ status }}</span>
    </div>
  </Teleport>
</template>

<style scoped>
.sheet-toolbar {
  --toolbar-divider: var(--sheet-divider, #cbd5e1);
  --toolbar-selected: var(--sheet-heading, #dbeafe);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.375rem;
  min-width: 0;
  padding: 0.25rem 0.5rem;
  color: var(--sheet-foreground, #0f172a);
}
.sheet-toolbar :is(button, .sheet-route-link) {
  display: inline-grid;
  place-items: center;
  flex: none;
  inline-size: 2.5rem;
  block-size: 2.5rem;
  border: 1px solid transparent;
  border-radius: 0.1875rem;
}
.sheet-toolbar :is(button:not(.catalog-primary, :disabled), .sheet-route-link):hover {
  background: color-mix(in srgb, var(--toolbar-selected) 50%, transparent);
}
.sheet-toolbar .catalog-primary:not(:disabled):hover { filter: brightness(0.92); }
.sheet-toolbar button[aria-pressed="true"],
.sheet-toolbar button[aria-pressed="true"]:hover {
  border-color: var(--sheet-border, #93c5fd);
  background: var(--toolbar-selected);
  font-weight: 650;
}
.sheet-toolbar button:disabled { opacity: 0.5; }
.sheet-toolbar-status { font-size: 0.75rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sheet-toolbar-status:empty { display: none; }
.sheet-toolbar button:focus-visible { outline: 2px solid var(--sheet-focus, #2563eb); outline-offset: -2px; }
</style>
