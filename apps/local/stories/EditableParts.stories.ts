import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, onUnmounted, ref } from 'vue'
import { CheckField, ImageFrame, SheetTable, type SheetTableRow } from '@general-trpg-sheets/sheet-kit'
import CellInput from '../../../sheet-kit/common/ui/CellInput.vue'
import { paletteProperties } from '../src/layouts/sheet-palettes'
import '../src/css/sheet-theme.css'

const meta: Meta = {
  title: 'シートパーツ/編集',
  component: SheetTable,
  subcomponents: { CheckField, ImageFrame },
  tags: ['autodocs'],
  parameters: { docs: { description: { component: '表の行操作、チェック欄、画像枠の使い方です。データ更新と画像の取得は親が担当します。' } } },
}
export default meta
type Story = StoryObj

export const ResponsiveLabels: Story = {
  name: '列幅に応じた見出しとツールチップ',
  render: () => ({
    components: { SheetTable },
    setup() {
      const width = ref(180)
      const columns = [
        { key: 'timing', label: 'タイミング', shortLabel: 'TM' },
        { key: 'effect', label: '攻撃力/効果値/回復', shortLabel: '効果' },
      ]
      const groups = [{ id: 'effects', rows: [{ id: 'one', cells: { timing: '常時', effect: 5 } }] }]
      return { width, columns, groups }
    },
    template: `
      <label>表の幅 {{ width }}px <input type="range" v-model.number="width" min="140" max="560" /></label>
      <div :style="{ width: width + 'px' }">
        <SheetTable title="エフェクト" :columns="columns" :groups="groups" />
      </div>`,
  }),
}

export const Rows: Story = {
  name: '行の追加・削除・並べ替え',
  parameters: { docs: { source: { language: 'html', code: `<!-- columns、groups と行操作のハンドラーは親で定義 -->
<SheetTable title="装備" :columns="columns" :groups="groups" row-actions
  @add-row="addRow" @remove-row="removeRow" @move-row="moveRow">
  <template #cell="{ row, column, value }">
    <CheckField v-if="column.key === 'equipped'"
      :label="row.cells.name + 'を装備中'"
      :show-label="false"
      :model-value="value === 1"
      @update:model-value="row.cells.equipped = $event ? 1 : 0" />
    <template v-else>{{ value }}</template>
  </template>
</SheetTable>` } } },
  render: () => ({
    components: { CellInput, CheckField, SheetTable },
    setup() {
      const columns = [
        { key: 'name', label: '名称' },
        { key: 'equipped', label: '装備中', align: 'center' },
      ] as const
      const rows = ref<SheetTableRow[]>([
        { id: 'coat', cells: { name: '防護コート', equipped: 1 } },
        { id: 'recorder', cells: { name: '録音機', equipped: 0 } },
        { id: 'light', cells: { name: '携帯ライト', equipped: 0 } },
      ])
      const groups = computed(() => [{ id: 'equipment', rows: rows.value }])
      const message = ref('')
      let nextId = 1

      function addRow() {
        rows.value.push({ id: `item-${nextId++}`, cells: { name: '', equipped: 0 } })
        message.value = `${rows.value.length}行目を追加しました。`
      }

      function removeRow(_groupId: string, rowId: string) {
        const index = rows.value.findIndex(row => row.id === rowId)
        if (index < 0) return
        rows.value.splice(index, 1)
        message.value = `${index + 1}行目を削除しました。`
      }

      function moveRow(_groupId: string, rowId: string, targetId: string, position: 'before' | 'after') {
        const index = rows.value.findIndex(row => row.id === rowId)
        if (index < 0 || rowId === targetId || !rows.value.some(row => row.id === targetId)) return
        const [row] = rows.value.splice(index, 1)
        const target = rows.value.findIndex(row => row.id === targetId) + Number(position === 'after')
        rows.value.splice(target, 0, row)
        message.value = `${row.cells.name || '項目'}を${target + 1}行目に移動しました。`
      }

      return { columns, groups, message, addRow, removeRow, moveRow, theme: paletteProperties('残響', 'light') }
    },
    template: `
      <div class="sheet-theme" :style="theme" style="max-width: 42rem; margin-inline: auto;">
        <SheetTable title="装備" :columns="columns" :groups="groups" row-actions
          @add-row="addRow" @remove-row="removeRow" @move-row="moveRow">
          <template #cell="{ row, column, value }">
            <CellInput v-if="column.key === 'name'" compact kind="text"
              :label="'装備名 ' + (groups[0].rows.indexOf(row) + 1)"
              :value="value" @change="row.cells.name = $event" />
            <CheckField v-else :model-value="value === 1" :show-label="false"
              :label="(row.cells.name || '新しい項目') + 'を装備中'"
              @update:model-value="row.cells.equipped = $event ? 1 : 0" />
          </template>
        </SheetTable>
        <p aria-live="polite" style="margin: .375rem 0 0; font-size: .875rem;">{{ message }}</p>
      </div>
    `,
  }),
}

export const ProfileImage: Story = {
  name: 'プロフィール画像枠',
  parameters: { docs: { source: { language: 'html', code: `<script setup lang="ts">
import { ImageFrame } from '@general-trpg-sheets/sheet-kit'

defineProps<{ imageUrl?: string }>()
</script>

<template>
  <ImageFrame :src="imageUrl" alt="キャラクターの立ち絵" aspect-ratio="3 / 4">
    画像なし
  </ImageFrame>
</template>` } } },
  render: () => ({
    components: { ImageFrame },
    setup() {
      const src = ref<string>()
      function chooseImage(event: Event) {
        const file = (event.target as HTMLInputElement).files?.[0]
        if (!file) return
        if (src.value) URL.revokeObjectURL(src.value)
        src.value = URL.createObjectURL(file)
      }
      onUnmounted(() => { if (src.value) URL.revokeObjectURL(src.value) })
      return { src, chooseImage, theme: paletteProperties('残響', 'light') }
    },
    template: `
      <div class="sheet-theme" :style="theme" style="display: grid; gap: .5rem; max-width: 18rem;">
        <ImageFrame :src="src" alt="選択したプロフィール画像" />
        <label>プロフィール画像 <input type="file" accept="image/*" @change="chooseImage"></label>
      </div>
    `,
  }),
}
