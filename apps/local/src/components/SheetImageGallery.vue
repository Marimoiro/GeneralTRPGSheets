<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { ImageCarousel, type Sheet, type SheetImage } from '@general-trpg-sheets/sheet-kit'
import ProfileImageDialog from './ProfileImageDialog.vue'

const props = defineProps<{ sheet: Sheet; editing: boolean }>()
const emit = defineEmits<{ change: [images: SheetImage[]]; reading: [reading: boolean] }>()
const images = computed(() => props.sheet.images ?? [])
const dialog = useTemplateRef<InstanceType<typeof ProfileImageDialog>>('dialog')
</script>

<template>
  <aside v-if="editing || images.length" class="image-gallery" aria-label="プロフィール画像">
    <h2 class="gallery-title">プロフィール画像</h2>
    <ImageCarousel v-if="images.length" :images="images" class="gallery-view" />
    <button v-if="editing" type="button" class="gallery-preview" :class="{ 'gallery-preview--empty': !images.length }"
      :aria-label="images.length ? undefined : 'プロフィール画像を追加'"
      :title="images.length ? undefined : 'プロフィール画像を追加'" aria-haspopup="dialog" @click="dialog?.open()">
      <span v-if="images.length">画像を管理（{{ images.length }}枚）</span>
      <span v-else aria-hidden="true">＋</span>
    </button>
    <ProfileImageDialog v-if="editing" ref="dialog" :sheet="sheet" @change="emit('change', $event)" @reading="emit('reading', $event)" />
  </aside>
</template>

<style scoped>
.image-gallery { display: grid; min-width: 0; overflow: clip; border: 1px solid var(--sheet-border); border-radius: 0.25rem; background: var(--sheet-surface); }
.gallery-title {
  border-bottom: 1px solid var(--sheet-border);
  padding: 0.375rem 0.625rem;
  background: var(--sheet-heading);
  font-size: 0.875rem;
  font-weight: 650;
  line-height: 1.4;
  letter-spacing: normal;
}
.gallery-preview { margin: 0.5rem; border: 1px solid var(--sheet-border); padding: 0.5rem; font-size: 0.875rem; }
.gallery-preview--empty { display: grid; place-items: center; min-height: 7rem; border-style: dashed; font-size: 1.25rem; }
.gallery-preview:hover { background: var(--sheet-label); }
.gallery-view { padding: 0.5rem; }

/* Match ParameterLayout's two-column breakpoint. Let the profile size the row. */
@container (min-width: 36rem) {
  .image-gallery {
    align-self: stretch;
    grid-template-rows: auto minmax(0, 1fr) auto;
  }
  .gallery-preview--empty { min-height: 0; }
  .gallery-view {
    min-height: 4rem;
    contain: size;
  }
  .gallery-view :deep(.image-carousel__frame) {
    height: 100%;
    max-height: none;
    aspect-ratio: auto;
  }
}
</style>
