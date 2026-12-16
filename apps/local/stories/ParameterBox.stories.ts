import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { reactive } from 'vue'
import type { Cell } from '../../../sheet-kit/common/core/contracts'
import CellInput from '../../../sheet-kit/common/ui/CellInput.vue'
import Parameter from '../../../sheet-kit/common/ui/Parameter.vue'
import ParameterBox from '../../../sheet-kit/common/ui/ParameterBox.vue'
import ParameterLayout from '../../../sheet-kit/common/ui/ParameterLayout.vue'

const meta = {
  title: 'シートパーツ/パラメーター',
  component: ParameterBox,
  subcomponents: { Parameter, ParameterLayout },
  tags: ['autodocs'],
  parameters: { docs: { description: { component: '見出しと値を12分割の枠にまとめます。ParameterLayoutで枠をレスポンシブに並べます。' } } },
} satisfies Meta<typeof ParameterBox>
export default meta
type Story = StoryObj<typeof meta>

export const CharacterStats: Story = {
  name: '副能力値と能力値',
  parameters: { docs: { source: { language: 'html', code: `<script setup lang="ts">
import { Parameter, ParameterBox, ParameterLayout } from '@general-trpg-sheets/sheet-kit'
</script>

<template>
  <ParameterLayout>
    <ParameterBox title="副能力値">
      <Parameter title="HP最大値" :col-span="6">34</Parameter>
      <Parameter title="行動値" :col-span="6">6</Parameter>
    </ParameterBox>
    <ParameterBox title="能力値">
      <Parameter title="肉体" :col-span="6">6</Parameter>
      <Parameter title="感覚" :col-span="6">2</Parameter>
    </ParameterBox>
  </ParameterLayout>
</template>` } } },
  render: () => ({
    components: { ParameterBox, Parameter, ParameterLayout },
    template: `
      <ParameterLayout style="max-width: 64rem; margin-inline: auto;">
        <ParameterBox aria-label="副能力値">
          <Parameter title="HP最大値" :col-span="2">34</Parameter>
          <Parameter title="常備化" :col-span="2">4</Parameter>
          <Parameter title="財産" :col-span="2">3</Parameter>
          <Parameter title="行動値" :col-span="2">6</Parameter>
          <Parameter title="戦闘移動" :col-span="2">11m</Parameter>
          <Parameter title="全力移動" :col-span="2">22m</Parameter>
        </ParameterBox>
        <ParameterBox title="能力値">
          <Parameter title="肉体" :col-span="3">6</Parameter>
          <Parameter title="感覚" :col-span="3">2</Parameter>
          <Parameter title="精神" :col-span="3">2</Parameter>
          <Parameter title="社会" :col-span="3">1</Parameter>
        </ParameterBox>
      </ParameterLayout>
    `,
  }),
}

export const MixedWidths: Story = {
  name: 'セル幅と見出し',
  render: () => ({
    components: { ParameterBox, Parameter },
    template: `
      <ParameterBox title="移動" style="max-width: 24rem;">
        <Parameter title="行動値" :col-span="4">0</Parameter>
        <Parameter title="戦闘移動" :col-span="8">未入力</Parameter>
      </ParameterBox>
    `,
  }),
}

export const EffectInputs: Story = {
  name: 'エフェクトの入力と表示',
  render: () => ({
    components: { CellInput, Parameter, ParameterBox, ParameterLayout },
    setup() {
      const fields = [
        { key: 'level', label: 'Lv', kind: 'number', suggestions: undefined },
        { key: 'cost', label: '侵蝕値', kind: 'text', suggestions: undefined },
        { key: 'range', label: '射程', kind: 'text', suggestions: ['至近', '視界', '武器'] },
      ] as const
      const values = reactive<Record<(typeof fields)[number]['key'], Cell>>({
        level: 1,
        cost: '5+2',
        range: '20m',
      })
      return { fields, values }
    },
    template: `
      <ParameterLayout style="max-width: 54rem; margin-inline: auto;">
        <ParameterBox title="入力">
          <Parameter v-for="field in fields" :key="field.key" :title="field.label" :col-span="4">
            <CellInput compact :label="field.label" :kind="field.kind" :value="values[field.key]"
              :suggestions="field.suggestions" @change="values[field.key] = $event" />
          </Parameter>
        </ParameterBox>
        <ParameterBox title="表示">
          <Parameter v-for="field in fields" :key="field.key" :title="field.label" :col-span="4">
            {{ values[field.key] === '' ? '未入力' : values[field.key] ?? '未入力' }}
          </Parameter>
        </ParameterBox>
      </ParameterLayout>
    `,
  }),
}
