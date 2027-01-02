import type { SheetData, TableRow } from '../../common/core/contracts'
import { affectsAbilityTotals, updateSyndromeSelection, withSyndromeAbilities } from './abilities'
import { ensureEffectIds, setConstructionConcentrate } from './effects'
import { experienceTotals } from './experience'
import { inventoryKeys } from './inventory'
import { lifePathErosion, updateLifePathErosion } from './life-path'

const adjustedTotals = ['maxHp', 'initiative', 'combatMove', 'fullMove', 'stock'] as const
const totals = [...adjustedTotals, 'savings'] as const
const adjustmentKeys = adjustedTotals.map(key => key + 'Adjustment')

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
  // 旧版が新規作成時に保存した全ゼロは、計算値に対する補正ではありません。
  const uninitialized = totals.every(key => data[key] === 0)
  const set = (key: typeof adjustedTotals[number], base: number | null, previousBase = base) => {
    const adjustmentKey = key + 'Adjustment'
    const savedAdjustment = data[adjustmentKey]
    const previous = data[key]
    const adjustment = typeof savedAdjustment === 'number'
      ? savedAdjustment
      : !uninitialized && previousBase !== null && typeof previous === 'number' ? previous - previousBase : 0
    result[key + 'Base'] = base
    result[adjustmentKey] = adjustment
    result[key] = base === null ? null : base + adjustment
  }
  const procure = rows(data.skills).filter(row => typeof row.name === 'string' && row.name.trim() === '調達')
  const procureLevel = procure.reduce((level, row) => Math.max(level, numberOrZero(row.level)), 0)
  const procureTotal = procure.length ? procure.reduce((level, row) =>
    Math.max(level, numberOrZero(row.level) + numberOrZero(row.modifier)), -Infinity) : 0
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
  // 調達の補正を集計していなかった旧版の値からは、旧計算式で手入力の補正を復元します。
  set('stock', social === null ? null : 2 * (social + procureTotal),
    social === null ? null : 2 * (social + procureLevel))
  const stock = numberOrNull(result.stock)
  result.savings = stock === null ? null : stock - stockUsed
  result.savingsBase = result.savings
  return result
}

function readMemos(data: SheetData) {
  if (Array.isArray(data.noteSections) && data.noteSections.length) {
    const notes = []
    const history = []
    for (const row of data.noteSections) {
      if (row.title === '履歴' || row.title === '経歴メモ') history.push(row.text)
      else notes.push([row.title === 'メモ' ? '' : row.title, row.text].filter(Boolean).join('\n'))
    }
    return { notes: notes.filter(Boolean).join('\n\n'), historyNotes: history.filter(Boolean).join('\n\n') }
  }
  const legacyNote = [
    typeof data.personality === 'string' && data.personality.trim() ? `人物像\n${data.personality}` : '',
    typeof data.story === 'string' && data.story.trim() ? `ストーリー\n${data.story}` : '',
    data.notes,
  ].filter(Boolean).join('\n\n')
  return { notes: legacyNote, historyNotes: data.historyNotes ?? '' }
}

export function withDx3rdSheetData(data: SheetData): SheetData {
  const calculated = withSecondaryAbilities(withSyndromeAbilities(data))
  return {
    ...calculated, ...experienceTotals(calculated), ...lifePathErosion(data), ...readMemos(data),
    creationRegulation: data.creationRegulation || 'フルスクラッチ',
  }
}

function storeSecondaryTotals(data: SheetData) {
  const next = withDx3rdSheetData(data)
  for (const total of totals) {
    if (next[total] !== null) data[total] = next[total]
  }
}

export function initializeSecondaryAbilities(data: SheetData) {
  for (const key of adjustmentKeys) data[key] = 0
  storeSecondaryTotals(data)
}

export function updateDx3rdSheetData(data: SheetData, key: string, value: SheetData[string]) {
  if (key === 'notes' || key === 'historyNotes') {
    // 旧項目の内容は編集欄に統合済み。次の読込で重複させない。
    Object.assign(data, readMemos(data))
    delete data.noteSections
    data.personality = ''
    data.story = ''
    data[key] = value
    return
  }
  const affectsSecondary = affectsAbilityTotals(key) || key === 'skills' || key === 'equipment'
    || inventoryKeys.some(inventoryKey => inventoryKey === key) || adjustmentKeys.includes(key)
  if (affectsSecondary) {
    const previous = withDx3rdSheetData(data)
    for (const total of adjustedTotals) {
      const adjustment = total + 'Adjustment'
      if (previous[total + 'Base'] !== null) data[adjustment] ??= previous[adjustment]
    }
  }

  const wasConstruction = data.creationRegulation === 'コンストラクション'
  updateSyndromeSelection(data, key, value)
  const construction = data.creationRegulation === 'コンストラクション'
  if (key === 'creationRegulation' && construction !== wasConstruction) {
    setConstructionConcentrate(data, construction)
  }
  if (key === 'effects') {
    if (construction) setConstructionConcentrate(data, true)
    ensureEffectIds(data)
  }
  updateLifePathErosion(data, key)

  if (affectsSecondary) storeSecondaryTotals(data)
}
