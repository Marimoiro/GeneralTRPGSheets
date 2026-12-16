import type { SheetData, TableRow } from '../../src/core/contracts'
import { affectsAbilityTotals, updateSyndromeSelection, withSyndromeAbilities } from './abilities'
import { ensureEffectIds } from './effects'
import { inventoryKeys } from './inventory'
import { lifePathErosion, updateLifePathErosion } from './life-path'

const totals = ['maxHp', 'initiative', 'combatMove', 'fullMove', 'stock', 'savings'] as const
const adjustmentKeys = totals.map(key => key + 'Adjustment')

function numberOrZero(value: SheetData[string] | undefined): number {
  return typeof value === 'number' ? value : 0
}

function numberOrNull(value: SheetData[string] | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function rows(value: SheetData[string]): readonly TableRow[] {
  return Array.isArray(value) ? value : []
}

function withSecondaryAbilities(data: SheetData): SheetData {
  const result = { ...data }
  const set = (key: typeof totals[number], base: number | null) => {
    const adjustmentKey = key + 'Adjustment'
    const savedAdjustment = data[adjustmentKey]
    const previous = data[key]
    const adjustment = typeof savedAdjustment === 'number'
      ? savedAdjustment
      : base !== null && typeof previous === 'number' ? previous - base : 0
    result[key + 'Base'] = base
    result[adjustmentKey] = adjustment
    result[key] = base === null ? null : base + adjustment
  }
  const procure = rows(data.skills).reduce((level, row) => typeof row.name === 'string' && row.name.trim() === '調達'
    ? Math.max(level, numberOrZero(row.level))
    : level, 0)
  const inventory = ['equipment', ...inventoryKeys].flatMap(key => rows(data[key]))
  const stockUsed = inventory.reduce((cost, row) => cost + numberOrZero(row.stock), 0)
  result.inventoryStockUsed = stockUsed
  result.inventoryExperience = inventory.reduce((cost, row) => cost + numberOrZero(row.experience), 0)
  const body = numberOrNull(data.body)
  const mind = numberOrNull(data.mind)
  const sense = numberOrNull(data.sense)
  const social = numberOrNull(data.social)
  set('maxHp', body === null || mind === null ? null : 20 + body * 2 + mind)
  set('initiative', sense === null || mind === null ? null : sense * 2 + mind)
  const initiative = numberOrNull(result.initiative)
  set('combatMove', initiative === null ? null : initiative + 5)
  const combatMove = numberOrNull(result.combatMove)
  set('fullMove', combatMove === null ? null : combatMove * 2)
  set('stock', social === null ? null : 2 * (social + procure))
  const stock = numberOrNull(result.stock)
  set('savings', stock === null ? null : stock - stockUsed)
  return result
}

export function withDx3rdSheetData(data: SheetData): SheetData {
  const legacyNote = [
    typeof data.personality === 'string' && data.personality.trim() ? `人物像\n${data.personality}` : '',
    typeof data.story === 'string' && data.story.trim() ? `ストーリー\n${data.story}` : '',
    data.notes,
  ].filter(Boolean).join('\n\n')
  const noteSections = data.noteSections ?? [{ title: 'メモ', text: legacyNote }]
  return { ...withSecondaryAbilities(withSyndromeAbilities(data)), ...lifePathErosion(data), noteSections }
}

export function updateDx3rdSheetData(data: SheetData, key: string, value: SheetData[string]) {
  const affectsSecondary = affectsAbilityTotals(key) || key === 'skills' || key === 'equipment'
    || inventoryKeys.some(inventoryKey => inventoryKey === key) || adjustmentKeys.includes(key)
  if (affectsSecondary) {
    const previous = withDx3rdSheetData(data)
    for (const total of totals) {
      const adjustment = total + 'Adjustment'
      if (previous[total + 'Base'] !== null) data[adjustment] ??= previous[adjustment]
    }
  }

  updateSyndromeSelection(data, key, value)
  if (key === 'effects') ensureEffectIds(data)
  updateLifePathErosion(data, key)

  if (affectsSecondary) {
    const next = withDx3rdSheetData(data)
    for (const total of totals) {
      if (next[total] !== null) data[total] = next[total]
    }
  }
}
