import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import type { Cell } from '@general-trpg-sheets/sheet-kit'
import CellInput from '../../../sheet-kit/common/ui/CellInput.vue'
import Parameter from '../../../sheet-kit/common/ui/Parameter.vue'
import ParameterBox from '../../../sheet-kit/common/ui/ParameterBox.vue'
import { paletteProperties } from '../src/layouts/sheet-palettes'
import '../src/css/sheet-theme.css'

const meta = {
  title: 'シートパーツ/自由記入欄',
  component: CellInput,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: 'CellInput の kind に textarea を指定すると、縦幅を調整できる自由記入欄になります。' } } },
} satisfies Meta<typeof CellInput>
export default meta

export const LongText: StoryObj<typeof meta> = {
  name: '入力・スクロール・縦幅変更',
  parameters: { docs: { source: { language: 'html', code: `<script setup lang="ts">
import { ref } from 'vue'
import { CellInput, Parameter, ParameterBox, type Cell } from '@general-trpg-sheets/sheet-kit'

const notes = ref<Cell>('')
</script>

<template>
  <ParameterBox title="自由記入">
    <Parameter title="メモ" :col-span="12">
      <CellInput label="メモ" kind="textarea" :value="notes" @change="notes = $event" />
    </Parameter>
  </ParameterBox>
</template>` } } },
  args: {
    kind: 'textarea',
    label: 'メモ',
    value: [
      '旧駅舎の構内放送が聞こえたのは、終電の後だった。',
      '改札の時計は止まっていたが、待合室には明かりがついていた。',
      '',
      '閉鎖前に働いていた人に、放送の声を聞いたことがあるか確認する。',
      '次に旧市街へ行くときは、兄が残した録音を持っていく。',
    ].join('\n'),
  },
  render: (args) => ({
    components: { CellInput, Parameter, ParameterBox },
    setup() {
      const value = ref<Cell>(args.value)
      return { args, value, theme: paletteProperties('残響', 'light') }
    },
    template: `
      <div class="sheet-theme" :style="theme" style="max-width: 36rem; margin-inline: auto;">
        <ParameterBox title="自由記入">
          <Parameter :title="args.label" :col-span="12">
            <CellInput :kind="args.kind" :label="args.label" :value="value"
              style="font-size: .875rem; font-weight: 400;" @change="value = $event" />
          </Parameter>
        </ParameterBox>
      </div>
    `,
  }),
}
