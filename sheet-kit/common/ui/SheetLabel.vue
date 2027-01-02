<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { QTooltip } from 'quasar'

const props = defineProps<{ label: string; shortLabel: string; inField?: boolean; hint?: string }>()
const target = ref<HTMLElement | true>(true)
const box = useTemplateRef('box')
const full = useTemplateRef('full')
const shortened = ref(false)
const tooltip = useTemplateRef('tooltip')
let dismiss: ReturnType<typeof setTimeout> | undefined
let observer: ResizeObserver | undefined

function onTap(event: MouseEvent) {
  if (!tooltip.value || !('pointerType' in event) || event.pointerType !== 'touch') return
  clearTimeout(dismiss)
  tooltip.value.show()
  dismiss = setTimeout(() => tooltip.value?.hide(), 1800)
}

onMounted(() => {
  if (typeof ResizeObserver === 'undefined') return
  const container = box.value!
  const text = full.value!
  if (props.inField) target.value = container.closest<HTMLElement>('.q-field') ?? true
  // Keep the full text measurable even while the abbreviation is shown.
  observer = new ResizeObserver(() => {
    shortened.value = text.getBoundingClientRect().width > container.getBoundingClientRect().width
  })
  observer.observe(container)
  observer.observe(text)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimeout(dismiss)
})
</script>

<template>
  <span ref="box" class="sheet-label" :class="{ 'sheet-label--short': shortened, 'has-tip': shortened || hint }"
    :tabindex="(shortened || hint) && !inField ? 0 : undefined" @click="onTap">
    <span ref="full" class="sheet-label__full">{{ label }}</span>
    <span aria-hidden="true" class="sheet-label__short">{{ shortLabel }}</span>
    <QTooltip v-if="shortened || hint" ref="tooltip" :target="target">{{ hint ? label + ' ＝ ' + hint : label }}</QTooltip>
  </span>
</template>

<style scoped>
/* Only the short text contributes to the minimum width of an auto-sized table column. */
.sheet-label { display: grid; position: relative; overflow: hidden; white-space: nowrap; }
.sheet-label__full { position: absolute; width: max-content; justify-self: start; }
.sheet-label__short { visibility: hidden; }
.has-tip { cursor: help; text-decoration: underline dotted; text-underline-offset: 2px; }
.sheet-label--short .sheet-label__short { visibility: visible; }
.sheet-label--short .sheet-label__full { opacity: 0; pointer-events: none; }
.sheet-label:focus-visible { outline: 2px solid var(--sheet-focus, #4338ca); outline-offset: -2px; }
.parameter__title .sheet-label__full { justify-self: center; }
</style>
