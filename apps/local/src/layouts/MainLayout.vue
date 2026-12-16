<script setup lang="ts">
defineProps<{
  wide?: boolean
  paper?: boolean
}>()
</script>

<template>
  <div v-if="$slots.toolbar" class="toolbar-band sticky top-0 z-10">
    <div class="mx-auto px-4 sm:px-8" :class="wide ? 'max-w-6xl' : 'max-w-4xl'">
      <slot name="toolbar" />
    </div>
  </div>
  <div class="mx-auto grid gap-5 p-4 sm:p-8"
    :class="[
      wide ? 'max-w-6xl' : 'max-w-4xl',
      { 'sheet-paper-edge bg-[var(--paper)]': paper },
    ]">
    <main class="grid min-w-0 gap-5">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.toolbar-band {
  border-block: 1px solid var(--sheet-divider, #cbd5e1);
  background: var(--sheet-surface, #f1f5f9);
  box-shadow: 0 2px 4px rgb(15 23 42 / 8%);
}
</style>
