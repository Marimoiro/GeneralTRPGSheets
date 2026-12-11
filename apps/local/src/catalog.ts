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
