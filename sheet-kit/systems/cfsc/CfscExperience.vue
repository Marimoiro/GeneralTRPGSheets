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
    <small v-if="editing" class="cf-rates">
      <span>基本能力値：現在値×2点</span>
      <span>戦闘能力値：（現在値＋5）×2点</span>
      <span>特技：5点/Lv（自動取得はLv1無料）</span>
      <span>ブランチ：0点／10点</span>
      <span>Sブランチ：5点</span>
      <span>自動取得：0点</span>
    </small>
  </Section>
</template>

<style scoped>
.cf-adjust { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .375rem; }
.cf-cost { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem .85rem; font-size: .8125rem; }
.cf-cost b { font-size: .95rem; margin-inline-start: .25rem; }
.cf-cost strong { margin-inline-start: auto; }
.cf-rates { display: flex; flex-wrap: wrap; gap: .125rem .875rem; }
</style>
