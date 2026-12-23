import type { Sheet } from '@general-trpg-sheets/sheet-kit'
import { systems } from '@general-trpg-sheets/sheet-kit/systems'
import { loadSheetLayout } from './sheet-layout-settings'

export const catalog = systems.map(system => ({
  system,
  layout: loadSheetLayout(system.id),
}))

export const systemCategories = ['F.E.A.R.', '開発用', 'その他'] as const
export const systemGroups = systemCategories.map(category => ({
  category,
  entries: catalog.filter(({ system }) => (system.category ?? 'その他') === category),
}))
export const categorizedSystems = systemGroups.flatMap(({ category, entries }) =>
  entries.map(entry => ({ ...entry, category })),
)

export function sheetName(sheet: Sheet, fallback: string) {
  return typeof sheet.data.name === 'string' && sheet.data.name.trim() ? sheet.data.name : fallback
}
