import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { SheetField, SheetSurface, SheetView, type Sheet, type SheetData } from '@general-trpg-sheets/sheet-kit'
import { systems } from '@general-trpg-sheets/sheet-kit/systems'
import SheetImageGallery from '../src/components/SheetImageGallery.vue'
import { paletteProperties, type ColorMode } from '../src/layouts/sheet-palettes'
import viewSource from '../../../sheet-kit/systems/adventurer/view.yml?raw'
import '../src/css/sheet-theme.css'

const blueprint = systems.find(system => system.id === 'adventurer')!
const meta: Meta = {
  title: 'シートパーツ/システムの組み立て',
  component: SheetView,
  subcomponents: { SheetSurface, SheetField },
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: { component: '冒険者の実際の view.yml を使った例です。共通の紙面、項目、表、メモを編集と閲覧で使い回します。' },
      source: { code: viewSource, language: 'yaml' },
    },
  },
}
export default meta
type Story = StoryObj

function renderSheet(editing: boolean, defaultMode: ColorMode) {
  return () => ({
    components: { SheetSurface, SheetView, SheetImageGallery },
    setup() {
      const sheet = ref<Sheet>({
        systemId: blueprint.id,
        blueprintVersion: blueprint.version,
        data: {
          ...structuredClone(blueprint.initialData),
          skills: [{ name: '野営', level: 2 }, { name: '道案内', level: 1 }],
          notes: '北の街道で補給を済ませる。',
        },
      })
      const mode = ref(defaultMode)
      const theme = computed(() => paletteProperties('青磁', mode.value))
      function update(key: string, value: SheetData[string]) { sheet.value.data[key] = value }
      return { sheet, nodes: editing ? blueprint.editView : blueprint.displayView, editing, mode, theme, update }
    },
    template: `
      <div class="sheet-theme" :data-mode="mode" :style="theme">
        <SheetSurface width="wide">
          <template #heading><h1>{{ sheet.data.name }}</h1></template>
          <SheetView :nodes="nodes" :data="sheet.data" :readonly="!editing" @change="update">
            <template v-if="editing" #images>
              <SheetImageGallery :sheet="sheet" editing @change="sheet.images = $event" />
            </template>
          </SheetView>
        </SheetSurface>
      </div>`,
  })
}

export const Edit: Story = { name: 'YAMLから組み立てる・編集', render: renderSheet(true, 'light') }
export const Display: Story = { name: 'YAMLから組み立てる・閲覧', render: renderSheet(false, 'dark') }
