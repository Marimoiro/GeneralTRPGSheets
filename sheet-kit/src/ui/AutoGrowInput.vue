<script setup lang="ts">
import { QInput } from 'quasar'

defineProps<{ value: string; label: string; caption?: string }>()
const emit = defineEmits<{ change: [value: string] }>()
</script>

<template>
  <QInput class="sheet-q-field" dense outlined autogrow type="textarea" :rows="1"
    :label="caption ?? label" :aria-label="label" :model-value="value"
    @update:model-value="emit('change', String($event ?? ''))" />
</template>