<script setup lang="ts">
import { QBtn } from 'quasar'

defineProps<{ label: string; disable?: boolean }>()
</script>

<template>
  <QBtn class="sheet-button" type="button" dense flat no-caps :label="label" :disable="disable" />
</template>

<style scoped>
.sheet-button {
  min-block-size: 1.5rem;
  border: 1px solid var(--sheet-column-divider, #95857c);
  border-radius: 0.25rem;
  padding: 0.125rem 0.25rem;
  background: var(--sheet-surface, #fffdf9);
  color: var(--sheet-foreground, #342d2b);
  font: inherit;
}

.sheet-button:focus-visible {
  outline: 2px solid var(--sheet-focus, #86566a);
  outline-offset: 1px;
}
</style>
