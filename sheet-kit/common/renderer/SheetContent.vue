<script setup lang="ts">
import { computed } from 'vue'
import type { Blueprint, Sheet, SheetData } from '../core/contracts'
import { updateDx3rdSheetData, withDx3rdSheetData } from '../../systems/dx3rd/secondary-abilities'
import { resolveDx3rdTable } from '../../systems/dx3rd/table-renderer'
import CocCreation from '../../systems/cthulhu/CocCreation.vue'
import { cocEdition } from '../../systems/cthulhu/rules'
import SessionParticipants from '../../systems/session/SessionParticipants.vue'
import SheetView from './SheetView.vue'

const props = defineProps<{ blueprint: Blueprint; sheet: Sheet; editing: boolean }>()
const emit = defineEmits<{ change: [] }>()
const isDx3rd = computed(() => props.blueprint.id === 'dx3rd')
const edition = computed(() => cocEdition(props.blueprint.id))
const viewData = computed(() => isDx3rd.value ? withDx3rdSheetData(props.sheet.data) : props.sheet.data)

function update(key: string, value: SheetData[string]) {
  if (isDx3rd.value) updateDx3rdSheetData(props.sheet.data, key, value)
  else props.sheet.data[key] = value
  emit('change')
}
</script>

<template>
  <SheetView :nodes="editing ? blueprint.editView : blueprint.displayView" :data="viewData"
    :readonly="!editing" :resolve-table="isDx3rd ? resolveDx3rdTable : undefined" @change="update">
    <template v-if="$slots.images" #images><slot name="images" /></template>
    <template #creation>
      <CocCreation v-if="edition" :edition="edition" :data="sheet.data" :editing="editing" @change="update" />
    </template>
    <template #participants>
      <SessionParticipants :rows="Array.isArray(sheet.data.participants) ? sheet.data.participants : []"
        :editing="editing" @change="update('participants', $event)" />
    </template>
  </SheetView>
</template>
