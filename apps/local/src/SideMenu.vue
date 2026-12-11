<script setup lang="ts">
defineProps<{ systemId?: string }>()
</script>

<template>
  <nav aria-label="ページ移動" class="side-menu flex flex-wrap gap-x-4 gap-y-2 text-sm xl:flex-col xl:items-start">
    <RouterLink :to="{ name: 'index' }" class="underline">システム一覧</RouterLink>
    <RouterLink v-if="systemId" :to="{ name: 'system', params: { systemId } }" class="underline">シート一覧</RouterLink>
  </nav>
</template>

<style scoped>
.side-menu a { color: var(--accent, #4338ca); }
</style>
