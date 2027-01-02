<script setup lang="ts">
import { computed } from 'vue'
import type { Cell, SheetData, TableRow } from '../../common/core/contracts'
import CellInput from '../../common/ui/CellInput.vue'
import Section from '../../common/ui/Section.vue'
import SheetButton from '../../common/ui/SheetButton.vue'
import { coronas, memes, branches } from './catalog'
import { basic, branchSource, branchSources, combat, calculate, keys, memeGroups, selectBranch } from './rules'

const props = defineProps<{ data: SheetData; editing: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
const result = computed(() => calculate(props.data))
const statRows = [
  { key: 'Growth', label: '成長' },
  { key: 'BeforeOverride', label: '置き換え', stage: '特技補正前' },
  { key: 'Mod', label: '特技補正' },
  { key: 'AfterOverride', label: '置き換え', stage: '特技補正後' },
  { key: 'ItemMod', label: 'アイテム補正' },
]
const groups = computed(() => [
  { title: '基本能力値', names: basic, source: 'ミーム', stats: result.value.stats.slice(0, 5) },
  { title: '戦闘能力値', names: combat, source: 'ブランチ', stats: result.value.stats.slice(5) },
])
const coronaNames = coronas.map(c => c.name)
const memeNames = memes.map(m => m.name)
const list = computed<TableRow[]>(() => Array.isArray(props.data.branches) && props.data.branches.length
  ? props.data.branches : [{ meme: '', branch: '' }])
const choicesByMeme = computed(() => memeGroups(list.value))

function choices(row: TableRow, index: number) {
  return [...new Set(branches.filter(b => (index !== 0 || !b.talentOnly) && (!row.meme || b.meme === row.meme)).map(b => b.name))]
}
function selectCorona(value: Cell) {
  const corona = coronas.find(c => c.name === value)
  emit('change', 'corona', value)
  keys.forEach((key, i) => emit('change', key + 'Corona', corona?.values[i] ?? null))
}
function change(index: number, key: string, value: Cell) {
  const row = selectBranch(list.value[index], key, value, index === 0)
  const indices = choicesByMeme.value.find(group => group.includes(index))!
  const next = [...list.value]
  next[index] = row
  if (indices.length > 1 && row.meme !== list.value[index].meme) {
    const memeGroup = row.memeGroup || crypto.randomUUID()
    for (const i of indices) {
      const updated = i === index ? row : selectBranch(next[i], 'meme', row.meme)
      next[i] = { ...updated, memeGroup }
    }
  }
  emit('change', 'branches', next)
}
function addMeme() {
  emit('change', 'branches', [...list.value, { meme: '', branch: '', memeGroup: crypto.randomUUID() }])
}
function addBranch(indices: number[]) {
  const parent = list.value[indices[0]]
  const memeGroup = parent.memeGroup || crypto.randomUUID()
  const next = list.value.map((item, i) => indices.includes(i) ? { ...item, memeGroup } : item)
  next.splice(indices[indices.length - 1] + 1, 0, { meme: parent.meme, branch: '', memeGroup })
  emit('change', 'branches', next)
}
function numberField(key: string) {
  const n = props.data[key]
  return typeof n === 'number' ? n : null
}
</script>

<template>
  <Section class="cf-choices" title="コロナ・ミーム・ブランチ" collapsible density="compact">
    <div class="cf-creation">
      <CellInput v-if="editing" floating-label kind="text" label="コロナ" :suggestions="coronaNames"
        :value="String(data.corona ?? '')" @change="selectCorona" />
      <strong v-else>{{ data.corona || '—' }}</strong>
    </div>
    <div v-for="(indices, m) in choicesByMeme" :key="m" class="cf-choice">
      <CellInput v-if="editing" floating-label kind="text" :label="'ミーム ' + (m+1)" :suggestions="memeNames"
        :value="list[indices[0]].meme" @change="change(indices[0], 'meme', $event)" />
      <strong v-else>{{ list[indices[0]].meme || '—' }}</strong>
      <div class="cf-branches">
        <div v-for="(i, j) in indices" :key="i" class="cf-branch">
          <span v-if="i === 0" class="cf-primary">能力値用</span>
          <CellInput v-else-if="editing" compact required kind="text" :label="'ブランチ ' + (i+1) + ' の取得区分'"
            :select-options="branchSources" :value="branchSource(list[i])" @change="change(i, 'source', $event)" />
          <span v-else>{{ branchSource(list[i]) }}</span>
          <CellInput v-if="editing" floating-label kind="text" :label="'ブランチ ' + (i+1)" :suggestions="choices(list[i], i)"
            :value="list[i].branch" @change="change(i, 'branch', $event)" />
          <span v-else>{{ list[i].branch || '—' }}</span>
          <SheetButton v-if="editing && !j" label="＋" :aria-label="'ミーム ' + (m+1) + ' にブランチを追加'"
            title="ブランチを追加" @click="addBranch(indices)" />
          <span class="cf-origin">{{ result.costs[i] ?? 0 }} 点</span>
          <SheetButton v-if="editing && i !== 0" label="削除" :aria-label="'ブランチ ' + (i+1) + ' を削除'"
            @click="emit('change', 'branches', list.filter((_, k) => i !== k))" />
        </div>
      </div>
    </div>
    <div v-if="editing || result.sBranchCount" class="cf-buttons">
      <SheetButton v-if="editing" label="＋ ミームを追加" @click="addMeme" />
      <span>Sブランチ取得数 {{ result.sBranchCount }}</span>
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
            <tr class="cf-total"><th>初期値</th><td v-for="s in group.stats" :key="s.key">{{ s.initial ?? '—' }}</td></tr>
            <tr v-for="row in statRows" :key="row.key">
              <th :title="row.stage && '空欄で自動計算に戻ります'">
                {{ row.label }}<small v-if="row.stage">{{ row.stage }}</small>
              </th>
              <td v-for="(s, i) in group.stats" :key="s.key">
                <CellInput compact kind="number"
                  :label="group.names[i] + 'の' + row.label + (row.stage ? '（' + row.stage + '）' : '')"
                  :value="numberField(s.key + row.key)" @change="emit('change', s.key + row.key, $event)" />
                <small v-if="row.key === 'ItemMod' && s.gear">装備{{ s.gear > 0 ? '+' : '' }}{{ s.gear }}</small>
              </td>
            </tr>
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
</template>

<style scoped>
.cf-creation, .cf-buttons { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem .85rem; font-size: .8125rem; }
.cf-creation > :first-child { flex: 1 0 8rem; }
.cf-choices { container: cf-choices / inline-size; }
.cf-choice { display: grid; gap: .375rem; }
.cf-choice { align-items: start; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); border-top: 1px solid var(--sheet-divider); padding-top: .375rem; }
.cf-branches { display: grid; gap: .375rem; min-width: 0; }
.cf-branch { display: grid; grid-template-columns: 8.25rem minmax(0, 1fr) 2rem 5rem 2.75rem; align-items: center; gap: .375rem; font-size: .8125rem; }
.cf-branch > :is(:first-child, :nth-child(2)) { min-width: 0; overflow-wrap: anywhere; }
.cf-origin { grid-column: 4; text-align: right; font-size: .75rem; }
.cf-primary { text-align: center; font-weight: 600; }
@container cf-choices (max-width: 46rem) {
  .cf-choice { grid-template-columns: minmax(0, 1fr); }
  .cf-branches { border-inline-start: 2px solid var(--sheet-divider); padding-inline-start: .5rem; }
  .cf-branch { grid-template-columns: 8.25rem minmax(0, 1fr) 1.75rem 2.25rem 2.5rem; gap: .25rem; }
}
@container cf-choices (max-width: 25rem) {
  .cf-branch { grid-template-columns: 8.25rem minmax(0, 1fr) 2rem; }
  .cf-origin { grid-column: 1 / 3; }
}
.cf-scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: .8125rem; font-variant-numeric: tabular-nums; }
.cf-scroll table { min-width: 20rem; }
th, td { border: 1px solid var(--sheet-divider, #cad2dd); padding: .125rem .25rem; text-align: center; }
th { text-align: start; background: var(--sheet-heading); font-weight: 550; white-space: nowrap; }
th:first-child { width: 5.75rem; }
small { display: block; font-size: .6875rem; line-height: 1.15; }
.cf-total { background: var(--sheet-label); font-weight: 700; }
td label { display: grid; min-height: 1.625rem; place-items: center; cursor: pointer; }
td :deep(input[type=number]) { appearance: textfield; text-align: center; width: 100%; min-width: 0; padding-inline: .125rem; }
td :deep(input::-webkit-inner-spin-button) { appearance: none; }
</style>
