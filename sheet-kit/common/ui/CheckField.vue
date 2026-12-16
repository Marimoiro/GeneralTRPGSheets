<script setup lang="ts">
withDefaults(defineProps<{ label: string; showLabel?: boolean }>(), { showLabel: true })
const checked = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="check-field">
    <input v-model="checked" type="checkbox" :aria-label="label">
    <span v-if="showLabel">{{ label }}</span>
  </label>
</template>

<style scoped>
.check-field { display: inline-flex; align-items: center; gap: 0.375rem; }
.check-field input { width: 1rem; height: 1rem; margin: 0; accent-color: var(--sheet-focus, #86566a); }
.check-field input:focus-visible { outline: 2px solid var(--sheet-focus, #86566a); outline-offset: 2px; }
</style>
