<script setup lang="ts">
import { computed } from 'vue'
import type { Cell, SheetData } from '../../common/core/contracts'
import CellInput from '../../common/ui/CellInput.vue'
import Section from '../../common/ui/Section.vue'
import { calculate } from './rules'

const props = defineProps<{ data: SheetData; editing: boolean }>()
const emit = defineEmits<{ change: [key: string, value: Cell] }>()
const result = computed(() => calculate(props.data))
const labels = { initial: '初期', abilities: '能力値', branches: 'ミーム・ブランチ', powers: '特技', stock: '常備化', paths: 'パス変更', adjustment: '補正' }
const adjustments = { pathChanges: 'パス変更回数', xpMod: '経験点補正' }
</script>

<template>
  <Section title="使用経験点" density="compact" collapsible>
    <div v-if="editing" class="cf-adjust">
      <CellInput v-for="(label, key) in adjustments" :key="key" floating-label :label="label" kind="number"
        :value="typeof data[key] === 'number' ? data[key] : null" @change="emit('change', key, $event)" />
    </div>
    <div class="cf-cost">
      <span v-for="(value, key) in result.xp" :key="key">{{ labels[key] }} <b>{{ value }}</b></span>
      <strong>合計 {{ result.totalXp ?? '—' }} 点</strong>
    </div>
    <small v-if="editing">
      「能力値用」と「-」のブランチだけを数えます。最初の2つのミームはそれぞれ最初のブランチが0点です。同じミームの追加ブランチと、3つ目以降のミームの最初のブランチは各10点です。Sブランチは5点、自動取得は0点です。<br>
      特技は1Lvにつき5点で、自動取得はLv1が無料です。各特技の経験点補正を加算します。
    </small>
  </Section>
</template>

<style scoped>
.cf-adjust { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .375rem; }
.cf-cost { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem .85rem; font-size: .8125rem; }
.cf-cost b { font-size: .95rem; margin-inline-start: .25rem; }
.cf-cost strong { margin-inline-start: auto; }
</style>
