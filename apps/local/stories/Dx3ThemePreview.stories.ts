import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Dx3ThemePreview from './Dx3ThemePreview.vue'

const meta = {
  title: 'テーマ/DX3rd',
  component: Dx3ThemePreview,
} satisfies Meta<typeof Dx3ThemePreview>
export default meta

export const CharacterNote: StoryObj<typeof meta> = {
  name: '卓上のキャラクターノート',
  parameters: { layout: 'fullscreen' },
}
