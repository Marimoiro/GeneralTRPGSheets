import type { SheetData, TableRow } from '../../src/core/contracts'
import { affectsAbilityTotals, updateSyndromeSelection, withSyndromeAbilities } from './abilities'
import { updateLifePathErosion } from './life-path'

const totals = ['maxHp', 'initiative', 'combatMove', 'fullMove', 'stock', 'savings'] as const
const adjustmentKeys = totals.map(key => key + 'Adjustment')

function numberOrZero(value: SheetData[string] | undefined): number {
  return typeof value === 'number' ? value : 0
}

function rows(value: SheetData[string]): readonly TableRow[] {
  return Array.isArray(value) ? value : []
}

function withSecondaryAbilities(data: SheetData): SheetData {
  const result = { ...data }
  const set = (key: typeof totals[number], base: number) => {
    const adjustmentKey = key + 'Adjustment'
    const savedAdjustment = data[adjustmentKey]
    const previous = data[key]
    const adjustment = typeof savedAdjustment === 'number'
      ? savedAdjustment
      : typeof previous === 'number' ? previous - base : 0
    result[adjustmentKey] = adjustment
    result[key] = base + adjustment
  }
  const procure = rows(data.skills).reduce((level, row) => typeof row.name === 'string' && row.name.trim() === '調達'
    ? Math.max(level, numberOrZero(row.level))
    : level, 0)
  const stockUsed = rows(data.equipment).reduce((cost, row) => cost + numberOrZero(row.stock), 0)
  const mind = numberOrZero(data.mind)
  set('maxHp', 20 + numberOrZero(data.body) * 2 + mind)
  set('initiative', numberOrZero(data.sense) * 2 + mind)
  set('combatMove', numberOrZero(result.initiative) + 5)
  set('fullMove', numberOrZero(result.combatMove) * 2)
  set('stock', 2 * (numberOrZero(data.social) + procure))
  set('savings', numberOrZero(result.stock) - stockUsed)
  return result
}

export function withDx3rdSheetData(data: SheetData): SheetData {
  return withSecondaryAbilities(withSyndromeAbilities(data))
}

export function updateDx3rdSheetData(data: SheetData, key: string, value: SheetData[string]) {
  const affectsSecondary = affectsAbilityTotals(key) || key === 'skills' || key === 'equipment' || adjustmentKeys.includes(key)
  if (affectsSecondary) {
    const previous = withDx3rdSheetData(data)
    for (const adjustment of adjustmentKeys) data[adjustment] ??= previous[adjustment]
  }

  updateSyndromeSelection(data, key, value)
  updateLifePathErosion(data, key)

  if (affectsSecondary) {
    const next = withDx3rdSheetData(data)
    for (const total of totals) data[total] = next[total]
  }
}
