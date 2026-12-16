import type { Cell, SheetData, TableRow } from '../../common/core/contracts'

export const inventoryKeys = ['weapons', 'armor', 'vehicles', 'items'] as const

function inventoryRows(value: SheetData[string]): TableRow[] {
  return Array.isArray(value) ? [...value] : []
}

function equipmentCategory(kind: Cell): typeof inventoryKeys[number] {
  if (typeof kind !== 'string') return 'items'
  if (/ヴィークル/u.test(kind)) return 'vehicles'
  if (/防具/u.test(kind)) return 'armor'
  if (/武器|白兵|射撃/u.test(kind)) return 'weapons'
  return 'items'
}

export function initializeInventory(data: SheetData) {
  const inventory = {
    weapons: inventoryRows(data.weapons),
    armor: inventoryRows(data.armor),
    vehicles: inventoryRows(data.vehicles),
    items: inventoryRows(data.items),
  }
  for (const row of inventoryRows(data.equipment)) inventory[equipmentCategory(row.kind)].push(row)
  Object.assign(data, inventory, { equipment: [] })
}
