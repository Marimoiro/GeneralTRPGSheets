<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { QBtn, QDrawer, QHeader, QItem, QItemSection, QLayout, QList, QPage, QPageContainer, QToolbar } from 'quasar'

defineProps<{ systems: readonly { id: string; name: string }[] }>()
const menuOpen = ref(false)
const route = useRoute()
</script>

<template>
  <QLayout view="hHh Lpr fFf" class="catalog-layout">
    <QHeader bordered class="catalog-header">
      <QToolbar class="catalog-toolbar">
        <QBtn flat dense no-caps label="メニュー" class="catalog-menu-toggle"
          aria-controls="catalog-menu" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen" />
        <span class="font-semibold">General TRPG Sheets</span>
      </QToolbar>
    </QHeader>

    <QDrawer v-model="menuOpen" side="left" show-if-above bordered :width="224" :breakpoint="800"
      class="catalog-drawer">
      <nav id="catalog-menu" aria-label="システムとシート一覧">
        <QList padding>
          <QItem clickable exact :to="{ name: 'index' }" :aria-current="route.name === 'index' ? 'page' : undefined" active-class="catalog-menu-active">
            <QItemSection>システム一覧</QItemSection>
          </QItem>
          <QItem v-for="system in systems" :key="system.id" clickable exact
            :to="{ name: 'system', params: { systemId: system.id } }"
            :aria-current="route.name === 'system' && route.params.systemId === system.id ? 'page' : undefined" active-class="catalog-menu-active">
            <QItemSection>{{ system.name }}</QItemSection>
          </QItem>
        </QList>
      </nav>
    </QDrawer>

    <QPageContainer>
      <QPage class="catalog-page">
        <div class="catalog-content">
          <slot />
        </div>
      </QPage>
    </QPageContainer>
  </QLayout>
</template>

<style scoped>
.catalog-layout { background: #f1f5f9; color: #0f172a; }
.catalog-header, .catalog-drawer { background: #fff; color: #0f172a; border-color: #cbd5e1; }
.catalog-toolbar { min-height: 3rem; gap: 0.75rem; }
.catalog-menu-toggle { padding-inline: 0.5rem; }
.catalog-menu-active { background: #e0e7ff; color: #312e81; font-weight: 650; }
.catalog-content {
  display: grid;
  gap: 1rem;
  max-inline-size: 72rem;
  margin-inline: auto;
  padding: clamp(1rem, 3vw, 2rem);
}
</style>