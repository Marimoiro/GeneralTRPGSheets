<script setup lang="ts">
import { computed, ref } from 'vue'
import { SheetView, createValidator, type Blueprint, type Sheet, type SheetData } from '@general-trpg-sheets/sheet-kit'

const props = defineProps<{ blueprint: Blueprint; sheet: Sheet }>()
const mode = ref<'edit' | 'display'>('edit')
const validate = createValidator(props.blueprint)
const problems = computed(() => validate(props.sheet))

function update(key: string, value: SheetData[string]) {
  props.sheet.data[key] = value
}
</script>

<template>
  <div class="flex gap-2" aria-label="ビュー">
    <button v-for="tab in (['edit', 'display'] as const)" :key="tab" type="button"
      :aria-pressed="mode === tab" class="rounded-lg border px-4 py-2"
      :class="mode === tab ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-slate-300 bg-white'"
      @click="mode = tab">{{ tab === 'edit' ? '編集' : '表示' }}</button>
  </div>
  <ul v-if="problems.length" class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm" aria-label="スキーマエラー">
    <li v-for="problem in problems" :key="problem">{{ problem }}</li>
  </ul>
  <SheetView :nodes="mode === 'edit' ? blueprint.editView : blueprint.displayView" :data="sheet.data"
    :readonly="mode === 'display'" @change="update" />
  <p class="text-sm text-slate-600">入力は開発プレビュー中だけ保持されます。ファイル保存は未実装です。</p>
</template>
