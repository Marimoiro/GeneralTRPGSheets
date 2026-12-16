import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { CellPopupEdit, NumberStepper, Parameter, ParameterBox, SheetTable, type Cell } from '@general-trpg-sheets/sheet-kit'
import { paletteProperties } from '../src/layouts/sheet-palettes'
import '../src/css/sheet-theme.css'

const meta: Meta = {
  title: 'シートパーツ/その場で編集',
  component: CellPopupEdit,
  subcomponents: { NumberStepper },
  tags: ['autodocs'],
}
export default meta
type Story = StoryObj

export const CellEditor: Story = {
  name: 'セル編集の確定・取消',
  parameters: { docs: { source: { language: 'html', code: `<CellPopupEdit label="射程" kind="text" :value="range"
  :suggestions="['至近', '視界', '武器']" @save="range = $event" />` } } },
  render: () => ({
    components: { CellPopupEdit, SheetTable },
    setup() {
      const range = ref<Cell>('20m')
      const groups = computed(() => [{ id: 'effects', rows: [
        { id: 'echo', cells: { name: '残響', range: range.value } },
      ] }])
      const columns = [{ key: 'name', label: '名称' }, { key: 'range', label: '射程' }]
      const suggestions = ['至近', '視界', '武器']
      return { range, groups, columns, suggestions, theme: paletteProperties('残響', 'light') }
    },
    template: `
      <div class="sheet-theme" :style="theme" style="max-width: 30rem; margin-inline: auto;">
        <SheetTable title="エフェクト" :columns="columns" :groups="groups">
          <template #cell="{ column, value }">
            <CellPopupEdit v-if="column.key === 'range'" label="射程" kind="text"
              :value="value" :suggestions="suggestions" @save="range = $event" />
            <template v-else>{{ value }}</template>
          </template>
        </SheetTable>
      </div>
    `,
  }),
}

export const SessionNumbers: Story = {
  name: 'セッション用の数値ステッパー',
  parameters: { docs: { source: { language: 'html', code: `<NumberStepper v-model="hp" label="現在HP" :min="0" :max="34" />` } } },
  render: () => ({
    components: { NumberStepper, Parameter, ParameterBox },
    setup: () => ({ hp: ref(24), erosion: ref(78), theme: paletteProperties('残響', 'light') }),
    template: `
      <div class="sheet-theme" :style="theme" style="max-width: 25rem; margin-inline: auto;">
        <ParameterBox title="セッション中の値">
          <Parameter title="現在HP" :col-span="6">
            <NumberStepper v-model="hp" label="現在HP" :max="34" />
          </Parameter>
          <Parameter title="侵蝕率" :col-span="6">
            <NumberStepper v-model="erosion" label="侵蝕率" />
          </Parameter>
        </ParameterBox>
      </div>
    `,
  }),
}
