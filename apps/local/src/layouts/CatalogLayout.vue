<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useSheetRuntime } from '@general-trpg-sheets/sheet-kit'
import { QBtn, QDrawer, QHeader, QItem, QItemSection, QLayout, QList, QMenu, QPage, QPageContainer, QToolbar } from 'quasar'
import AppearanceControls from '../components/AppearanceControls.vue'
import { paletteProperties } from './sheet-palettes'
import { appearance } from './sheet-appearance'
import { catalog, systemGroups } from '../catalog'
import '../css/sheet-theme.css'

const menuOpen = ref(false)
const settingsOpen = ref(false)
const route = useRoute()
const { authentication } = useSheetRuntime()
const accountAction = computed(() => authentication.session.value.kind === 'authenticated'
  ? authentication.signOut : authentication.signIn)
const accountLabel = computed(() => authentication.session.value.kind === 'authenticated' ? 'ログアウト' : 'ログイン')
const accountBusy = ref(false)
const accountError = ref('')
const currentSystem = computed(() => catalog.find(({ system }) => system.id === route.params.systemId)?.system)
const inSheet = computed(() => route.name === 'sheet' || route.name === 'sheet-edit')
const mode = computed(() => appearance.mode || 'light')
const theme = computed(() => {
  const palette = appearance.palette || '残響'
  const dark = paletteProperties(palette, 'dark')
  return {
    ...paletteProperties(palette, mode.value),
    '--nav-surface': dark['--paper'],
    '--nav-selected': dark['--heading'],
    '--nav-ink': dark['--ink'],
    '--nav-accent': dark['--accent'],
  }
})

async function changeSession() {
  if (!accountAction.value || accountBusy.value) return
  accountBusy.value = true
  accountError.value = ''
  try {
    if (authentication.session.value.kind === 'authenticated') await authentication.signOut?.()
    else await authentication.signIn?.()
  } catch {
    accountError.value = 'アカウント操作を完了できませんでした。'
  } finally { accountBusy.value = false }
}
</script>

<template>
  <QLayout view="hHh Lpr fFf" class="catalog-layout sheet-theme" :data-mode="mode" :style="theme">
    <QHeader bordered class="catalog-header">
      <QToolbar class="catalog-toolbar">
        <QBtn flat dense no-caps label="メニュー" class="catalog-menu-toggle"
          aria-controls="catalog-menu" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen" />
        <nav class="catalog-location" aria-label="現在地">
          <RouterLink :to="{ name: 'index' }" class="font-semibold">General TRPG Sheets</RouterLink>
          <template v-if="currentSystem">
            <span class="catalog-location-separator" aria-hidden="true">/</span>
            <RouterLink v-if="inSheet" :to="{ name: 'system', params: { systemId: currentSystem.id } }">{{ currentSystem.name }}</RouterLink>
            <span v-else>{{ currentSystem.name }}</span>
          </template>
          <span v-else-if="route.name === 'settings'">/ 設定</span>
        </nav>
        <div v-if="inSheet" id="sheet-toolbar"></div>
        <div class="catalog-header-actions">
          <QBtn flat no-caps label="設定" aria-haspopup="dialog" :aria-expanded="settingsOpen">
            <QMenu v-model="settingsOpen" anchor="bottom right" self="top right" :offset="[0, 6]"
              role="dialog" aria-label="表示設定" :style="theme" :data-mode="mode" class="sheet-theme catalog-settings-menu">
              <AppearanceControls v-model:palette="appearance.palette" v-model:mode="appearance.mode" />
            </QMenu>
          </QBtn>
          <QBtn v-if="accountAction" flat no-caps :label="accountLabel" :loading="accountBusy" @click="changeSession" />
        </div>
      </QToolbar>
      <p v-if="accountError" role="alert" class="catalog-account-error">{{ accountError }}</p>
    </QHeader>

    <QDrawer v-model="menuOpen" side="left" show-if-above bordered :width="224" :breakpoint="800"
      class="catalog-drawer">
      <nav id="catalog-menu" aria-label="システムとシート一覧">
        <QList padding>
          <QItem clickable exact :to="{ name: 'index' }" :aria-current="route.name === 'index' ? 'page' : undefined" active-class="catalog-menu-active">
            <QItemSection>ホーム</QItemSection>
          </QItem>
          <template v-for="group in systemGroups" :key="group.category">
            <div class="catalog-menu-label">{{ group.category }}</div>
            <QItem v-for="{ system } in group.entries" :key="system.id" clickable exact
              :to="{ name: 'system', params: { systemId: system.id } }"
              :class="{ 'catalog-menu-active': currentSystem?.id === system.id }"
              :aria-current="route.name === 'system' && route.params.systemId === system.id ? 'page' : undefined"
              active-class="catalog-menu-active">
              <QItemSection>{{ system.name }}</QItemSection>
            </QItem>
          </template>
          <QItem clickable exact :to="{ name: 'settings' }" active-class="catalog-menu-active">
            <QItemSection>設定</QItemSection>
          </QItem>
        </QList>
      </nav>
    </QDrawer>

    <QPageContainer>
      <QPage class="catalog-page">
        <slot />
      </QPage>
    </QPageContainer>
  </QLayout>
</template>

<style scoped>
.catalog-layout { background: var(--canvas); color: var(--ink); }
.catalog-header {
  background: color-mix(in oklab, var(--heading) 60%, var(--surface));
  color: var(--ink);
  border-color: var(--rule);
}
.catalog-layout :deep(.q-drawer) { background: var(--nav-surface); color: var(--nav-ink); border-color: var(--nav-selected); }
.catalog-toolbar { min-height: 3.5rem; gap: 0.375rem 0.75rem; flex-wrap: wrap; padding-block: 0.375rem; }
.catalog-location { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0.25rem 0.625rem; }
.catalog-location a:hover { text-decoration: underline; }
#sheet-toolbar { margin-inline-start: auto; }
.catalog-header-actions { display: flex; margin-inline-start: auto; }
.catalog-account-error { padding: 0.375rem 1rem; color: var(--status-accent); font-size: 0.875rem; }
#sheet-toolbar + .catalog-header-actions { margin-inline-start: 0; }
.catalog-menu-toggle { padding-inline: 0.5rem; }
.catalog-menu-label {
  margin: 1rem 1rem 0.25rem;
  color: color-mix(in oklab, var(--nav-ink) 74%, var(--nav-surface));
  font-size: 0.75rem;
}
.catalog-layout :deep(.catalog-drawer .q-item) { margin: 0.125rem 0.5rem; border-inline-start: 3px solid transparent; border-radius: 0.1875rem; }
.catalog-layout :deep(.catalog-drawer .catalog-menu-active) { background: var(--nav-selected); color: var(--nav-ink); border-inline-start-color: var(--nav-accent); font-weight: 650; }
.catalog-layout :deep(.catalog-drawer a:focus-visible) { outline-color: var(--nav-accent); }
@media (max-width: 600px) {
  .catalog-toolbar { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; }
  .catalog-location { display: grid; min-width: 0; overflow-wrap: anywhere; padding-block: 0.25rem; }
  .catalog-location-separator { display: none; }
  .catalog-header-actions { grid-column: 3; grid-row: 1; }
  #sheet-toolbar { grid-column: 1 / -1; grid-row: 2; width: 100%; margin-inline-start: 0; }
}
</style>

<style>
.catalog-content {
  display: grid;
  gap: 1rem;
  max-inline-size: 72rem;
  margin-inline: auto;
  padding: clamp(1rem, 3vw, 2rem);
}
.catalog-page-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; padding-block-end: 0.75rem; border-bottom: 1px solid var(--rule); }
.catalog-title { font-size: clamp(1.35rem, 3vw, 1.75rem); font-weight: 700; line-height: 1.25; }
.catalog-primary { background: var(--accent); color: var(--paper); }
.catalog-layout :is(a, button, select):focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.catalog-settings-menu { background: var(--surface); border: 1px solid var(--rule); padding: 0.875rem; }
</style>
