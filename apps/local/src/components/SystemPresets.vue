<script setup lang="ts">
import { ref } from 'vue'
import { QBtn, QCard, QDialog } from 'quasar'
import { matClose, matLibraryBooks } from '@quasar/extras/material-icons'
import { hasPresets, systemPresets } from '@general-trpg-sheets/sheet-kit/systems'

const props = defineProps<{ systemId: string; replaceDraft?: boolean; busy?: boolean }>()
const emit = defineEmits<{ select: [key: string, replace: boolean] }>()
const presets = ref<Awaited<ReturnType<typeof systemPresets>>>([])
const loading = ref(false)
const failed = ref(false)
const open = ref(false)
const pending = ref<typeof presets.value[number]>()
async function show() {
  pending.value = undefined
  open.value = true
  if (loading.value || presets.value.length) return
  loading.value = true
  failed.value = false
  try { presets.value = await systemPresets(props.systemId) }
  catch { failed.value = true }
  finally { loading.value = false }
}
function select(key: string) {
  open.value = false
  emit('select', key, Boolean(pending.value))
}
</script>

<template>
  <template v-if="hasPresets(systemId)">
    <QBtn outline dense no-caps class="px-2" :icon="matLibraryBooks" label="サンプル一覧"
      aria-haspopup="dialog" :disable="busy" @click="show" />
    <QDialog v-model="open" aria-label="サンプル一覧">
      <QCard class="preset-list q-pa-md">
        <div class="row items-center justify-between">
          <h2 class="text-subtitle1 text-weight-bold q-ma-none">サンプル一覧</h2>
          <QBtn flat round dense :icon="matClose" aria-label="閉じる" @click="open = false" />
        </div>
        <p v-if="loading" role="status">読み込み中…</p>
        <p v-else-if="failed" role="alert">サンプルを読み込めませんでした。<QBtn flat label="再試行" @click="show" /></p>
        <template v-else-if="pending">
          <p class="q-my-md">このブラウザの下書きを「{{ pending.name }}」で置き換えますか？ 今の下書きは元に戻せません。</p>
          <div class="row justify-end q-gutter-sm">
            <QBtn flat label="戻る" @click="pending = undefined" />
            <QBtn unelevated color="negative" label="下書きを置き換える" @click="select(pending.key)" />
          </div>
        </template>
        <template v-else>
          <p class="text-sm q-mb-sm">サンプルを選ぶと、内容をコピーして新しいシートを作成します。</p>
          <QBtn v-for="item in presets" :key="item.key" outline no-caps align="left" class="full-width q-mt-sm"
            :label="item.name" @click="replaceDraft ? pending = item : select(item.key)" />
        </template>
      </QCard>
    </QDialog>
  </template>
</template>

<style scoped>
.preset-list { width: 24rem; max-width: 92vw; }
</style>
