<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { TableRow } from '../../src/core/contracts'
import ConfirmDialog from '../../src/ui/ConfirmDialog.vue'
import { formatCombination } from './effect-formula'

const props = defineProps<{ effects: readonly TableRow[] }>()
const emit = defineEmits<{ create: [combination: string] }>()
const dialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('dialog')
const selected = ref<string[]>([])
const choices = computed(() => props.effects.filter(effect =>
  typeof effect.effectId === 'string' && formatCombination([effect]),
))
const combination = computed(() => formatCombination(choices.value.filter(effect =>
  typeof effect.effectId === 'string' && selected.value.includes(effect.effectId),
)))

function open() {
  selected.value = []
  dialog.value?.open()
}

defineExpose({ open })
</script>

<template>
  <ConfirmDialog ref="dialog" title="組み合わせるエフェクトを選択" confirm-label="コンボを作成"
    neutral :confirm-disabled="!combination" @confirm="emit('create', combination)">
    <div class="effect-picker">
      <label v-for="effect in choices" :key="String(effect.effectId)">
        <input v-model="selected" type="checkbox" :value="effect.effectId" />
        {{ effect.name }}（Lv {{ effect.level ?? 0 }}）
      </label>
    </div>
  </ConfirmDialog>
</template>

<style scoped>
.effect-picker { display: grid; gap: 0.375rem; max-height: 50vh; overflow: auto; margin-block-start: 0.5rem; }
.effect-picker label { display: flex; gap: 0.5rem; align-items: center; cursor: pointer; }
.effect-picker input { accent-color: var(--sheet-focus, #4338ca); }
</style>