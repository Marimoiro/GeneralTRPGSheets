<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'

const props = defineProps<{ title: string; message?: string; cancelLabel?: string; confirmLabel: string; confirmDisabled?: boolean; neutral?: boolean; keepOpenOnConfirm?: boolean }>()
const emit = defineEmits<{ confirm: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const id = useId()

function open() {
  if (!dialog.value || dialog.value.open) return
  dialog.value.returnValue = ''
  dialog.value.showModal()
}

function submit(event: SubmitEvent) {
  if (!props.keepOpenOnConfirm || !(event.submitter instanceof HTMLButtonElement) ||
      event.submitter.value !== 'confirm') return
  event.preventDefault()
  emit('confirm')
}

defineExpose({ open, close: () => dialog.value?.close() })
</script>

<template>
  <dialog ref="dialog" class="confirm-dialog" :aria-labelledby="`${id}-title`" :aria-describedby="message ? `${id}-message` : undefined"
    @close="dialog?.returnValue === 'confirm' && emit('confirm')">
    <h2 :id="`${id}-title`">{{ title }}</h2>
    <p v-if="message" :id="`${id}-message`">{{ message }}</p>
    <slot />
    <form method="dialog" @submit="submit">
      <button value="cancel" autofocus>{{ cancelLabel ?? 'キャンセル' }}</button>
      <button value="confirm" :disabled="confirmDisabled" :class="{ 'confirm-action': !neutral }">{{ confirmLabel }}</button>
    </form>
  </dialog>
</template>

<style scoped>
.confirm-dialog {
  max-width: min(24rem, calc(100% - 2rem));
  margin: auto;
  padding: 1rem;
  border: 1px solid var(--sheet-border, #cbd5e1);
  border-radius: 0.5rem;
  background: var(--sheet-surface, white);
  color: inherit;
}
.confirm-dialog::backdrop { background: rgb(15 23 42 / 45%); }
h2 { margin: 0; font-size: 1rem; font-weight: 650; }
p { margin: 0.5rem 0 1rem; font-size: 0.875rem; }
form { margin-block-start: 0.75rem; display: flex; justify-content: end; gap: 0.5rem; }
button { padding: 0.25rem 0.75rem; border: 1px solid var(--sheet-border, #cbd5e1); border-radius: 0.25rem; }
button:disabled { opacity: 0.5; }
.confirm-action { background: #b91c1c; border-color: #b91c1c; color: white; }
</style>
