<script setup lang="ts">
withDefaults(defineProps<{ src?: string; alt: string; aspectRatio?: string }>(), { aspectRatio: '3 / 4' })
</script>

<template>
  <figure class="image-frame" :style="{ aspectRatio }">
    <img v-if="src" :src="src" :alt="alt">
    <span v-else><slot>画像なし</slot></span>
  </figure>
</template>

<style scoped>
.image-frame {
  display: grid;
  place-items: center;
  overflow: hidden;
  margin: 0;
  border: 1px solid var(--sheet-border, #c8beb5);
  border-radius: 0.125rem 0.25rem 0.25rem 0.25rem;
  background: var(--sheet-label, #f6f0eb);
  color: var(--sheet-muted, #635651);
  font-size: 0.8125rem;
}
.image-frame img { width: 100%; height: 100%; min-height: 0; object-fit: contain; }
</style>
