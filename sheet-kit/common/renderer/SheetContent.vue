<script setup lang="ts">
import { computed, defineAsyncComponent, type Component } from 'vue'
import type { Blueprint, Sheet, SheetData } from '../core/contracts'
import { cocEdition, dx3rdRuntime } from '../../systems/runtime'
import SheetView from './SheetView.vue'
import ViewMemoHistory from './ViewMemoHistory.vue'
import { provideSystemText } from '../i18n'

const components = import.meta.glob<Component>([
  '../../systems/*/*Creation.vue',
  '../../systems/*/*Experience.vue',
  '../../systems/*/SessionParticipants.vue',
], { import: 'default' })
function lazyComponent(path: string) {
  return defineAsyncComponent(() => components['../../systems/' + path]())
}
const CocCreation = lazyComponent('cthulhu/CocCreation.vue')
const ChaosFlareCreation = lazyComponent('cfsc/ChaosFlareCreation.vue')
const ChaosFlareExperience = lazyComponent('cfsc/CfscExperience.vue')
const SessionParticipants = lazyComponent('session/SessionParticipants.vue')

const props = defineProps<{ blueprint: Blueprint; sheet: Sheet; editing: boolean; compact?: boolean }>()
provideSystemText(() => props.blueprint.id)
const emit = defineEmits<{ change: [] }>()
const isDx3rd = computed(() => props.blueprint.id === 'dx3rd')
const edition = computed(() => cocEdition(props.blueprint.id))
const systemCreation = computed(() => {
  const path = props.blueprint.id + '/SheetCreation.vue'
  return Object.hasOwn(components, '../../systems/' + path) ? lazyComponent(path) : undefined
})
const viewData = computed(() => isDx3rd.value ? dx3rdRuntime().withDx3rdSheetData(props.sheet.data) : props.sheet.data)

function update(key: string, value: SheetData[string]) {
  if (isDx3rd.value) dx3rdRuntime().updateDx3rdSheetData(props.sheet.data, key, value)
  else props.sheet.data[key] = value
  emit('change')
}
</script>

<template>
  <SheetView :nodes="editing ? blueprint.editView : blueprint.displayView" :data="viewData" :compact="compact"
    :readonly="!editing" :resolve-table="isDx3rd ? dx3rdRuntime().resolveDx3rdTable : undefined" @change="update">
    <template v-if="$slots.images" #images><slot name="images" /></template>
    <template #creation>
      <CocCreation v-if="edition" :edition="edition" :data="sheet.data" :editing="editing" @change="update" />
      <ChaosFlareCreation v-else-if="blueprint.id === 'cfsc'" :data="sheet.data" :editing="editing" @change="update" />
      <component v-else-if="systemCreation" :is="systemCreation" :data="sheet.data" :editing="editing"
        v-bind="compact ? { compact: true } : {}" @change="update" />
    </template>
    <template #experience>
      <ChaosFlareExperience v-if="blueprint.id === 'cfsc'" :data="sheet.data" :editing="editing" @change="update" />
    </template>
    <template #memoHistory="{ columns }">
      <ViewMemoHistory :columns="columns" :data="viewData" :readonly="!editing" @change="update" />
    </template>
    <template #participants>
      <SessionParticipants :rows="Array.isArray(sheet.data.participants) ? sheet.data.participants : []"
        :data="sheet.data" :editing="editing" @change="update('participants', $event)" @detail="update" />
    </template>
  </SheetView>
</template>
