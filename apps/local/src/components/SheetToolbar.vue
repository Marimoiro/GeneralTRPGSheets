<script setup lang="ts">
import { QIcon, QTooltip } from 'quasar'
import { useSystemText } from '@general-trpg-sheets/sheet-kit/i18n'
import { matCheck, matEdit, matFileDownload, matFileUpload, matSchedule, matSave, matVisibility } from '@quasar/extras/material-icons'

defineProps<{
  systemId: string
  sheetId: string
  editing: boolean
  canEdit: boolean
  newSheet?: boolean
  guest?: boolean
  preview?: boolean
  busy: boolean
  invalid: boolean
  saveState: 'saved' | 'saving' | 'unsaved'
  status: string
}>()

const t = useSystemText()
const saveStates = {
  saved: { icon: matCheck, label: '保存済み' },
  saving: { icon: matSchedule, label: '保存中…' },
  unsaved: { icon: matEdit, label: '未保存' },
}

const emit = defineEmits<{ save: []; download: []; import: []; togglePreview: [] }>()
</script>

<template>
  <Teleport defer to="#sheet-toolbar">
    <div class="sheet-toolbar" role="group" :aria-label="t('toolbar', 'シート操作')">
      <button v-if="editing" class="catalog-primary" type="button"
        :disabled="busy || invalid" @click="emit('save')">
        <QIcon :name="matSave" size="var(--sheet-action-icon-size)" /><span>{{ guest ? t('loginSave', 'ログインして保存') : t('save', '保存') }}</span>
      </button>
      <button type="button" class="sheet-export-action" :aria-label="t('export', '出力')" :disabled="busy || invalid" @click="emit('download')">
        <QIcon :name="matFileDownload" size="var(--sheet-action-icon-size)" /><span class="sheet-export-label">{{ t('export', '出力') }}</span>
        <QTooltip :delay="350">{{ t('export', '出力') }}</QTooltip>
      </button>
      <button v-if="editing" class="sheet-import-action" type="button" :aria-label="t('import', '読み込み')"
        :disabled="busy" @click="emit('import')">
        <QIcon :name="matFileUpload" size="var(--sheet-action-icon-size)" />
        <span class="sheet-import-label">{{ t('import', '読み込み') }}</span>
        <QTooltip :delay="350">{{ t('import', '読み込み') }}</QTooltip>
      </button>
      <button v-if="newSheet" type="button" :disabled="busy" @click="emit('togglePreview')">
        <QIcon :name="preview ? matEdit : matVisibility" size="var(--sheet-action-icon-size)" />
        <span>{{ preview ? t('edit', '編集') : t('view', '閲覧') }}</span>
        <QTooltip :delay="350">{{ preview ? t('back', '編集に戻る') : t('preview', '保存せずにプレビュー') }}</QTooltip>
      </button>
      <RouterLink v-else-if="editing || canEdit" class="sheet-route-link"
        :to="{ name: editing ? 'sheet' : 'sheet-edit', params: { systemId, sheetId } }">
        <QIcon :name="editing ? matVisibility : matEdit" size="var(--sheet-action-icon-size)" />
        <span>{{ editing ? t('view', '閲覧') : t('edit', '編集') }}</span>
      </RouterLink>
      <span v-if="editing" class="sheet-save-state" :class="{ 'is-unsaved': saveState === 'unsaved' }" role="status">
        <QIcon :name="saveStates[saveState].icon" size="1rem" />
        {{ guest && saveState === 'unsaved' ? t('guest', 'ゲスト編集中') : t(saveState, saveStates[saveState].label) }}
      </span>
      <span role="status" class="sheet-toolbar-status" :title="status">{{ status }}</span>
    </div>
  </Teleport>
</template>

<style scoped>
.sheet-toolbar {
  --sheet-action-icon-size: 1.125rem;
  --toolbar-selected: var(--sheet-heading, #dbeafe);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 0.25rem;
  min-width: 0;
  padding: 0.25rem 0.5rem;
  color: var(--sheet-foreground, #0f172a);
}
.sheet-toolbar :is(button, .sheet-route-link) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  flex: none;
  min-block-size: 2.5rem;
  padding-inline: 0.5rem;
  font-size: 0.8125rem;
  white-space: nowrap;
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
.sheet-save-state {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding-inline: 0.25rem;
  font-size: 0.75rem;
  white-space: nowrap;
}
.sheet-save-state.is-unsaved { color: #a84300; font-weight: 650; }
.sheet-theme[data-mode="dark"] .sheet-save-state.is-unsaved { color: #ffb56b; }
.sheet-toolbar-status { font-size: 0.75rem; overflow-wrap: anywhere; }
.sheet-toolbar-status:empty { display: none; }
.sheet-toolbar button:focus-visible { outline: 2px solid var(--sheet-focus, #2563eb); outline-offset: -2px; }
@media (max-width: 44rem) {
  .sheet-toolbar { --sheet-action-icon-size: 1rem; padding-inline: 0; gap: 0.125rem; }
  .sheet-toolbar :is(button, .sheet-route-link) {
    padding-inline: 0.1875rem;
    gap: 0.125rem;
    font-size: 0.75rem;
  }
  .sheet-save-state { gap: 0.125rem; padding-inline: 0; }
  .sheet-toolbar .sheet-import-action { min-inline-size: 1.875rem; }
  .sheet-import-label { display: none; }
}
@media (max-width: 23rem) {
  .sheet-toolbar .sheet-export-action { min-inline-size: 1.875rem; }
  .sheet-export-label { display: none; }
}
@media (max-width: 22rem) {
  .sheet-toolbar :is(button, .sheet-route-link) { padding-inline: 0.125rem; }
  .sheet-save-state .q-icon { display: none; }
}
</style>
