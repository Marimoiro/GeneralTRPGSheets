import type { Meta, StoryObj } from '@storybook/vue3-vite'
import PaletteGallery from './PaletteGallery.vue'

const meta = {
  title: 'テーマ/カラーパレット',
  component: PaletteGallery,
} satisfies Meta<typeof PaletteGallery>

export default meta

export const Comparison: StoryObj<typeof meta> = { name: 'ライトとダークの比較' }
