<script setup lang="ts">
import { useTemplateRef } from 'vue'

defineProps<{
  systemId: string
  sheetId: string
  editing: boolean
  busy: boolean
  invalid: boolean
  status: string
}>()

const emit = defineEmits<{ save: []; download: []; upload: [file: File] }>()
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')

function selectFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) emit('upload', file)
}
</script>

<template>
  <Teleport defer to="#sheet-toolbar">
    <div class="sheet-toolbar" role="group" aria-label="シート操作">
      <button v-if="editing" type="button" :disabled="busy || invalid" @click="emit('save')">保存</button>
      <button type="button" :disabled="busy || invalid" @click="emit('download')">JSON書き出し</button>
      <button v-if="editing" type="button" :disabled="busy" @click="fileInput?.click()">JSON読み込み</button>
      <input ref="fileInput" type="file" hidden accept=".json,application/json" @change="selectFile" />
      <RouterLink class="sheet-route-link"
        :to="{ name: editing ? 'sheet' : 'sheet-edit', params: { systemId, sheetId } }">
        {{ editing ? '閲覧' : '編集' }}
      </RouterLink>
      <span role="status" class="sheet-toolbar-status">{{ status }}</span>
    </div>
  </Teleport>
</template>

<style scoped>
.sheet-toolbar {
  --toolbar-divider: var(--sheet-divider, #cbd5e1);
  --toolbar-selected: var(--sheet-heading, #dbeafe);
  display: flex;
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
  flex-wrap: wrap;
  padding: 0.25rem 0.5rem;
  color: var(--sheet-foreground, #0f172a);
}
.sheet-route-link { padding: 0.25rem 0.625rem; text-decoration: underline; }
.sheet-toolbar button {
  flex: none;
  border: 1px solid transparent;
  border-radius: 0.1875rem;
  padding: 0.25rem 0.625rem;
  font-size: 0.875rem;
  white-space: nowrap;
}
.sheet-toolbar button:not(:disabled):hover {
  background: color-mix(in srgb, var(--toolbar-selected) 50%, transparent);
}
.sheet-toolbar button[aria-pressed="true"],
.sheet-toolbar button[aria-pressed="true"]:hover {
  border-color: var(--sheet-border, #93c5fd);
  background: var(--toolbar-selected);
  font-weight: 650;
}
.sheet-toolbar button:disabled { opacity: 0.5; }
.sheet-toolbar-status { margin-inline-start: auto; font-size: 0.75rem; }
.sheet-toolbar button:focus-visible { outline: 2px solid var(--sheet-focus, #2563eb); outline-offset: -2px; }
</style>
