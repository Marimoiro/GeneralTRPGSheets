<script setup lang="ts">
import type { SheetProfile } from '../core/contracts'
import { sheetProfileFieldLimit } from '../core/sheet-profile'
import Section from './Section.vue'
import { useSystemText } from '../i18n'

defineProps<{ profile?: SheetProfile; editing: boolean; gm?: boolean }>()
const t = useSystemText()
const emit = defineEmits<{ change: [field: keyof SheetProfile, value: string] }>()
</script>

<template>
  <Section v-if="editing || profile?.title || profile?.playerName || $slots.actions" title="シート情報" density="compact" hide-title>
    <div v-if="editing" class="profile-fields">
      <label>{{ t('title', 'タイトル') }}
        <input :value="profile?.title ?? ''" required :maxlength="sheetProfileFieldLimit"
          @input="emit('change', 'title', ($event.target as HTMLInputElement).value)" />
      </label>
      <label>{{ gm ? t('gm', 'GM名') : t('player', 'プレイヤー名') }}
        <input :value="profile?.playerName ?? ''" :maxlength="sheetProfileFieldLimit"
          @input="emit('change', 'playerName', ($event.target as HTMLInputElement).value)" />
      </label>
    </div>
    <div v-else class="profile-summary">
      <dl class="profile-fields">
        <div v-if="profile?.title"><dt>{{ t('title', 'タイトル') }}</dt><dd>{{ profile.title }}</dd></div>
        <div v-if="profile?.playerName"><dt>{{ gm ? t('gm', 'GM名') : t('player', 'プレイヤー名') }}</dt><dd>{{ profile.playerName }}</dd></div>
      </dl>
      <slot name="actions" />
    </div>
  </Section>
</template>

<style scoped>
.profile-summary { display: flex; align-items: flex-start; gap: .5rem; }
.profile-summary dl { flex: 1; min-width: 0; margin: 0; }
.profile-fields { display: grid; gap: .625rem; }
.profile-fields > label, .profile-fields > div { display: grid; gap: .25rem; color: var(--sheet-foreground); }
.profile-fields dt, .profile-fields label { font-size: .875rem; font-weight: 650; }
.profile-fields dd { overflow-wrap: anywhere; }
.profile-fields input {
  inline-size: 100%;
  padding: .375rem .5rem;
  border: 1px solid var(--sheet-border);
  border-radius: .25rem;
  background: var(--sheet-surface);
  font: inherit;
  font-weight: 400;
}
.profile-fields input:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 1px; }
@media (min-width: 40rem) {
  .profile-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
