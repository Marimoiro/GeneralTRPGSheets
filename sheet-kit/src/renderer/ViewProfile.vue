<script setup lang="ts">
import { ref } from 'vue'
defineProps<{ title: string }>()
const panel = ref<HTMLDialogElement>()
</script>

<template>
  <div>
    <button type="button" class="profile-open" aria-haspopup="dialog" @click="panel?.showModal()">{{ title }}を開く</button>
    <dialog ref="panel" class="profile-panel" :aria-label="title">
      <header>
        <h2>{{ title }}</h2>
        <form method="dialog"><button type="submit" autofocus>閉じる</button></form>
      </header>
      <slot />
    </dialog>
  </div>
</template>

<style scoped>
.profile-open, .profile-panel button {
  border: 1px solid var(--sheet-column-divider, #95857c);
  border-radius: 0.25rem;
  background: var(--sheet-surface, #fffdf9);
  color: var(--sheet-foreground, #342d2b);
  padding: 0.25rem 0.625rem;
  cursor: pointer;
}

.profile-panel {
  box-sizing: border-box;
  width: min(36rem, calc(100% - 1.5rem));
  max-height: calc(100dvh - 1.5rem);
  margin: clamp(0.75rem, 7vh, 4rem) auto auto;
  border: 0;
  border-radius: 0.125rem 0.25rem 0.25rem 0.25rem;
  background: var(--overlay-surface, #fffdf9);
  color: var(--sheet-foreground, #342d2b);
  padding: clamp(0.75rem, 3vw, 1.5rem);
  box-shadow: 0 0.625rem 2rem #11101f38;
}

.profile-panel::backdrop { background: #11101f48; }
.profile-panel[open] { display: grid; gap: 0.75rem; }
.profile-panel header { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
.profile-panel h2 { margin: 0; font-weight: 650; }
.profile-panel button:focus-visible, .profile-open:focus-visible {
  outline: 2px solid var(--sheet-focus, #86566a);
  outline-offset: 2px;
}
</style>
