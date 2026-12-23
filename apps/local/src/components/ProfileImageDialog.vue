<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import type { Sheet, SheetImage } from '@general-trpg-sheets/sheet-kit'
import { encodeProfileImage } from '../profileImage'
import { maxSheetFileBytes, maxSheetFileMiB, serializeSheetFile } from '../sheetFile'

const props = defineProps<{ sheet: Sheet }>()
const images = computed(() => props.sheet.images ?? [])
const emit = defineEmits<{ change: [images: SheetImage[]]; reading: [reading: boolean] }>()
const input = useTemplateRef<HTMLInputElement>('input')
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const dialogTitle = useId()
const maxImages = 3
const error = ref('')
const reading = ref(false)

function open() {
  error.value = ''
  dialog.value?.showModal()
}
defineExpose({ open })

function setMain(index: number) {
  const selected = images.value[index]
  if (!selected || index === 0) return
  emit('change', [selected, ...images.value.filter((_, i) => i !== index)])
}

async function addImages(event: Event) {
  const field = event.target as HTMLInputElement
  const files = Array.from(field.files ?? [])
  field.value = ''
  if (!files.length || reading.value) return
  reading.value = true
  emit('reading', true)
  error.value = ''
  const nextImages = [...images.value]
  const messages = new Set<string>()
  let bytes = new Blob([serializeSheetFile(props.sheet)]).size
  try {
    for (const file of files) {
      if (nextImages.length >= maxImages) {
        messages.add('画像は3枚まで登録できます。')
        break
      }
      try {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          messages.add('JPEG、PNG、WebP の画像を選んでください。')
          continue
        }
        const image = { name: file.name, src: await encodeProfileImage(file) }
        const addedBytes = new TextEncoder().encode(JSON.stringify(image, null, 2)).length + 24
        if (bytes + addedBytes > maxSheetFileBytes) {
          messages.add(`画像込みのシートは ${maxSheetFileMiB} MiB まで保存できます。`)
          continue
        }
        bytes += addedBytes
        nextImages.push(image)
      } catch { messages.add(`「${file.name}」を読み込めませんでした。`) }
    }
    if (nextImages.length !== images.value.length) emit('change', nextImages)
  } finally {
    error.value = [...messages].join(' ')
    reading.value = false
    emit('reading', false)
  }
}
</script>

<template>
  <dialog ref="dialog" class="gallery-dialog" :aria-labelledby="dialogTitle"
    @cancel="reading && $event.preventDefault()">
    <h2 :id="dialogTitle">プロフィール画像</h2>
    <p>最大3枚。画像は再圧縮し、1枚500 KB以下で登録します。</p>
    <input ref="input" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden @change="addImages" />
    <p v-if="error" role="alert" class="gallery-error">{{ error }}</p>
    <ul v-if="images.length" class="gallery-items">
      <li v-for="(image, index) in images" :key="index">
        <img :src="image.src" :alt="image.name" decoding="async" loading="lazy" />
        <span v-if="index === 0" class="gallery-main">メイン画像</span>
        <button v-else type="button" class="gallery-add" :disabled="reading" @click="setMain(index)">メインに設定</button>
        <button type="button" class="gallery-remove" :disabled="reading"
          :aria-label="`画像 ${index + 1} を削除`" @click="emit('change', images.filter((_, i) => i !== index))">削除</button>
      </li>
    </ul>
    <div class="gallery-actions">
      <button type="button" class="gallery-add" :disabled="reading || images.length >= maxImages"
        @click="input?.click()">{{ reading ? '画像を処理中…' : '＋ 画像を追加' }}</button>
      <button type="button" class="gallery-add" :disabled="reading" @click="dialog?.close()">閉じる</button>
    </div>
  </dialog>
</template>

<style scoped>
.gallery-dialog { width: min(32rem, calc(100% - 2rem)); max-height: calc(100dvh - 2rem); overflow: auto; margin: auto; border: 1px solid var(--sheet-border); border-radius: 0.25rem; padding: 1rem; background: var(--sheet-surface); color: var(--sheet-foreground); }
.gallery-dialog[open] { display: grid; gap: 0.75rem; }
.gallery-dialog::backdrop { background: rgb(0 0 0 / 45%); }
.gallery-dialog h2 { font-size: 1.125rem; font-weight: 700; }
.gallery-dialog p { font-size: 0.8125rem; }
.gallery-actions { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem; }
.gallery-items { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 6rem), 1fr)); gap: 0.5rem; }
.gallery-items li { display: grid; gap: 0.25rem; min-width: 0; }
.gallery-items img { width: 100%; max-height: 16rem; object-fit: contain; background: var(--sheet-label); border: 1px solid var(--sheet-border); border-radius: 0.25rem; }
.gallery-add, .gallery-remove { border: 1px solid var(--sheet-border); border-radius: 0.25rem; padding: 0.375rem 0.625rem; font-size: 0.8125rem; background: var(--sheet-surface); }
.gallery-add:hover, .gallery-remove:hover { background: var(--sheet-label); }
.gallery-add:disabled, .gallery-remove:disabled { opacity: 0.55; }
.gallery-remove { justify-self: end; }
.gallery-main { align-self: center; text-align: center; font-size: 0.8125rem; font-weight: 650; }
.gallery-error { color: var(--status-accent); font-size: 0.8125rem; overflow-wrap: anywhere; }
</style>
