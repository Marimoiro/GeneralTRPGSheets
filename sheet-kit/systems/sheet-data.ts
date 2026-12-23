import type { Blueprint, Sheet, SheetData } from '../common/core/contracts'
import { initializeEffects } from './dx3rd/effects'
import { initializeInventory } from './dx3rd/inventory'
import { initializeLoisSlots } from './dx3rd/lois'
import { initializeSecondaryAbilities } from './dx3rd/secondary-abilities'
import { cocEdition } from './cthulhu/rules'
import { defaultSkills } from './cthulhu/skills'

export function prepareSheet(sheet: Sheet, { editing, includeConcentrate = false }: { editing: boolean; includeConcentrate?: boolean }) {
  if (sheet.systemId !== 'dx3rd') return
  initializeEffects(sheet.data, { includeConcentrate })
  initializeInventory(sheet.data)
  initializeLoisSlots(sheet.data, { fillSlots: editing })
}

export function createBlankSheet(blueprint: Blueprint): Sheet {
  const data: SheetData = Object.fromEntries(Object.entries(blueprint.initialData).map(([key, value]) => [
    key, Array.isArray(value) ? [] : typeof value === 'string' ? '' : typeof value === 'number' ? 0 : value,
  ]))
  data.name = '新規シート'
  const sheet = { systemId: blueprint.id, blueprintVersion: blueprint.version, data }
  prepareSheet(sheet, { editing: true, includeConcentrate: true })
  if (blueprint.id === 'dx3rd') initializeSecondaryAbilities(data)
  const edition = cocEdition(blueprint.id)
  if (edition) {
    data.occupationFormula = 'edu'
    data.skills = defaultSkills(edition)
  }
  return sheet
}
