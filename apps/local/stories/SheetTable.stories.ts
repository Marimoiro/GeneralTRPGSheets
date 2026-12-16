import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { SheetTable, StatusLabel, type SheetTableColumn, type SheetTableGroup } from '@general-trpg-sheets/sheet-kit'
import CellInput from '../../../sheet-kit/common/ui/CellInput.vue'
import ParameterLayout from '../../../sheet-kit/common/ui/ParameterLayout.vue'
import { paletteProperties } from '../src/layouts/sheet-palettes'
import '../src/css/sheet-theme.css'

const meta = {
  title: 'シートパーツ/表',
  component: SheetTable,
  subcomponents: { StatusLabel },
  tags: ['autodocs'],
  parameters: { docs: { description: { component: '列と行グループを指定して表を描画します。詳細は既定で行全体から開閉し、detailColumn で開閉範囲を特定の列に限定できます。cell と detail スロットで中身を差し替えられます。' } } },
} satisfies Meta<typeof SheetTable>
export default meta
type Story = StoryObj<typeof meta>

export const Details: Story = {
  name: '明細行とセル入力',
  parameters: { docs: { source: { language: 'html', code: `<script setup lang="ts">
import { SheetTable, type SheetTableColumn, type SheetTableGroup } from '@general-trpg-sheets/sheet-kit'

const columns: SheetTableColumn[] = [
  { key: 'name', label: '名称' },
  { key: 'range', label: '射程' },
]
const groups: SheetTableGroup[] = [{
  id: 'effects',
  rows: [{
    id: 'echo',
    cells: { name: '残響', range: '20m' },
    detail: '音の反響で周囲の動きを探る。',
  }],
}]
</script>

<template>
  <SheetTable title="エフェクト" :columns="columns" :groups="groups" />
</template>` } } },
  args: {
    title: 'エフェクト',
    columns: [
      { key: 'name', label: '名称' },
      { key: 'level', label: 'Lv', align: 'center' },
      { key: 'cost', label: '侵蝕値', align: 'center' },
      { key: 'range', label: '射程', align: 'center' },
    ],
    groups: [{ id: 'effects', rows: [
      { id: 'echo', cells: { name: '残響', level: 1, cost: '5+2', range: '20m' }, detail: '音の反響で周囲の動きを探る。障害物の向こう側にも届く。' },
      { id: 'signal', cells: { name: '微弱信号', level: 2, cost: '効果参照', range: '視界' }, detail: '周囲の電子機器に残った信号を拾う。' },
    ] }],
  },
  render: (args) => ({
    components: { CellInput, SheetTable },
    setup() {
      const editing = ref(false)
      const collapsibleDetails = ref(true)
      const groups = ref(args.groups.map(group => ({
        ...group,
        rows: group.rows.map(row => ({ ...row, cells: { ...row.cells } })),
      })))
      const ranges = ['至近', '視界', '武器']
      return { args, editing, collapsibleDetails, groups, ranges, theme: paletteProperties('残響', 'light') }
    },
    template: `
      <div class="sheet-theme" :style="theme" style="max-width: 42rem; margin-inline: auto;">
        <div style="display: flex; flex-wrap: wrap; gap: .25rem 1rem; margin-block-end: .5rem;">
          <label><input v-model="editing" type="checkbox"> セルを編集</label>
          <label><input v-model="collapsibleDetails" type="checkbox"> 明細を個別に開閉</label>
        </div>
        <SheetTable :title="args.title" :columns="args.columns" :groups="groups"
          :collapsible-details="collapsibleDetails">
          <template #cell="{ row, column, value }">
            <CellInput v-if="editing && column.key !== 'name'" compact
              :label="row.cells.name + 'の' + column.label"
              :kind="column.key === 'level' ? 'number' : 'text'"
              :suggestions="column.key === 'range' ? ranges : undefined"
              :value="value" @change="row.cells[column.key] = $event" />
            <span v-else>{{ value ?? '—' }}</span>
          </template>
        </SheetTable>
      </div>
    `,
  }),
}

export const HoverDetails: Story = {
  name: '行のクリックとホバー',
  args: Details.args,
  render: (args) => ({
    components: { ParameterLayout, SheetTable },
    setup() {
      const hovered = ref<{ groupId: string; rowId: string }>()
      const pinned = ref<{ groupId: string; rowId: string }>()
      const openDetails = computed(() => {
        const details: Record<string, string[]> = {}
        for (const entry of [hovered.value, pinned.value]) {
          if (entry) (details[entry.groupId] ??= []).push(entry.rowId)
        }
        return details
      })

      function onHover(groupId: string, rowId: string, hovering: boolean) {
        if (hovering) hovered.value = { groupId, rowId }
        else if (hovered.value?.groupId === groupId && hovered.value.rowId === rowId) hovered.value = undefined
      }

      function onToggle(groupId: string, rowId: string) {
        const sameRow = pinned.value?.groupId === groupId && pinned.value.rowId === rowId
        pinned.value = sameRow ? undefined : { groupId, rowId }
        if (sameRow) onHover(groupId, rowId, false)
      }

      return { args, openDetails, onHover, onToggle, theme: paletteProperties('残響', 'light') }
    },
    template: `
      <div class="sheet-theme" :style="theme" style="max-width: 64rem; margin-inline: auto;">
        <ParameterLayout>
          <SheetTable title="行のどこを押しても開く" :columns="args.columns" :groups="args.groups" />
          <SheetTable title="射程を押すか、ホバーで開く" :columns="args.columns" :groups="args.groups"
            detail-column="range" :open-details="openDetails" @row-hover="onHover" @detail-toggle="onToggle">
            <template #detail="{ row }">
              <strong>効果</strong><br>{{ row.detail }}
            </template>
          </SheetTable>
        </ParameterLayout>
      </div>
    `,
  }),
}

const comboColumns: SheetTableColumn[] = [
  { key: 'condition', label: '条件' },
  { key: 'dice', label: 'ダイス', align: 'end' },
  { key: 'critical', label: 'C値', align: 'end' },
  { key: 'modifier', label: '達成値修正', align: 'end' },
  { key: 'attack', label: '攻撃力', align: 'end' },
]
const comboGroups: SheetTableGroup[] = [
  { id: 'echo', label: '残響', rows: [
    { id: 'base', cells: { condition: '100%未満', dice: 6, critical: 8, modifier: 0, attack: 14 } },
    { id: 'boosted', cells: { condition: '100%以上', dice: 9, critical: 7, modifier: 0, attack: 16 } },
  ] },
  { id: 'pulse', label: '閃光', rows: [
    { id: 'base', cells: { condition: '100%未満', dice: 5, critical: 8, modifier: 2, attack: 11 } },
    { id: 'boosted', cells: { condition: '100%以上', dice: 8, critical: 7, modifier: 2, attack: 13 } },
  ] },
]

export const Groups: Story = {
  name: 'グループ行',
  args: { title: 'コンボ', columns: comboColumns, groups: comboGroups },
}

export const StatusLabels: Story = {
  name: '状態ラベルと行・セルの強調',
  args: {
    title: 'ロイス',
    columns: [
      { key: 'name', label: '対象' },
      { key: 'positive', label: 'ポジティブ' },
      { key: 'negative', label: 'ネガティブ' },
      { key: 'status', label: '状態' },
    ],
    groups: [{ id: 'lois', rows: [
      { id: 'aoi', cells: { name: '篠宮 葵', positive: '信頼', negative: '不安', status: 'Sロイス' }, emphasized: true },
      { id: 'district', cells: { name: '旧市街', positive: '懐旧', negative: '悔悟', status: 'タイタス' }, emphasizedCells: ['status'] },
      { id: 'station', cells: { name: '旧駅舎', positive: '好奇心', negative: '不安', status: 'ロイス' } },
    ] }],
  },
  render: (args) => ({
    components: { SheetTable, StatusLabel },
    setup: () => ({ args, theme: paletteProperties('残響', 'light') }),
    template: `
      <div class="sheet-theme" :style="theme" style="max-width: 42rem; margin-inline: auto;">
        <SheetTable v-bind="args">
          <template #cell="{ column, value, row }">
            <StatusLabel v-if="column.key === 'status'" :accent="row.id === 'district' || row.id === 'aoi'">
              {{ value }}
            </StatusLabel>
            <template v-else>{{ value }}</template>
          </template>
        </SheetTable>
      </div>
    `,
  }),
}
