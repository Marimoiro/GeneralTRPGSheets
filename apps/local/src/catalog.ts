import type { Sheet } from '@general-trpg-sheets/sheet-kit'
import { systemCatalog, loadSystem } from '@general-trpg-sheets/sheet-kit/systems'
import { loadSheetLayout } from './sheet-layout-settings'

export const catalog = systemCatalog.filter(system => import.meta.env.DEV || system.category !== '開発用').map(system => ({
  system,
  async load() {
    const [blueprint, layout] = await Promise.all([loadSystem(system.id), loadSheetLayout(system.id)])
    return { blueprint, layout }
  },
}))

export const systemCategories = ['F.E.A.R.', 'BRP系', '開発用', 'その他'] as const
export const systemGroups = systemCategories.map(category => ({
  category,
  entries: catalog.filter(({ system }) => (system.category ?? 'その他') === category),
})).filter(({ entries }) => entries.length > 0)
export const categorizedSystems = systemGroups.flatMap(({ category, entries }) =>
  entries.map(entry => ({ ...entry, category })),
)

export function sheetName(sheet: Sheet, fallback: string) {
  if (sheet.profile?.title) return sheet.profile.title
  return typeof sheet.data.name === 'string' && sheet.data.name.trim() ? sheet.data.name : fallback
}
