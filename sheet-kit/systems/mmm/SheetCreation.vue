<script setup lang="ts">
import { computed, useId } from 'vue'
import { QCheckbox, QTooltip } from 'quasar'
import type { Cell, SheetData, ViewNode } from '../../common/core/contracts'
import ViewParameters from '../../common/renderer/ViewParameters.vue'
import CellInput from '../../common/ui/CellInput.vue'
import Section from '../../common/ui/Section.vue'
import { calculate, levelExperience } from './rules'
import { classData } from './classes'
import { syncPowers } from './prepare'

const names = classData.map(entry => entry.name)
const levels = Array.from({ length: 28 }, (_, i) => String(i + 3))
const levelLabels = Object.fromEntries(levels.map(lv => [lv, lv + '（経験点：' + levelExperience(Number(lv)) + '）']))

const props = defineProps<{ data: SheetData; editing: boolean; compact?: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()
const result = computed(() => calculate(props.data))
const missingLevels = computed(() => Math.max(0, result.value.startingLevel - result.value.level))
const bonusGroup = useId()
const groups = computed(() => [
  { title: '基本能力値', stats: result.value.basic, basic: true },
  { title: '戦闘能力値', stats: result.value.combat, basic: false },
])
const secondary: Extract<ViewNode, { type: 'parameters' }> = {
  type: 'parameters',
  fields: [
    { key: 'hp', label: 'HP最大値', adjustmentKey: 'hpMod', tooltip: '耐久の合計 ＋ HP修正' },
    { key: 'mp', label: 'MP最大値', adjustmentKey: 'mpMod', tooltip: '精神の合計 ＋ MP修正' },
    { key: 'funds', label: '常備化ポイント', shortLabel: '常備', adjustmentKey: 'fundsMod', tooltip: '社会ボーナス × 10 ＋ 10 ＋ 常備化修正' },
    { key: 'movement', label: '戦闘移動', unit: 'm', adjustmentKey: 'movementMod' },
    { key: 'sprint', label: '全力移動', unit: 'm', adjustmentKey: 'sprintMod' },
    { key: 'wealth', label: '財産ポイント', adjustmentKey: 'wealthMod' },
  ].map(field => ({ ...field, input: 'number' as const, colSpan: 4, readonly: true, baseKey: field.key + 'Base' })),
}
function cell(key: string) {
  const value = props.data[key]
  return Array.isArray(value) ? null : value ?? null
}
function setAdditionalXp(value: Cell) {
  // 保存値は初期経験点との差分。表示額は連動のオン・オフに依存しない。
  emit('change', 'earned', Number(value ?? 0) - result.value.startingXp)
}
function setStartingLevel(value: Cell) {
  const newLevel = Number(value)
  if (props.data.linkLevelXp !== 1) emit('change', 'earned', result.value.earned - levelExperience(newLevel))
  emit('change', 'startingLevel', newLevel)
}
function update(index: number, key: string, value: Cell) {
  const rows = result.value.classes.slice()
  const row = { ...rows[index], [key]: value }
  if (key === 'name' && value && row.initial == null) {
    row.initial = result.value.initial < 3 && Number(row.growth ?? 0) < 10 ? 1 : 0
  }
  rows[index] = row
  emit('change', 'classes', rows)
  if (key === 'name') emit('change', 'powers', syncPowers(rows, props.data.powers))
}
</script>

<template>
  <Section title="レギュレーション" collapsible :collapsed="compact" density="compact">
    <div v-if="editing" class="regulation">
      <QCheckbox dense size="sm" aria-label="初期レベルと連動" :model-value="data.linkLevelXp === 1"
        @update:model-value="emit('change', 'linkLevelXp', Number($event))">
        <QTooltip max-width="16rem">初期レベルを変更したときだけ、差額を追加経験点に反映します。</QTooltip>
      </QCheckbox>
      <CellInput floating-label required label="初期レベル" kind="text" :value="String(result.startingLevel)"
        :select-options="levels" :value-labels="levelLabels" @change="setStartingLevel" />
      <CellInput floating-label label="追加経験点" kind="number" :value="result.earned"
        @change="setAdditionalXp" />
      <CellInput floating-label label="その他の使用点" kind="number" :value="cell('spent')"
        @change="emit('change', 'spent', $event)" />
    </div>
    <div v-else class="summary">
      <span>初期レベル {{ result.startingLevel }}（経験点：{{ result.startingXp }}）</span>
      <span>追加経験点 {{ result.earned }}</span>
      <span>その他の使用点 {{ data.spent ?? 0 }}</span>
    </div>
    <div class="summary xp">
      <span>レベル上昇 {{ result.levelCost }} 点</span>
      <span>能力値成長 {{ result.abilityCost }} 点</span>
      <span>パートナー {{ result.partnerCost }} 点</span>
    </div>
    <div class="summary xp">
      <span>獲得 {{ result.earned }} 点 − 使用 {{ result.spent }} 点</span>
      <strong>残り経験点　{{ result.remaining }} 点</strong>
      <span>特技（必須含む） {{ result.powerLevels }} / {{ result.requiredPowerLevels }} Lv</span>
      <template v-if="editing">
        <strong v-if="result.powerLevels < result.requiredPowerLevels">あと {{ result.requiredPowerLevels - result.powerLevels }} Lv</strong>
        <strong v-else-if="result.powerLevels > result.requiredPowerLevels" class="over-budget">{{ result.powerLevels - result.requiredPowerLevels }} Lv 超過</strong>
      </template>
    </div>
  </Section>
  <Section title="クラス" collapsible density="compact">
    <div class="summary">
      <strong>演者レベル {{ result.level }}</strong>
      <strong v-if="missingLevels" class="level-warning">あと{{ missingLevels }}Lv</strong>
      <span>作成時 {{ result.initial }} / 3</span>
      <div class="erosion">
        <span>基本剥離値</span>
        <span title="クラスによる計算値">{{ result.baseErosion ?? '—' }}</span>
        <span>{{ !editing && result.erosionMod < 0 ? '−' : '＋' }}</span>
        <div v-if="editing" class="erosion-mod">
          <CellInput floating-label label="基本剥離値補正" caption="補正" kind="number"
            :value="cell('erosionMod')" placeholder="0" @change="emit('change', 'erosionMod', $event)" />
        </div>
        <span v-else>{{ Math.abs(result.erosionMod) }}</span>
        <strong>＝ {{ result.erosion ?? '—' }}</strong>
      </div>
    </div>
    <div class="matrix">
      <table class="classes">
        <thead><tr><th class="class-name">クラス名</th><th>作成時Lv</th><th>成長Lv</th><th>合計Lv</th><th class="required-power">必須取得特技</th></tr></thead>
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
                  :min="0" :max="key === 'initial' ? Math.min(3, 10 - Number(row.growth ?? 0)) : 10 - Number(row.initial ?? 0)"
                  placeholder="0" @change="update(i, key, $event)" />
                <template v-else>{{ row[key] ?? 0 }}</template>
              </td>
              <td class="total">{{ row.name ? Number(row.initial ?? 0) + Number(row.growth ?? 0) : '—' }}</td>
              <td>{{ result.active.find(c => c.index === i)?.definition?.requiredPower ?? '—' }}</td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </Section>

  <Section title="能力値" collapsible density="compact" :help="editing ? '空欄に戻すと自動計算されます。' : undefined">
    <div class="matrix abilities">
      <table aria-label="能力値">
        <thead>
          <tr>
            <th>基本能力値</th>
            <th v-for="stat in result.basic" :key="stat.key">{{ stat.label }}</th>
            <th class="combat-label">戦闘能力値</th>
            <th v-for="stat in result.combat" :key="stat.key">{{ stat.label }}</th>
          </tr>
        </thead>
        <tbody>
          <template v-if="!compact">
            <tr v-for="(c, j) in result.active" :key="c.index">
              <th scope="row">{{ c.name }} Lv{{ c.level }}</th>
              <template v-for="group in groups" :key="group.title">
                <td v-if="!group.basic" class="combat-label"></td>
                <td v-for="stat in group.stats" :key="stat.key">
                  <template v-if="group.basic && !c.initial">—</template>
                  <CellInput v-else-if="editing" compact kind="number" :label="c.name + ' ' + stat.label"
                    :value="c.row[stat.key]" :placeholder="String(stat.values[j] ?? '—')"
                    @change="update(c.index, stat.key, $event)" />
                  <template v-else>{{ stat.values[j] ?? '—' }}</template>
                </td>
              </template>
            </tr>
            <tr>
              <th>ボーナス（＋1）</th>
              <td v-for="stat in result.basic" :key="stat.key">
                <label v-if="editing" class="bonus-choice">
                  <input type="radio" :name="bonusGroup" :aria-label="stat.label + 'に作成時ボーナス'"
                    :checked="data.creationBonus === stat.key" @change="emit('change', 'creationBonus', stat.key)" />
                </label>
                <template v-else>{{ data.creationBonus === stat.key ? '＋1' : '—' }}</template>
              </td>
              <td :colspan="result.combat.length + 1"></td>
            </tr>
            <tr>
              <th>成長</th>
              <td v-for="stat in result.basic" :key="stat.key">
                <CellInput v-if="editing" compact kind="number" :label="stat.label + ' 成長'"
                  :value="cell(stat.key + 'Growth')" placeholder="0" @change="emit('change', stat.key + 'Growth', $event)" />
                <template v-else>{{ cell(stat.key + 'Growth') ?? 0 }}</template>
              </td>
              <th class="combat-label">ベース</th>
              <td v-for="stat in result.combat" :key="stat.key">{{ stat.key === 'damage' ? '—' : stat.base }}</td>
            </tr>
            <tr>
              <th>その他補正</th>
              <td v-for="stat in result.basic" :key="stat.key">
                <CellInput v-if="editing" compact kind="number" :label="stat.label + ' 補正'"
                  :value="cell(stat.key + 'Mod')" placeholder="0" @change="emit('change', stat.key + 'Mod', $event)" />
                <template v-else>{{ cell(stat.key + 'Mod') ?? 0 }}</template>
              </td>
              <th class="combat-label">装備</th>
              <td v-for="stat in result.combat" :key="stat.key">{{ stat.gear }}</td>
            </tr>
          </template>
          <tr>
            <th>基本値</th>
            <td v-for="stat in result.basic" :key="stat.key" class="total">{{ stat.total }}</td>
            <th class="combat-label" :class="{ adjustment: !compact }">{{ compact ? 'ベース' : 'その他補正' }}</th>
            <td v-for="stat in result.combat" :key="stat.key">
              {{ compact ? (stat.key === 'damage' ? '—' : stat.base) : stat.power }}
            </td>
          </tr>
          <tr class="total">
            <th>能力値ボーナス</th>
            <td v-for="stat in result.basic" :key="stat.key">{{ stat.bonus }}</td>
            <th class="combat-label">合計</th>
            <td v-for="stat in result.combat" :key="stat.key">{{ stat.total }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </Section>
  <Section title="副能力値" density="compact" collapsible>
    <ViewParameters :node="secondary" :data="{ ...data, ...result.secondary }" :readonly="!editing"
      @change="(key, value) => emit('change', key, value)" />
    <div v-if="!compact" class="summary xp">
      <span>装備・所持品 {{ result.points }} 点</span>
    </div>
  </Section>
</template>

<style scoped>
.regulation { display: grid; grid-template-columns: auto 12rem 8rem 9rem; width: fit-content; max-width: 100%; align-items: center; gap: .5rem; }
.summary.xp { margin: .375rem 0 0; }
.over-budget { color: var(--q-negative); }
.level-warning { color: color-mix(in srgb, var(--q-negative, #c10015) 75%, var(--sheet-foreground, #0f172a)); }
@media (max-width: 760px) {
  .regulation { width: 100%; grid-template-columns: auto repeat(2, minmax(0, 1fr)); }
  .regulation > :nth-child(2) { grid-column: 2 / -1; }
  .regulation > :nth-child(3) { grid-column: 2; }
}
.erosion { display: flex; align-items: center; gap: .375rem; }
.erosion-mod { width: 4.5rem; }
.summary { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem 1rem; }
.summary { margin-bottom: .375rem; font-size: .82rem; }
.abilities table { min-width: 49rem; }
.abilities .combat-label { width: 6rem; }
.abilities .adjustment { background: transparent; }
.abilities th:first-child { width: 8rem; }
.abilities td { padding-inline: .125rem; }
.matrix { overflow-x: auto; }
.bonus-choice { display: grid; place-items: center; min-height: 1.5rem; cursor: pointer; }
.bonus-choice input { cursor: inherit; margin: 0; }
.matrix + * { margin-top: .375rem; }
table { width: 100%; min-width: 31rem; table-layout: fixed; border-collapse: collapse; font-size: .875rem; }
th, td { border: 1px solid var(--sheet-divider); padding: .125rem .25rem; text-align: center; }
th { text-align: start; background: var(--sheet-heading); font-weight: 550; overflow-wrap: anywhere; }
th:first-child { width: 9rem; }
.classes { width: 100%; min-width: 34rem; max-width: 38rem; }
th.class-name { width: 30%; }
th.required-power { width: 10rem; }
.total { background: var(--sheet-label); font-weight: 700; }
.matrix :deep(input[type=number]) { width: 100%; text-align: center; }
.matrix :deep(input::placeholder) { opacity: .8; color: inherit; }
</style>
