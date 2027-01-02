<script setup lang="ts">
defineSlots<{ default(): unknown; aside?(): unknown }>()
</script>

<template>
  <div class="parameter-layout">
    <div class="parameter-layout__grid" :class="{ 'parameter-layout__grid--aside': $slots.aside }">
      <slot />
      <slot name="aside" />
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
.parameter-layout__grid--aside:has(> details:not([open])) { grid-template-columns: minmax(0, 1fr); }
.parameter-layout__grid--aside > details:not([open]) ~ * { display: none; }

@container (min-width: 48rem) {
  .parameter-layout__grid:not(.parameter-layout__grid--aside) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@container (min-width: 36rem) {
  .parameter-layout__grid--aside { grid-template-columns: minmax(0, 1fr) minmax(9rem, 28%); }
}
</style>
