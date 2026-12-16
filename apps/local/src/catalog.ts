import type { Sheet } from '@general-trpg-sheets/sheet-kit'
import { parse } from 'yaml'
import { systems } from '@general-trpg-sheets/sheet-kit/systems'
import indexYaml from './index.yml?raw'
import { loadSheetLayout } from './sheet-layout-settings'

interface SheetLink {
  id: string
  name: string
}

const index: Record<string, SheetLink[]> = parse(indexYaml) ?? {}

export const catalog = systems.map(system => ({
  system,
  sheets: index[system.id] ?? [],
  layout: loadSheetLayout(system.id),
}))

export const systemLinks = catalog.map(({ system }) => ({ id: system.id, name: system.name }))

export function sheetName(sheet: Sheet, fallback: string) {
  return typeof sheet.data.name === 'string' && sheet.data.name.trim() ? sheet.data.name : fallback
}
