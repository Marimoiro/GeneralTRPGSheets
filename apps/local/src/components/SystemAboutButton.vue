<script setup lang="ts">
import { ref, useId, useTemplateRef } from 'vue'
import { QBtn } from 'quasar'
import { systemAbout, type SystemAbout } from '@general-trpg-sheets/sheet-kit/systems'

const props = defineProps<{ system: { id: string; name: string; shortName?: string } }>()
const load = systemAbout(props.system.id)
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const titleId = useId()
const info = ref<SystemAbout>()
const failed = ref(false)

async function open() {
  if (!load) return
  dialog.value?.showModal()
  failed.value = false
  try { info.value ??= await load() }
  catch { failed.value = true }
}
</script>

<template>
  <QBtn v-if="load" flat dense no-caps class="about-trigger px-2" aria-haspopup="dialog"
    :label="(system.shortName || system.name) + 'とは？'" @click="open" />
  <dialog ref="dialog" :aria-labelledby="titleId" class="system-about">
    <h2 :id="titleId">{{ system.name }}とは？</h2>
    <template v-if="info">
      <p v-if="info.edition" class="edition">{{ info.edition }}</p>
      <p v-if="info.description">{{ info.description }}</p>
      <figure v-if="info.quote && info.credit && info.source?.startsWith('https://')">
        <blockquote :cite="info.source">{{ info.quote }}</blockquote>
        <figcaption>引用元　<a :href="info.source" target="_blank" rel="noopener noreferrer">{{ info.credit }}</a></figcaption>
      </figure>
      <a v-if="info.website?.startsWith('https://')" :href="info.website" target="_blank" rel="noopener noreferrer">公式サイトを開く ↗</a>
      <section>
        <h3>権利表記</h3>
        <p>{{ info.rights }}</p>
      </section>
    </template>
    <p v-else role="status">{{ failed ? '説明を読み込めませんでした。' : '読み込み中…' }}</p>
    <form method="dialog"><QBtn flat no-caps type="submit" label="閉じる" /></form>
  </dialog>
</template>

<style scoped>
.about-trigger, .system-about a { color: var(--accent); }
.system-about {
  box-sizing: border-box;
  inline-size: min(34rem, calc(100% - 2rem));
  max-block-size: calc(100dvh - 2rem);
  margin: auto;
  padding: 1.25rem;
  border: 1px solid var(--rule);
  border-radius: .5rem;
  background: var(--surface);
  color: var(--ink);
  font-size: .875rem;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.system-about::backdrop { background: rgb(15 23 42 / 45%); }
h2, h3 { font-size: 1.0625rem; font-weight: 650; line-height: 1.5; margin: 0 0 .75rem; }
p, blockquote { margin: 0; white-space: pre-line; }
.edition { color: var(--muted); font-size: .8125rem; }
figure { border-inline-start: 3px solid var(--rule); padding-inline-start: .875rem; margin: 1rem 0; }
figcaption, section { font-size: .8125rem; color: var(--muted); }
figcaption { margin-block-start: .25rem; }
a { text-decoration: underline; text-underline-offset: .15em; }
section { border-block-start: 1px solid var(--rule); margin-block-start: 1rem; padding-block-start: .875rem; }
h3 { font-size: inherit; margin-block-end: .25rem; color: var(--ink); }
form { display: flex; justify-content: flex-end; margin-block-start: .75rem; }
</style>
