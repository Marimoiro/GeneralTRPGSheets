<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ title: string }>()
const heading = useId()
</script>

<template>
  <section class="catalog-panel" :aria-labelledby="heading">
    <h2 :id="heading">{{ title }}</h2>
    <slot />
  </section>
</template>

<style scoped>
.catalog-panel > h2 {
  margin: 0;
  line-height: 1.4;
  padding: 0.625rem 0.875rem;
  border-bottom: 1px solid var(--rule);
  background: var(--heading);
  font-size: 0.9375rem;
  font-weight: 650;
}
</style>
