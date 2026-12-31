<script setup lang="ts">
import { computed } from 'vue'
import type { Cell, SheetData, TableRow } from '../../common/core/contracts'
import CellInput from '../../common/ui/CellInput.vue'
import Section from '../../common/ui/Section.vue'
import SheetButton from '../../common/ui/SheetButton.vue'
import { coronas, memes, branches } from './catalog'
import { basic, combat, calculate, keys, selectBranch } from './rules'

const props = defineProps<{ data: SheetData; editing: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
const result = computed(() => calculate(props.data))
const groups = computed(() => [
  { title: '基本能力値', names: basic, source: 'ミーム', stats: result.value.stats.slice(0, 5) },
  { title: '戦闘能力値', names: combat, source: 'ブランチ', stats: result.value.stats.slice(5) },
])
const coronaNames = coronas.map(c => c.name)
const memeNames = memes.map(m => m.name)
const list = computed<TableRow[]>(() => Array.isArray(props.data.branches) && props.data.branches.length
  ? props.data.branches : [{ meme: '', branch: '', source: '初期' }])
const xpLabels = { abilities: '能力値', branches: 'ブランチ', powers: '特技', stock: '常備化', paths: 'パス変更', adjustment: '補正' }

function choices(row: TableRow) {
  return branches.filter(b => !row.meme || b.meme === row.meme).map(b => b.name)
}
function selectCorona(value: Cell) {
  const corona = coronas.find(c => c.name === value)
  emit('change', 'corona', value)
  keys.forEach((key, i) => emit('change', key + 'Corona', corona?.values[i] ?? null))
}
function change(index: number, key: string, value: Cell) {
  const row = selectBranch(list.value[index], key, value)
  emit('change', 'branches', list.value.map((item, i) => i === index ? row : item))
}
function numberField(key: string) {
  const n = props.data[key]
  return typeof n === 'number' ? n : null
}
</script>

<template>
  <Section title="コロナ・ミーム・ブランチ" collapsible density="compact">
    <div class="cf-creation">
      <CellInput v-if="editing" floating-label kind="text" label="コロナ" :suggestions="coronaNames"
        :value="String(data.corona ?? '')" @change="selectCorona" />
      <strong v-else>{{ data.corona || '—' }}</strong>
      <span>特技ポイント <b :class="{ excess: result.points > 5 }">{{ result.points }} / 5</b></span>
      <span>使用経験点 <b>{{ result.totalXp ?? '—' }} 点</b></span>
    </div>
    <div v-for="(row, i) in list" :key="i" class="cf-choice">
      <template v-if="editing">
        <CellInput floating-label kind="text" :label="'ミーム ' + (i+1)" :suggestions="memeNames"
          :value="row.meme" @change="change(i, 'meme', $event)" />
        <CellInput floating-label kind="text" :label="'ブランチ ' + (i+1)" :suggestions="choices(row)"
          :value="row.branch" @change="change(i, 'branch', $event)" />
      </template>
      <template v-else><span>{{ row.meme || '—' }}</span><span>{{ row.branch || '—' }}</span></template>
      <div class="cf-origin">
        <span v-if="i === 0">能力値に使用</span>
        <template v-else>
          <CellInput v-if="editing" compact kind="text" required :label="'取得時期 ' + (i+1)"
            :value="row.source || '初期'" :select-options="['初期','成長']" @change="change(i, 'source', $event)" />
          <span v-else>{{ row.source }}</span>
          <span>{{ result.costs[i]?.xp ? '経験点 10' : '特技P ' + (result.costs[i]?.points ?? 0) }}</span>
          <SheetButton v-if="editing" label="削除" :aria-label="'ブランチ ' + (i+1) + ' を削除'"
            @click="emit('change', 'branches', list.filter((_, j) => i !== j))" />
        </template>
      </div>
    </div>
    <div v-if="editing" class="cf-buttons">
      <SheetButton label="＋ ミーム・ブランチを追加" @click="emit('change', 'branches', [...list, { meme: '', branch: '', source: '初期' }])" />
    </div>
  </Section>
  <Section v-for="(group, index) in groups" :key="group.title" :title="group.title" collapsible density="compact">
    <div class="cf-scroll">
      <table :aria-label="group.title">
        <thead><tr><th>内訳</th><th v-for="name in group.names" :key="name">{{ name }}</th></tr></thead>
        <tbody>
          <template v-if="editing">
            <tr><th>コロナ</th><td v-for="(s, i) in group.stats" :key="s.key">
              <CellInput compact kind="number" :label="'コロナの' + group.names[i]"
                :value="s.base ?? null" @change="emit('change', s.key+'Corona', $event)" />
            </td></tr>
            <tr><th>{{ group.source }}</th><td v-for="(s, i) in group.stats" :key="s.key">
              <CellInput compact kind="number" :label="group.source + 'の' + group.names[i]"
                :value="s.extra ?? null" @change="change(0, s.key, $event)" />
            </td></tr>
            <tr v-if="!index"><th>作成時＋1</th><td v-for="(s, i) in group.stats" :key="s.key">
              <label><input type="radio" name="cf-bonus" :aria-label="group.names[i] + 'に作成時ボーナス'"
                :checked="!!s.bonus" @change="emit('change', 'bonus', s.key)" /></label>
            </td></tr>
            <tr><th>成長</th><td v-for="(s, i) in group.stats" :key="s.key">
              <CellInput compact kind="number" :label="group.names[i] + 'の成長'" :value="numberField(s.key+'Growth')"
                @change="emit('change', s.key+'Growth', $event)" />
            </td></tr>
            <tr v-if="index"><th>装備</th><td v-for="s in group.stats" :key="s.key">{{ s.key === 'action' ? s.gear : '—' }}</td></tr>
            <tr><th>補正</th><td v-for="(s, i) in group.stats" :key="s.key">
              <CellInput compact kind="number" :label="group.names[i] + 'の補正'" :value="numberField(s.key+'Mod')"
                @change="emit('change', s.key+'Mod', $event)" />
            </td></tr>
          </template>
          <tr class="cf-total"><th>合計</th><td v-for="s in group.stats" :key="s.key">{{ s.total ?? '—' }}</td></tr>
          <tr v-if="editing"><th>経験点</th><td v-for="s in group.stats" :key="s.key">{{ s.xp ?? '—' }}</td></tr>
        </tbody>
      </table>
    </div>
  </Section>
  <Section title="HP・LP" density="compact">
    <table aria-label="HP・LP">
      <thead><tr><th>項目</th><th>元値</th><th>装備</th><th>補正</th><th>最終</th></tr></thead>
      <tbody><tr v-for="r in result.resources" :key="r.key"><th>{{ r.name }}</th><td>{{ r.base ?? '—' }}</td>
        <td>{{ r.gear }}</td><td>
          <CellInput v-if="editing" compact kind="number" :label="r.name+'の補正'" :value="numberField(r.key+'Mod')"
            @change="emit('change', r.key+'Mod', $event)" />
          <template v-else>{{ numberField(r.key+'Mod') ?? 0 }}</template>
        </td><td class="cf-total">{{ r.total ?? '—' }}</td>
      </tr></tbody>
    </table>
  </Section>
  <Section title="使用経験点" density="compact" collapsible>
    <div v-if="editing" class="cf-adjust">
      <CellInput floating-label label="パス変更回数" kind="number" :value="numberField('pathChanges')" @change="emit('change','pathChanges',$event)" />
      <CellInput floating-label label="経験点補正" kind="number" :value="numberField('xpMod')" @change="emit('change','xpMod',$event)" />
    </div>
    <div class="cf-cost">
      <span v-for="(value, key) in result.xp" :key="key">{{ xpLabels[key] }} <b>{{ value }}</b></span>
      <strong>合計 {{ result.totalXp ?? '—' }} 点</strong>
    </div>
    <small v-if="editing">特技は初期Lv分を特技ポイント、現在Lvとの差を経験点で計算します。成長で新規取得した特技は初期Lvを0にしてください。</small>
  </Section>
</template>

<style scoped>
.cf-creation, .cf-cost, .cf-origin, .cf-buttons { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem .85rem; font-size: .8125rem; }
.cf-creation > :first-child { flex: 1 0 8rem; }
.cf-creation > span { white-space: nowrap; }
.cf-creation b, .cf-cost b { font-size: .95rem; margin-inline-start: .25rem; }
.cf-cost strong { margin-inline-start: auto; }
.excess { color: var(--status-accent, #ba341c); }
.cf-choice, .cf-adjust { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: center; gap: .375rem; }
.cf-choice { border-top: 1px solid var(--sheet-divider); padding-top: .375rem; }
.cf-origin { grid-column: 1/-1; justify-content: end; font-size: .75rem; }
.cf-origin :deep(select) { width: 5rem; }
@media (min-width: 48rem) {
  .cf-choice { grid-template-columns: repeat(2, minmax(0, 1fr)) 13rem; }
  .cf-origin { grid-column: auto; }
}
.cf-scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: .8125rem; font-variant-numeric: tabular-nums; }
.cf-scroll table { min-width: 20rem; }
th, td { border: 1px solid var(--sheet-divider, #cad2dd); padding: .125rem .25rem; text-align: center; }
th { text-align: start; background: var(--sheet-heading); font-weight: 550; white-space: nowrap; }
th:first-child { width: 5rem; }
.cf-total { background: var(--sheet-label); font-weight: 700; }
td label { display: grid; min-height: 1.625rem; place-items: center; cursor: pointer; }
td :deep(input[type=number]) { appearance: textfield; text-align: center; width: 100%; min-width: 0; padding-inline: .125rem; }
td :deep(input::-webkit-inner-spin-button) { appearance: none; }
</style>
