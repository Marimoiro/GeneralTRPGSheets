<script setup lang="ts">
import { computed, ref } from 'vue'
import { SheetView, createValidator, type Blueprint, type Sheet, type SheetData } from '@general-trpg-sheets/sheet-kit'
import { systems } from '@general-trpg-sheets/sheet-kit/systems'

function initial(blueprint: Blueprint): Sheet {
  return { systemId: blueprint.id, blueprintVersion: blueprint.version, data: structuredClone(blueprint.initialData) }
}
const selected = ref(systems[0].id)
const mode = ref<'edit' | 'display'>('edit')
const drafts = ref(Object.fromEntries(systems.map(system => [system.id, initial(system)])))
const validators = new Map(systems.map(system => [system.id, createValidator(system)]))
const blueprint = computed(() => systems.find(system => system.id === selected.value)!)
const sheet = computed(() => drafts.value[selected.value])
const problems = computed(() => validators.get(selected.value)!(sheet.value))

function update(key: string, value: SheetData[string]) {
  sheet.value.data = { ...sheet.value.data, [key]: value }
}
</script>

<template>
  <main class="mx-auto grid max-w-4xl gap-5 p-4 sm:p-8">
    <header class="grid gap-3 border-b border-slate-300 pb-4">
      <p class="text-sm font-medium text-indigo-700">ローカル開発</p>
      <h1 class="text-2xl font-bold">General TRPG Sheets</h1>
      <div class="flex flex-wrap items-end justify-between gap-3">
        <label class="grid gap-1 text-sm">
          システム
          <select v-model="selected" class="rounded-lg border border-slate-300 bg-white px-3 py-2">
            <option v-for="system in systems" :key="system.id" :value="system.id">{{ system.name }}</option>
          </select>
        </label>
        <div class="flex gap-2" aria-label="ビュー">
          <button v-for="tab in (['edit','display'] as const)" :key="tab" type="button"
            :aria-pressed="mode === tab" class="rounded-lg border px-4 py-2"
            :class="mode === tab ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-slate-300 bg-white'"
            @click="mode = tab">{{ tab === 'edit' ? '編集' : '表示' }}</button>
        </div>
      </div>
    </header>
    <ul v-if="problems.length" class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm" aria-label="スキーマエラー">
      <li v-for="problem in problems" :key="problem">{{ problem }}</li>
    </ul>
    <SheetView :nodes="mode === 'edit' ? blueprint.editView : blueprint.displayView" :data="sheet.data"
      :readonly="mode === 'display'" @change="update" />
    <p class="text-sm text-slate-600">入力は開発プレビュー中だけ保持されます。ファイル保存は未実装です。</p>
  </main>
</template>
