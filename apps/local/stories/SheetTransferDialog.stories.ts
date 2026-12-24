import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { SheetTransferDialog } from '@general-trpg-sheets/sheet-kit'
import { ref } from 'vue'

const meta: Meta<typeof SheetTransferDialog> = {
  title: 'シートパーツ/インポート・エクスポート',
  component: SheetTransferDialog,
  tags: ['autodocs'],
  args: {
    error: '',
    maxBytes: 1024 ** 2,
    formats: [
      { id: 'native', label: '標準シート', suffix: '.sheet.json' },
      { id: 'external', label: '外部形式', suffix: '.external.json', exportNote: '画像は含まれません。' },
    ],
  },
}

export default meta
type Story = StoryObj<typeof meta>

export const Transfer: Story = {
  name: '対応形式の選択',
  render: args => ({
    components: { SheetTransferDialog },
    setup() {
      const dialog = ref<InstanceType<typeof SheetTransferDialog>>()
      const status = ref('')
      function complete(operation: string, format: string) {
        status.value = `${operation}形式 ${format}`
        dialog.value?.close()
      }
      return { args, dialog, status, complete }
    },
    template: `
      <button type="button" @click="dialog?.open('import')">インポート</button>
      <button type="button" @click="dialog?.open('export')">エクスポート</button>
      <SheetTransferDialog ref="dialog" v-bind="args"
        @submit="(_, format) => complete('インポート', format)"
        @download="format => complete('エクスポート', format)" />
      <p role="status">{{ status }}</p>
    `,
  }),
}
