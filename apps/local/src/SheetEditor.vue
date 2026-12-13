<script lang="ts">
const restoredDrafts = new WeakSet()
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { SheetView, createValidator, type Blueprint, type Sheet, type SheetData } from '@general-trpg-sheets/sheet-kit'
import { ensureEffectIds, updateDx3rdSheetData, withDx3rdSheetData } from '@general-trpg-sheets/sheet-kit/systems'

const props = withDefaults(defineProps<{
  blueprint: Blueprint
  sheet: Sheet
  sheetId: string
  initialMode?: 'edit' | 'display'
}>(), {
  initialMode: 'edit',
})
const mode = ref(props.initialMode)
const validate = createValidator(props.blueprint)
const problems = computed(() => validate(props.sheet))
const viewData = computed(() => props.blueprint.id === 'dx3rd' ? withDx3rdSheetData(props.sheet.data) : props.sheet.data)
const storageKey = JSON.stringify(['GeneralTRPGSheets.sheet', props.sheet.systemId, props.sheetId, props.sheet.blueprintVersion])
const status = ref('')

function restore() {
  if (restoredDrafts.has(props.sheet)) return
  restoredDrafts.add(props.sheet)
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw === null) return
    const saved: Sheet = JSON.parse(raw)
    if (validate(saved).length) throw new Error()
    props.sheet.data = saved.data
  } catch {
    status.value = '保存したシートを読み込めませんでした。'
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(props.sheet))
    status.value = '保存しました'
  } catch {
    status.value = '保存できませんでした。'
  }
}

restore()
if (props.blueprint.id === 'dx3rd') ensureEffectIds(props.sheet.data)

function update(key: string, value: SheetData[string]) {
  status.value = ''
  if (props.blueprint.id === 'dx3rd') {
    updateDx3rdSheetData(props.sheet.data, key, value)
  } else {
    props.sheet.data[key] = value
  }
}
</script>

<template>
  <Teleport defer to="#sheet-toolbar">
    <div class="sheet-toolbar" role="group" aria-label="シート操作">
      <button type="button" :disabled="problems.length > 0" @click="save">保存</button>
      <div class="sheet-mode" role="group" aria-label="編集・表示">
        <button v-for="tab in (['edit', 'display'] as const)" :key="tab" type="button"
          :aria-pressed="mode === tab" @click="mode = tab">{{ tab === 'edit' ? '編集' : '表示' }}</button>
      </div>
      <span role="status" class="sheet-toolbar-status">{{ status }}</span>
    </div>
  </Teleport>
  <ul v-if="problems.length" class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm" aria-label="スキーマエラー">
    <li v-for="problem in problems" :key="problem">{{ problem }}</li>
  </ul>
  <SheetView :nodes="mode === 'edit' ? blueprint.editView : blueprint.displayView" :data="viewData"
    :readonly="mode === 'display'" @change="update" />
</template>

<style scoped>
.sheet-toolbar {
  --toolbar-divider: var(--sheet-divider, #cbd5e1);
  --toolbar-selected: var(--sheet-heading, #dbeafe);
  display: flex;
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
  padding: 0.25rem 0.5rem;
  color: var(--sheet-foreground, #0f172a);
}
.sheet-mode {
  display: flex;
  flex: none;
  gap: 0.125rem;
  padding-inline: 0.375rem;
  border-inline-start: 1px solid var(--toolbar-divider);
}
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
