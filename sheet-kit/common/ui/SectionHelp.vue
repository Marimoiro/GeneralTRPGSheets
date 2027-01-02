<script setup lang="ts">
import { ref } from 'vue'
import { QMenu } from 'quasar'

defineProps<{ title: string; help: string }>()
const open = ref(false)
const pinned = ref(false)

function pin() {
  pinned.value = true
  open.value = true
}
</script>

<template>
  <button type="button" class="section-help" :aria-label="title + 'の説明'" :aria-expanded="open"
    @pointerenter="$event.pointerType === 'mouse' && (open = true)"
    @pointerleave="!pinned && (open = false)"
    @click.stop.prevent="pin">
    <span aria-hidden="true">?</span>
    <QMenu v-model="open" no-parent-event no-focus no-refocus anchor="bottom right" self="top right"
      :offset="[0, 4]" max-width="min(22rem, 90vw)" class="q-pa-sm text-body2" @before-hide="pinned = false">
      {{ help }}
    </QMenu>
  </button>
</template>

<style scoped>
.section-help {
  position: absolute;
  inset-inline-end: .25rem;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: help;
}
.section-help span {
  border: 1.5px solid currentColor;
  border-radius: 50%;
  width: 1rem;
  height: 1rem;
  font: 700 .75rem/1 sans-serif;
  display: grid;
  place-items: center;
}
.section-help:hover, .section-help[aria-expanded="true"] { color: var(--q-primary); }
</style>
