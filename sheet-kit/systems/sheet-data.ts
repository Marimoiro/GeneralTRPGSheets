import type { Blueprint, Sheet, SheetData } from '../common/core/contracts'
import { cfscRuntime, cocEdition, cocRuntime, dx3rdRuntime, prepareSystemData } from './runtime'

export function prepareSheet(sheet: Sheet, { editing, includeConcentrate = false, creating = false }: { editing: boolean; includeConcentrate?: boolean; creating?: boolean }) {
  prepareSystemData(sheet.systemId, sheet.data, creating)
  if (sheet.systemId === 'cfsc') cfscRuntime().prepareData(sheet.data)
  const edition = cocEdition(sheet.systemId)
  if (edition) {
    const skills = sheet.data.skills
    sheet.data.skills = cocRuntime().completeSkills(edition, Array.isArray(skills) ? skills : [])
  }
  if (sheet.systemId !== 'dx3rd') return
  const { initializeEffects, initializeInventory, initializeLoisSlots } = dx3rdRuntime()
  initializeEffects(sheet.data, { includeConcentrate })
  initializeInventory(sheet.data)
  initializeLoisSlots(sheet.data, { fillSlots: editing })
}

export function createBlankSheet(blueprint: Blueprint, initialName = '新規シート'): Sheet {
  const data: SheetData = Object.fromEntries(Object.entries(blueprint.initialData).map(([key, value]) => [
    key, Array.isArray(value) ? [] : typeof value === 'string' ? '' : typeof value === 'number' ? 0 : value,
  ]))
  data.name = initialName
  if (blueprint.id === 'cfsc') {
    data.equipment = structuredClone(blueprint.initialData.equipment)
    data.items = structuredClone(blueprint.initialData.items)
  }
  const sheet: Sheet = { systemId: blueprint.id, blueprintVersion: blueprint.version, data, profile: { title: initialName } }
  prepareSheet(sheet, { editing: true, includeConcentrate: true, creating: true })
  if (blueprint.id === 'dx3rd') dx3rdRuntime().initializeSecondaryAbilities(data)
  const edition = cocEdition(blueprint.id)
  if (edition) data.occupationFormula = 'edu'
  return sheet
}
