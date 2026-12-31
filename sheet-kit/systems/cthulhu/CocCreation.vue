<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Cell, SheetData, TableRow, ViewNode } from '../../common/core/contracts'
import ViewParameters from '../../common/renderer/ViewParameters.vue'
import CellInput from '../../common/ui/CellInput.vue'
import Section from '../../common/ui/Section.vue'
import SheetButton from '../../common/ui/SheetButton.vue'
import { occupationGroups, occupationNames } from './occupations'
import { completeSkills, orderedSkills } from './skills'
import {
  abilities, derivedStats, numberOf, occupationFormulas, rollAbility, skillBase, skillBudgets,
  skillPointFields, skillValue, thresholds, type CocEdition,
} from './rules'

const props = defineProps<{ edition: CocEdition; data: SheetData; editing: boolean }>()
const emit = defineEmits<{ change: [key: string, value: SheetData[string]] }>()

const custom = ref(false)
const ordering = ref<'category' | 'kana'>('category')
const occupation = computed(() => typeof props.data.occupation === 'string' ? props.data.occupation : '')
const customOccupation = computed(() => custom.value || Boolean(occupation.value && !occupationNames.includes(occupation.value)))
const abilityRows = computed(() => props.edition === 7 ? [...abilities, { key: 'luck', name: '幸運' } as const] : abilities)
const derived = computed(() => derivedStats(props.edition, props.data))
const derivedParameters = computed<Extract<ViewNode, { type: 'parameters' }>>(() => ({
  type: 'parameters',
  fields: derived.value.map(({ key, label, adjustment }) => ({
    key, label, input: 'number', readonly: true,
    colSpan: adjustment ? 6 : 4,
    baseKey: adjustment ? `${key}Base` : undefined,
    adjustmentKey: adjustment,
  })),
}))
const derivedValues = computed<SheetData>(() => ({
  ...props.data,
  ...Object.fromEntries(derived.value.flatMap(({ key, value, base }) => [[key, value], [`${key}Base`, base ?? null]])),
}))
const currentParameters: Extract<ViewNode, { type: 'parameters' }> = {
  type: 'parameters',
  fields: [
    { key: 'currentHp', label: '現在HP', input: 'number', colSpan: 4 },
    { key: 'currentMp', label: '現在MP', input: 'number', colSpan: 4 },
    { key: 'currentSan', label: '現在SAN', input: 'number', colSpan: 4 },
  ],
}
const skills = computed(() => completeSkills(props.edition, Array.isArray(props.data.skills) ? props.data.skills : []))
const displayedSkills = computed(() => orderedSkills(props.edition, skills.value, ordering.value))
const budgets = computed(() => skillBudgets(props.edition, props.data))
const choices = computed(() => occupationFormulas(props.edition))
const allocations = [
  { type: 'occupation', override: 'occupationBudget', label: '職業ポイント' },
  { type: 'interest', override: 'interestBudget', label: '興味ポイント' },
] as const
const totals = computed(() => allocations.map(item => {
  const base = budgets.value[item.type]
  const limit = numberOf(props.data[item.override]) ?? base
  const used = skills.value.reduce((total, row) => total + (numberOf(row[item.type]) ?? 0), 0)
  return { ...item, base, limit, used, remaining: limit === null ? null : limit - used }
}))

function chooseOccupation(event: Event) {
  const selected = (event.target as HTMLSelectElement).value
  custom.value = selected === '__custom'
  emit('change', 'occupation', custom.value ? '' : selected)
}

function rollAll() {
  for (const { key } of abilityRows.value) emit('change', key, rollAbility(props.edition, key))
}

function updateSkill(id: Cell, key: string, value: Cell) {
  emit('change', 'skills', skills.value.map(row => row.id === id ? { ...row, [key]: value } : row))
}

function addSkill() {
  emit('change', 'skills', [...skills.value, { id: crypto.randomUUID(), name: '', base: 0, custom: 1 }])
}

function removeSkill(id: Cell) {
  emit('change', 'skills', skills.value.filter(row => row.id !== id))
}

function totalSkill(row: TableRow) {
  return skillValue(props.edition, row, props.data)
}
</script>

<template>
  <Section title="能力値" density="compact" collapsible>
    <div v-if="editing" class="coc-actions">
      <SheetButton label="能力値を一括ロール" @click="rollAll" />
    </div>
    <div class="coc-table-scroll" role="region" aria-label="能力値の表" tabindex="0">
      <table class="coc-table ability-table">
        <thead><tr>
          <th scope="col">能力</th>
          <th scope="col">{{ edition === 7 ? '通常値' : '能力値' }}</th>
          <th v-if="edition === 7" scope="col">1/2</th>
          <th v-if="edition === 7" scope="col">1/5</th>
        </tr></thead>
        <tbody><tr v-for="{ key, name } in abilityRows" :key="key">
          <th scope="row">{{ name }} <span v-if="key !== 'luck'" class="ability-code">{{ key.toUpperCase() }}</span></th>
          <td><CellInput v-if="editing" kind="number" compact :label="name" :value="numberOf(data[key])"
            @change="emit('change', key, $event)" /><template v-else>{{ numberOf(data[key]) ?? '—' }}</template></td>
          <template v-if="edition === 7">
            <td>{{ key === 'luck' ? '—' : thresholds(numberOf(data[key]))[0] ?? '—' }}</td>
            <td>{{ key === 'luck' ? '—' : thresholds(numberOf(data[key]))[1] ?? '—' }}</td>
          </template>
        </tr></tbody>
      </table>
    </div>
    <ViewParameters :node="derivedParameters" :data="derivedValues" :readonly="!editing"
      @change="(key, value) => emit('change', key, value)" />
  </Section>

  <Section title="現在値" density="compact">
    <ViewParameters :node="currentParameters" :data="data" :readonly="!editing"
      @change="(key, value) => emit('change', key, value)" />
  </Section>

  <Section title="職業・技能" density="compact" collapsible>
    <div class="coc-occupation">
      <label class="coc-select">{{ editing ? '職業候補・技能の表示順' : '技能の表示順' }}
        <select v-model="ordering">
          <option value="category">カテゴリ順</option><option value="kana">五十音順</option>
        </select>
      </label>
    </div>
    <div v-if="editing" class="coc-occupation">
      <label class="coc-select">職業
        <select :value="customOccupation ? '__custom' : occupation" @change="chooseOccupation">
          <option value="">未選択</option>
          <template v-if="ordering === 'category'">
            <optgroup v-for="group in occupationGroups" :key="group.label" :label="group.label">
              <option v-for="name in group.names" :key="name">{{ name }}</option>
            </optgroup>
          </template>
          <option v-for="name in ordering === 'kana' ? occupationNames : []" :key="name">{{ name }}</option>
          <option value="__custom">自由入力</option>
        </select>
      </label>
      <CellInput v-if="customOccupation" kind="text" floating-label label="自由入力の職業名" :value="occupation"
        @change="emit('change', 'occupation', $event)" />
      <label class="coc-select">職業ポイントの計算式
        <select :value="data.occupationFormula || 'edu'" @change="emit('change', 'occupationFormula', ($event.target as HTMLSelectElement).value)">
          <option v-for="choice in choices" :key="choice.key" :value="choice.key">{{ choice.name }}</option>
        </select>
      </label>
    </div>
    <p v-else>職業 {{ occupation || '—' }}</p>
    <div class="coc-points" aria-label="技能ポイント">
      <div v-for="item in totals" :key="item.type" class="coc-budget">
        <strong>{{ item.label }}</strong>
        <span>{{ item.type === 'occupation' ? budgets.occupationFormula : budgets.interestFormula }} = {{ item.base ?? '—' }}</span>
        <CellInput v-if="editing" kind="number" floating-label :label="item.label + 'の上書き'" caption="上書き"
          :value="numberOf(data[item.override])" @change="emit('change', item.override, $event)" />
        <span class="coc-budget-total" :class="{ 'coc-over': item.remaining !== null && item.remaining < 0 }">
          {{ item.remaining !== null && item.remaining < 0 ? '超過 ' + -item.remaining : '残り ' + (item.remaining ?? '—') }}
          <span>使用 {{ item.used }} / {{ item.limit ?? '—' }}</span>
        </span>
      </div>
    </div>
    <div class="coc-table-scroll" role="region" aria-label="技能の表" tabindex="0">
      <table class="coc-table skill-table">
        <thead><tr>
          <th scope="col">技能</th><th scope="col">初期値</th>
          <th v-for="field in skillPointFields" :key="field.key" scope="col">{{ field.name }}</th>
          <th scope="col">合計</th>
          <th v-if="edition === 7" scope="col">1/2</th><th v-if="edition === 7" scope="col">1/5</th>
          <th v-if="editing" scope="col">操作</th>
        </tr></thead>
        <tbody>
          <template v-for="({ row, category, label }, index) in displayedSkills" :key="String(row.id)">
          <tr v-if="ordering === 'category' && category !== displayedSkills[index - 1]?.category" class="coc-skill-category">
            <th :colspan="7 + (edition === 7 ? 2 : 0) + (editing ? 1 : 0)">{{ label }}</th>
          </tr>
          <tr>
          <th scope="row">
            <CellInput v-if="editing && row.custom" kind="text" compact :label="`技能 ${index + 1} の名前`"
              :value="row.name" @change="updateSkill(row.id, 'name', $event)" />
            <template v-else>{{ row.name || '—' }}</template>
          </th>
          <td>
            <CellInput v-if="editing && row.custom" kind="number" compact :label="`${row.name || '追加技能'}の初期値`"
              :value="numberOf(row.base)" @change="updateSkill(row.id, 'base', $event)" />
            <template v-else>{{ skillBase(edition, row, data) ?? '—' }}</template>
          </td>
          <td v-for="field in skillPointFields" :key="field.key">
            <CellInput v-if="editing" kind="number" compact :label="`${row.name || '追加技能'}の${field.name}`"
              :value="numberOf(row[field.key])" @change="updateSkill(row.id, field.key, $event)" />
            <template v-else>{{ row[field.key] ?? '—' }}</template>
          </td>
          <td class="skill-total">{{ totalSkill(row) ?? '—' }}</td>
          <td v-if="edition === 7">{{ thresholds(totalSkill(row))[0] ?? '—' }}</td>
          <td v-if="edition === 7">{{ thresholds(totalSkill(row))[1] ?? '—' }}</td>
          <td v-if="editing">
            <SheetButton v-if="row.custom" label="削除" :aria-label="`${row.name || '追加技能'}を削除`" @click="removeSkill(row.id)" />
          </td>
          </tr></template>
        </tbody>
      </table>
    </div>
    <div v-if="editing" class="coc-actions"><SheetButton label="技能を追加" @click="addSkill" /></div>
  </Section>
</template>

<style scoped>
.coc-actions, .coc-occupation, .coc-points { display: flex; flex-wrap: wrap; align-items: end; gap: 0.5rem 0.75rem; }
.coc-actions { justify-content: end; }
.coc-table-scroll { overflow-x: auto; border: 1px solid var(--sheet-border, #cbd5e1); border-radius: 0.25rem; }
.coc-table-scroll:focus-visible, .coc-select select:focus-visible { outline: 2px solid var(--sheet-focus, #2563eb); outline-offset: 2px; }
.coc-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; font-variant-numeric: tabular-nums; }
.coc-table-scroll:has(.ability-table) { width: min(100%, 34rem); }
.ability-table { min-width: 15rem; }
.skill-table { min-width: 37rem; }
.coc-table :is(th, td) { min-width: 3.25rem; padding: 0.125rem 0.375rem; border-block-end: 1px solid var(--sheet-divider, #cbd5e1); }
.coc-table :is(th, td) + :is(th, td) { border-inline-start: 1px solid var(--sheet-divider, #cbd5e1); }
.coc-table th { text-align: start; font-weight: 500; }
.coc-table thead th { white-space: nowrap; }
.coc-table td { text-align: center; }
.coc-table thead, .skill-total { background: var(--sheet-label, #f1f5f9); }
.coc-table tr:last-child td, .coc-table tbody tr:last-child th { border-block-end: 0; }
.ability-table th:first-child { width: 38%; }
.skill-table thead th:not(:first-child) { width: 4rem; }
.coc-table-scroll:has(.skill-table) { container-type: inline-size; scroll-padding-inline-start: 7.75rem; }
@container (width < 44rem) {
  .skill-table thead th:first-child { width: 7.75rem; }
  .skill-table thead th:not(:first-child) { width: auto; }
  .skill-table :is(th, td) { padding-inline: 0.1875rem; }
  .skill-table th[scope="row"], .skill-table thead th:first-child {
    position: sticky;
    inset-inline-start: 0;
    z-index: 1;
    background: var(--sheet-surface, white);
    box-shadow: 1px 1px var(--sheet-divider, #cbd5e1);
  }
}
.ability-code { margin-inline-start: 0.25rem; color: var(--sheet-muted, #475569); font-size: 0.75rem; }
.coc-select, .coc-budget { font-size: 0.8125rem; }
.coc-skill-category th { text-align: start; background: var(--sheet-heading, #f1f5f9); }
.coc-select { display: grid; gap: 0.125rem; }
.coc-select select { min-height: 1.75rem; padding: 0 0.375rem; border: 1px solid var(--sheet-border, #94a3b8); border-radius: 0.25rem; background: var(--sheet-surface, white); }
.coc-budget { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.5rem; padding: 0.25rem; font-variant-numeric: tabular-nums; }
.coc-budget :deep(.sheet-q-field) { width: 4.5rem; }
.coc-budget-total { font-weight: 650; }
.coc-budget-total span { margin-inline-start: 0.25rem; color: var(--sheet-muted, #475569); font-weight: 400; }
.coc-over { color: var(--status-accent, #9f1239); }
</style>
