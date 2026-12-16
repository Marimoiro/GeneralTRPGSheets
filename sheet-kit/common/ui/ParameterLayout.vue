<script setup lang="ts">
defineSlots<{ default(): unknown }>()
</script>

<template>
  <div class="parameter-layout">
    <div class="parameter-layout__grid">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.parameter-layout {
  container-type: inline-size;
}

.parameter-layout__grid {
  display: grid;
  gap: 0.625rem;
  align-items: start;
}

@container (min-width: 48rem) {
  .parameter-layout__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
