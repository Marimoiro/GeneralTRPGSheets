import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ImageCarousel, type Sheet } from '@general-trpg-sheets/sheet-kit'
import { ref } from 'vue'
import ProfileImageDialog from '../src/components/ProfileImageDialog.vue'
import SheetImageGallery from '../src/components/SheetImageGallery.vue'
import { paletteProperties } from '../src/layouts/sheet-palettes'
import '../src/css/sheet-theme.css'

const meta: Meta = {
  title: 'シートパーツ/プロフィール画像',
  component: SheetImageGallery,
  subcomponents: { ImageCarousel, ProfileImageDialog },
  tags: ['autodocs'],
  parameters: { docs: { description: { component: '画像枠と管理ダイアログ。画像変更は change、処理中の状態は reading で親に通知します。' } } },
}
export default meta
type Story = StoryObj

function sampleImages() {
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 200
  const context = canvas.getContext('2d')!
  return ['#51439e', '#20675c', '#a12949'].map((color, index) => {
    context.fillStyle = color
    context.fillRect(0, 0, 160, 200)
    context.fillStyle = '#ffffff'
    context.font = '42px system-ui'
    context.textAlign = 'center'
    const name = `画像サンプル ${index + 1}`
    context.fillText(String(index + 1), 80, 115)
    return { name, src: canvas.toDataURL() }
  })
}

function renderGallery(editing: boolean, populated: boolean, openDialog = false) {
  return () => ({
    components: { SheetImageGallery, ProfileImageDialog },
    setup() {
      const sheet = ref<Sheet>({ systemId: 'dx3rd', blueprintVersion: 1, data: {}, images: populated ? sampleImages() : [] })
      return { sheet, editing, openDialog, theme: paletteProperties('残響', 'light') }
    },
    template: `
      <div class="sheet-theme" :style="theme">
        <template v-if="openDialog">
          <button type="button" @click="$refs.dialog.open()">画像ダイアログを開く</button>
          <ProfileImageDialog ref="dialog" :sheet="sheet" @change="sheet.images = $event" />
        </template>
        <div v-else style="max-width: 20rem">
          <SheetImageGallery :sheet="sheet" :editing="editing" @change="sheet.images = $event" />
        </div>
      </div>`,
  })
}

export const Empty: Story = { name: '未登録・編集', render: renderGallery(true, false) }
export const Readonly: Story = { name: '3枚登録済み・閲覧', render: renderGallery(false, true) }
export const EditCarousel: Story = { name: 'メイン画像の変更・編集', render: renderGallery(true, true) }
export const Manage: Story = { name: '画像管理ダイアログ', render: renderGallery(true, true, true) }
