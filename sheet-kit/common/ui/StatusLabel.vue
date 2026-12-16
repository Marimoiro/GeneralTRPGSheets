<script setup lang="ts">
defineProps<{ accent?: boolean }>()
defineSlots<{ default(): unknown }>()
</script>

<template>
  <span class="status-label" :class="{ 'status-label--accent': accent }"><slot /></span>
</template>

<style scoped>
.status-label {
  display: inline-block;
  padding: 0.0625rem 0.375rem;
  border-radius: 0.25rem;
  background: var(--sheet-heading, #eee6e3);
  color: var(--sheet-foreground, #342d2b);
  font-size: 0.75rem;
  white-space: nowrap;
}

.status-label--accent {
  color: var(--status-accent, #783953);
  background: color-mix(in srgb, var(--status-accent, #783953) 14%, var(--sheet-surface, #fffdf9));
}
</style>
