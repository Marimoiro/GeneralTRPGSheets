<script setup lang="ts">
import { computed } from 'vue'
import type { Cell, SheetData } from '../../common/core/contracts'
import CellInput from '../../common/ui/CellInput.vue'
import Section from '../../common/ui/Section.vue'
import { calculate } from './rules'

const props = defineProps<{ data: SheetData; editing: boolean }>()
const emit = defineEmits<{ change: [key: string, value: Cell] }>()
const result = computed(() => calculate(props.data))
const stock = computed(() => result.value.stockPoints)
const currentSociety = computed(() => result.value.stats.find(stat => stat.key === 'society')?.total)
const labels = { initial: '初期', abilities: '能力値', branches: 'ミーム・ブランチ', powers: '特技', stock: '常備化', paths: 'パス変更', adjustment: '補正' }
const adjustments = { pathChanges: 'パス変更回数', xpMod: '経験点補正' }
</script>

<template>
  <Section title="常備化ポイント" density="compact">
    <table aria-label="常備化ポイント">
      <thead><tr><th>初期作成時社会</th><th>初期常備P</th><th>補正</th><th>使用</th><th>残り</th></tr></thead>
      <tbody><tr>
        <td>
          <CellInput v-if="editing" compact kind="number" label="初期作成時社会"
            :value="typeof data.creationSociety === 'number' ? data.creationSociety : null"
            :placeholder="String(currentSociety ?? '—')" @change="emit('change', 'creationSociety', $event)" />
          <template v-else>{{ stock.creationSociety ?? '—' }}</template>
        </td>
        <td>{{ stock.initial ?? '—' }}</td>
        <td>
          <CellInput v-if="editing" compact kind="number" label="常備化ポイントの補正"
            :value="typeof data.stockMod === 'number' ? data.stockMod : null" @change="emit('change', 'stockMod', $event)" />
          <template v-else>{{ stock.adjustment }}</template>
        </td>
        <td>{{ stock.spent }}</td>
        <td><b>{{ stock.remaining ?? '—' }}</b></td>
      </tr></tbody>
    </table>
    <small v-if="editing">空欄なら現在の【社会】×3。成長前に作成時の【社会】を入力すると固定できます。超過分は1点につき経験点1点です。</small>
  </Section>
  <Section title="使用経験点" density="compact" collapsible>
    <div v-if="editing" class="cf-adjust">
      <CellInput v-for="(label, key) in adjustments" :key="key" floating-label :label="label" kind="number"
        :value="typeof data[key] === 'number' ? data[key] : null" @change="emit('change', key, $event)" />
    </div>
    <div class="cf-cost">
      <span v-for="(value, key) in result.xp" :key="key">{{ labels[key] }} <b>{{ value ?? '—' }}</b></span>
      <strong>合計 {{ result.totalXp ?? '—' }} 点</strong>
    </div>
    <small v-if="editing" class="cf-rates">
      <span>成長前の値＝初期値＋成長済みの分</span>
      <span>基本能力値：成長前の値×2点</span>
      <span>戦闘能力値：（成長前の値＋5）×2点</span>
      <span>特技：5点/Lv（自動取得はLv1無料）</span>
      <span>ブランチ：0点／10点</span>
      <span>Sブランチ：5点</span>
      <span>自動：Sブランチ／自動取得：0点</span>
    </small>
  </Section>
</template>

<style scoped>
table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: .8125rem; }
th, td { padding: .125rem .25rem; border: 1px solid var(--sheet-divider); text-align: center; }
th { background: var(--sheet-heading); text-align: start; white-space: nowrap; }
th:first-child { width: 6.75rem; }
th:nth-child(2) { width: 5rem; }
td :deep(input::placeholder) { color: var(--muted); opacity: .7; }
td :deep(input[type=number]) { text-align: center; appearance: textfield; min-width: 0; width: 100%; }
td :deep(input::-webkit-inner-spin-button) { appearance: none; }
.cf-adjust { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .375rem; }
.cf-cost { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem .85rem; font-size: .8125rem; }
.cf-cost b { font-size: .95rem; margin-inline-start: .25rem; }
.cf-cost strong { margin-inline-start: auto; }
.cf-rates { display: flex; flex-wrap: wrap; gap: .125rem .875rem; }
</style>
