<script setup lang="ts">
import { nextTick, onUnmounted, ref, useId } from 'vue'
import type { Cell, Input } from '../core/contracts'
import CellInput from './CellInput.vue'

const props = defineProps<{
  /** 入力と編集ボタンのラベル。 */
  label: string
  value: Cell
  kind: Input
  suggestions?: readonly string[]
}>()
const emit = defineEmits<{ save: [value: Cell] }>()
const trigger = ref<HTMLButtonElement>()
const panel = ref<HTMLElement>()
const draft = ref<Cell>(null)
const open = ref(false)
const panelId = useId()

function positionPanel() {
  if (!trigger.value || !panel.value?.matches(':popover-open')) return
  const anchor = trigger.value.getBoundingClientRect()
  const { width, height } = panel.value.getBoundingClientRect()
  const left = Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8))
  const fitsBelow = anchor.bottom + height + 12 <= window.innerHeight
  const top = fitsBelow ? anchor.bottom + 4 : Math.max(8, anchor.top - height - 4)
  Object.assign(panel.value.style, { left: `${left}px`, top: `${top}px` })
}

async function openEditor() {
  if (!panel.value || panel.value.matches(':popover-open')) return
  draft.value = props.value
  await nextTick()
  if (!panel.value || panel.value.matches(':popover-open')) return
  panel.value.showPopover()
  positionPanel()
  panel.value.querySelector<HTMLElement>('input, textarea')?.focus()
}

function trackOpen(event: ToggleEvent) {
  open.value = event.newState === 'open'
  if (open.value) {
    window.addEventListener('resize', positionPanel)
    window.addEventListener('scroll', positionPanel, true)
  } else stopTracking()
}

function stopTracking() {
  window.removeEventListener('resize', positionPanel)
  window.removeEventListener('scroll', positionPanel, true)
}

function closeEditor() {
  panel.value?.hidePopover()
  trigger.value?.focus()
}

function save() {
  emit('save', draft.value)
  closeEditor()
}

onUnmounted(stopTracking)
</script>

<template>
  <button ref="trigger" type="button" class="cell-editor__trigger" :aria-label="`${label}を編集`"
    aria-haspopup="dialog" :aria-expanded="open" :aria-controls="panelId" @click="openEditor">
    {{ value == null || value === '' ? '未入力' : value }}
  </button>
  <div :id="panelId" ref="panel" class="cell-editor" popover="auto" role="dialog" :aria-label="`${label}を編集`"
    @toggle="trackOpen">
    <form @submit.prevent="save">
      <span class="cell-editor__label">{{ label }}</span>
      <CellInput :label="label" :kind="kind" :suggestions="suggestions" :value="draft" compact @change="draft = $event" />
      <div class="cell-editor__actions">
        <button type="button" @click="closeEditor">取消</button>
        <button type="submit">確定</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.cell-editor__trigger {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-decoration: underline dotted;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
.cell-editor {
  box-sizing: border-box;
  position: fixed;
  inset: auto;
  margin: 0;
  width: min(17rem, calc(100vw - 16px));
  max-height: calc(100dvh - 16px);
  overflow: auto;
  padding: 0.625rem;
  border: 1px solid var(--sheet-border, #c8beb5);
  border-radius: 0.125rem 0.25rem 0.25rem 0.25rem;
  background: var(--overlay-surface, #fffdf9);
  color: var(--sheet-foreground, #342d2b);
  box-shadow: 0 0.25rem 0.875rem #2019272b;
  font: 0.875rem/1.4 system-ui, sans-serif;
}
.cell-editor form { display: grid; gap: 0.375rem; }
.cell-editor__label { font-weight: 650; }
.cell-editor__actions { display: flex; justify-content: end; gap: 0.25rem; }
.cell-editor__actions button {
  border: 1px solid var(--sheet-column-divider, #95857c);
  border-radius: 0.25rem;
  padding: 0.125rem 0.5rem;
  background: var(--sheet-label, #f6f0eb);
  color: inherit;
  font: inherit;
}
button:focus-visible { outline: 2px solid var(--sheet-focus, #86566a); outline-offset: 2px; }
</style>
