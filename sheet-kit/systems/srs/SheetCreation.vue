<script setup lang="ts">
import { computed, useId } from 'vue'
import type { Cell, SheetData } from '../../common/core/contracts'
import CellInput from '../../common/ui/CellInput.vue'
import Section from '../../common/ui/Section.vue'
import SheetButton from '../../common/ui/SheetButton.vue'
import { calculate, examples } from './rules'

const props = defineProps<{ data: SheetData; editing: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
const result = computed(() => calculate(props.data))
const names = examples.map(c => c.name)
const radio = useId()
const groups = computed(() => [
  { title: '基本能力値', stats: result.value.basic, basic: true },
  { title: '戦闘能力値', stats: result.value.combat, basic: false },
])
const fields = { hp: 'HP', mp: 'MP', movement: '戦闘移動', sprint: '全力移動' }
function cell(key: string) {
  const value = props.data[key]
  return Array.isArray(value) ? null : value ?? null
}
function update(index: number, key: string, value: Cell) {
  const rows = result.value.classes.slice()
  const row = { ...rows[index], [key]: value }
  if (key === 'name' && value && row.initial == null) {
    row.initial = result.value.initial < 3 ? 1 : 0
  }
  rows[index] = row
  emit('change', 'classes', rows)
}
</script>

<template>
  <Section title="クラス" collapsible density="compact">
    <div class="summary">
      <strong>キャラクターLv {{ result.level }}</strong>
      <span>作成時 {{ result.initial }} / 3</span>
      <span v-if="editing">お試し用の3クラスはLv3まで自動入力できます。自由入力も可能です。</span>
    </div>
    <div class="matrix">
      <table class="classes">
        <thead><tr><th class="class-name">クラス名</th><th>作成時Lv</th><th>成長Lv</th><th>合計Lv</th></tr></thead>
        <tbody>
          <template v-for="(row, i) in result.classes" :key="i">
            <tr v-if="editing || row.name">
              <td>
                <CellInput v-if="editing" compact kind="text" :label="'クラス名 ' + (i+1)" :value="row.name"
                  :suggestions="names" @change="update(i, 'name', $event)" />
                <template v-else>{{ row.name }}</template>
              </td>
              <td v-for="(label, key) in { initial: '作成時Lv', growth: '成長Lv' }" :key="key">
                <CellInput v-if="editing" compact kind="number" :label="label + ' ' + (i+1)" :value="row[key]"
                  placeholder="0" @change="update(i, key, $event)" />
                <template v-else>{{ row[key] ?? 0 }}</template>
              </td>
              <td class="total">{{ row.name ? Number(row.initial ?? 0) + Number(row.growth ?? 0) : '—' }}</td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
    <SheetButton v-if="editing" class="add-class" label="＋ クラスを追加" @click="emit('change', 'classes', [...result.classes, {}])" />
  </Section>

  <Section v-for="group in groups" :key="group.title" :title="group.title" collapsible density="compact">
    <div v-if="editing && result.active.length" class="hint">
      {{ group.basic ? '各クラスの値に作成時Lvを掛けて合計します。' : '各クラスの合計Lvに対応する補正です。' }}
      空欄は自動値を使い、表にない値は0として計算します。
    </div>
    <div class="matrix">
      <table :class="{ combat: !group.basic }">
        <thead><tr><th>内訳</th><th v-for="stat in group.stats" :key="stat.key">{{ stat.label }}</th></tr></thead>
        <tbody>
          <tr v-if="!group.basic">
            <th>ベース</th><td v-for="stat in result.combat" :key="stat.key">{{ stat.base }}</td>
          </tr>
          <template v-for="(c, j) in result.active" :key="c.index">
            <tr v-if="!group.basic || c.initial">
              <th>{{ c.name }} {{ group.basic ? '×' + c.initial : 'Lv' + c.level }}</th>
              <td v-for="stat in group.stats" :key="stat.key">
                <CellInput v-if="editing" compact kind="number" :label="c.name + ' ' + stat.label"
                  :value="c.row[stat.key]" :placeholder="String(stat.values[j] ?? '—')"
                  @change="update(c.index, stat.key, $event)" />
                <template v-else>{{ stat.values[j] ?? '—' }}</template>
              </td>
            </tr>
          </template>
          <tr v-if="group.basic">
            <th>作成時＋1</th>
            <td v-for="stat in result.basic" :key="stat.key">
              <input v-if="editing" type="radio" :name="radio" :aria-label="stat.label + ' 作成時＋1'"
                :checked="data.bonus === stat.key" @change="emit('change', 'bonus', stat.key)" />
              <template v-else>{{ data.bonus === stat.key ? '+1' : '—' }}</template>
            </td>
          </tr>
          <tr v-else>
            <th>特技補正</th>
            <td v-for="stat in result.combat" :key="stat.key">
              <CellInput v-if="editing" compact kind="number" :label="stat.label + ' 特技補正'"
                :value="cell(stat.key + 'Power')" placeholder="0" @change="emit('change', stat.key + 'Power', $event)" />
              <template v-else>{{ stat.power }}</template>
            </td>
          </tr>
          <tr v-if="!group.basic"><th>装備</th><td v-for="stat in result.combat" :key="stat.key">{{ stat.gear }}</td></tr>
          <tr>
            <th>その他補正</th>
            <td v-for="stat in group.stats" :key="stat.key">
              <CellInput v-if="editing" compact kind="number" :label="stat.label + ' 補正'"
                :value="cell(stat.key + 'Mod')" placeholder="0" @change="emit('change', stat.key + 'Mod', $event)" />
              <template v-else>{{ cell(stat.key + 'Mod') ?? 0 }}</template>
            </td>
          </tr>
          <tr class="total"><th>{{ group.basic ? '基本値' : '合計' }}</th>
            <td v-for="stat in group.stats" :key="stat.key">{{ stat.total }}</td>
          </tr>
          <tr v-if="group.basic" class="total"><th>能力値ボーナス</th>
            <td v-for="stat in result.basic" :key="stat.key">{{ stat.bonus }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </Section>
  <Section title="防御修正" collapsible density="compact">
    <div class="matrix">
      <table>
        <thead><tr><th>属性</th><th v-for="stat in result.defense" :key="stat.key">{{ stat.label }}</th></tr></thead>
        <tbody>
          <tr><th>装備</th><td v-for="stat in result.defense" :key="stat.key">{{ stat.gear }}</td></tr>
          <tr><th>その他補正</th><td v-for="stat in result.defense" :key="stat.key">
            <CellInput v-if="editing" compact kind="number" :label="stat.label + ' 防御補正'"
              :value="cell(stat.key + 'Mod')" placeholder="0" @change="emit('change', stat.key + 'Mod', $event)" />
            <template v-else>{{ cell(stat.key + 'Mod') ?? 0 }}</template>
          </td></tr>
          <tr class="total"><th>合計</th><td v-for="stat in result.defense" :key="stat.key">{{ stat.total }}</td></tr>
        </tbody>
      </table>
    </div>
  </Section>
  <Section title="HP・MP・移動" density="compact">
    <div class="resources">
      <div v-for="(label, key) in fields" :key="key">
        <CellInput v-if="editing" floating-label kind="number" :label="label" :value="cell(key)" :placeholder="String(result.resources[key])"
          @change="emit('change', key, $event)" />
        <template v-else>{{ label }}　{{ result.resources[key] }}</template>
      </div>
    </div>
  </Section>
  <Section title="常備化・経験点" density="compact" collapsible>
    <div class="resources">
      <div v-for="(label, key) in { funds: '常備化点', wealth: '財産ポイント' }" :key="key">
        <CellInput v-if="editing" floating-label kind="number" :label="label" :value="cell(key)"
          :placeholder="key === 'wealth' ? String(result.wealth) : '0'" @change="emit('change', key, $event)" />
        <template v-else>{{ label }}　{{ key === 'wealth' ? result.wealth : cell(key) ?? 0 }}</template>
      </div>
      <strong>装備・所持品　{{ result.points }} 点</strong>
    </div>
    <div class="resources">
      <div v-for="(label, key) in { earned: '履歴外の獲得点', spent: '履歴外の使用点' }" :key="key">
        <CellInput v-if="editing" floating-label kind="number" :label="label" :value="cell(key)" @change="emit('change', key, $event)" />
        <template v-else>{{ label }}　{{ cell(key) ?? 0 }}</template>
      </div>
      <span>獲得 {{ result.earned }} − 使用 {{ result.spent }}</span>
      <strong>残り経験点　{{ result.remaining }}</strong>
    </div>
  </Section>
</template>

<style scoped>
.summary, .resources { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem 1rem; }
.summary, .hint { margin-bottom: .375rem; font-size: .82rem; }
.resources > div { flex: 1 1 7rem; min-width: 0; }
.resources + .resources { margin-top: .4rem; }
.combat { min-width: 42rem; }
.matrix { overflow-x: auto; }
.matrix + * { margin-top: .375rem; }
table { width: 100%; min-width: 31rem; table-layout: fixed; border-collapse: collapse; font-size: .875rem; }
th, td { border: 1px solid var(--sheet-divider); padding: .125rem .25rem; text-align: center; }
th { text-align: start; background: var(--sheet-heading); font-weight: 550; overflow-wrap: anywhere; }
th:first-child { width: 9rem; }
.classes, .add-class { width: 100%; max-width: 28rem; }
.add-class { box-sizing: border-box; }
.classes { min-width: 20rem; }
th.class-name { width: 43%; }
.total { background: var(--sheet-label); font-weight: 700; }
.matrix :deep(input[type=number]) { width: 100%; text-align: center; }
.matrix :deep(input::placeholder) { opacity: .8; color: inherit; }
</style>
