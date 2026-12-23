import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import AppearanceControls from '../src/components/AppearanceControls.vue'
import CatalogPanel from '../src/components/CatalogPanel.vue'
import { paletteProperties, type ColorMode, type PaletteName } from '../src/layouts/sheet-palettes'
import '../src/css/sheet-theme.css'

const meta: Meta = {
  title: '管理画面/表示設定',
  component: AppearanceControls,
  subcomponents: { CatalogPanel },
  tags: ['autodocs'],
  parameters: { docs: { description: { component: '配色と表示モードを v-model:palette、v-model:mode で親に渡します。' } } },
}
export default meta
type Story = StoryObj

export const Settings: Story = {
  name: '配色・表示モード',
  render: () => ({
    components: { AppearanceControls, CatalogPanel },
    setup() {
      const palette = ref<PaletteName | ''>('')
      const mode = ref<ColorMode | ''>('')
      const theme = computed(() => paletteProperties(palette.value || '残響', mode.value || 'light'))
      return { palette, mode, theme }
    },
    template: `
      <div class="sheet-theme" :data-mode="mode || 'light'" :style="theme" style="max-width: 24rem; color: var(--ink)">
        <CatalogPanel title="表示">
          <div style="padding: 1rem">
            <AppearanceControls v-model:palette="palette" v-model:mode="mode" />
          </div>
        </CatalogPanel>
      </div>`,
  }),
}
