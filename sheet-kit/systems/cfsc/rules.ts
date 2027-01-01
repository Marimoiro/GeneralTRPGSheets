import type { SheetData, TableRow } from '../../common/core/contracts'
import { branches, coronas, memes } from './catalog'

export const basic = ['肉体', '技術', '魔術', '社会', '根源']
export const combat = ['白兵値', '射撃値', '回避値', '心魂値', '行動値']
export const keys = ['body', 'tech', 'magic', 'society', 'origin', 'melee', 'ranged', 'dodge', 'spirit', 'action']

function branchName(value: TableRow[string]) {
  if (value === 'リアリティーハッカー') return 'リアリティハッカー'
  if (value === 'バカボンド') return 'バガボンド'
  return value
}

export function selectBranch(previous: TableRow, key: string, value: TableRow[string], abilityRow = false) {
  const row = { ...previous, [key]: value }
  if (key !== 'branch' && key !== 'meme') return row
  if (key === 'branch' && !row.meme) {
    const matches = branches.filter(b => b.name === branchName(value) && !(abilityRow && b.talentOnly))
    if (matches.length === 1) row.meme = matches[0].meme
  }
  if (key === 'meme' || row.meme !== previous.meme) {
    const meme = memes.find(m => m.name === row.meme)
    if (meme || memes.some(m => m.name === previous.meme)) {
      keys.slice(0, 5).forEach((k, i) => { row[k] = meme?.values[i] ?? null })
    }
  }
  const wasListed = branches.some(b => b.name === branchName(previous.branch) && b.meme === previous.meme)
  if (key === 'meme' && row.meme !== previous.meme && wasListed) {
    row.branch = ''
  }
  const next = branches.find(b => b.meme === row.meme && b.name === branchName(row.branch))
  if ((key === 'branch' || row.meme !== previous.meme) && (wasListed || next)) {
    keys.slice(5).forEach((k, i) => { row[k] = next?.values[i] ?? null })
  }
  return row
}

function number(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function rows(value: SheetData[string]) {
  return Array.isArray(value) ? value : []
}

// Sum each successive increase, before equipment and temporary modifiers.
export function growthCost(start: number, increases: number, combatStat: boolean) {
  return increases * (2 * (start + (combatStat ? 5 : 0)) + increases - 1)
}

// Older sheets have one independent row per pair. Keep the original row indices
// so grouping them for display never changes the source of ability scores.
export function memeGroups(list: TableRow[]) {
  const groups = new Map<string, number[]>()
  list.forEach(({ memeGroup, meme }, i) => {
    const key = memeGroup ? 'group:' + memeGroup : meme ? 'name:' + meme : 'row:' + i
    const indices = groups.get(key)
    if (indices) indices.push(i)
    else groups.set(key, [i])
  })
  return [...groups.values()]
}

export const branchSources = ['-', 'Sブランチ', '自動：Sブランチ', '自動取得'] as const

export function branchSource(row: TableRow) {
  return branchSources.find(source => source === row.source) ?? '-'
}

export function branchCosts(list: TableRow[]) {
  const seen = new Map<string, Set<string>>()
  return list.map((row, index) => {
    const meme = typeof row.meme === 'string' ? row.meme.trim() : ''
    const branch = typeof row.branch === 'string' ? String(branchName(row.branch.trim())) : ''
    if (!meme || !branch) return 0
    const source = index === 0 ? '能力値用' : branchSource(row)
    if (source === 'Sブランチ') return 5
    if (source === '自動取得' || source === '自動：Sブランチ') return 0
    const previous = seen.get(meme)
    if (previous?.has(branch)) return 0
    if (previous) previous.add(branch)
    else seen.set(meme, new Set([branch]))
    return previous || seen.size > 2 ? 10 : 0
  })
}

// Legacy overrides replaced the initial value before growth was added.
function beforeOverride(data: SheetData, key: string, growth: number) {
  const legacy = data[key + 'Override']
  return !Object.hasOwn(data, key + 'BeforeOverride') && typeof legacy === 'number'
    ? legacy + growth : data[key + 'BeforeOverride']
}

export function prepareData(data: SheetData) {
  for (const key of keys) {
    if (typeof data[key + 'Override'] === 'number' && !Object.hasOwn(data, key + 'BeforeOverride')) {
      data[key + 'BeforeOverride'] = beforeOverride(data, key, Math.max(0, number(data[key + 'Growth'])))
    }
    delete data[key + 'Override']
  }
  for (const row of rows(data.powers)) {
    // Preserve the cost of sheets that used a custom free level count.
    if (!Object.hasOwn(row, 'experienceAdjustment')) {
      const level = number(row.level ?? 1)
      row.experienceAdjustment = row.source === '自動'
        ? 5 * (Math.min(level, 1) - Math.min(level, number(row.initial ?? 1))) : 0
    }
    delete row.initial
  }
}

export function calculate(data: SheetData) {
  const list = rows(data.branches)
  const first = list[0]
  const corona = coronas.find(c => c.name === data.corona)
  const meme = memes.find(m => m.name === first?.meme)
  const branch = branches.find(b => b.meme === first?.meme && b.name === branchName(first?.branch))
  const equipment = rows(data.equipment)
  const action = equipment.reduce((sum, item) => sum + number(item.action), 0)
  const hpMod = equipment.reduce((sum, item) => sum + number(item.hp), 0)
  const stats = keys.map((key, i) => {
    const manualBase = data[key + 'Corona']
    const base = typeof manualBase === 'number' || manualBase === null ? manualBase : corona?.values[i]
    const manual = first?.[key]
    const extra = typeof manual === 'number' || manual === null ? manual
      : i < 5 ? meme?.values[i] : branch?.values[i - 5]
    const bonus = i < 5 && data.bonus === key ? 1 : 0
    const growth = Math.max(0, number(data[key + 'Growth']))
    const modifier = number(data[key + 'Mod'])
    const before = beforeOverride(data, key, growth)
    const after = data[key + 'AfterOverride']
    const initial = base == null || extra == null ? null : base + extra + bonus
    const grown = typeof before === 'number' ? before : initial === null ? null : initial + growth
    const adjusted = typeof after === 'number' ? after : grown === null ? null : grown + modifier
    const itemMod = number(data[key + 'ItemMod'])
    const gear = key === 'action' ? action : 0
    return {
      key, base, extra, bonus, initial, growth, modifier, gear, itemMod,
      total: adjusted === null ? null : adjusted + gear + itemMod,
      xp: initial === null ? null : growthCost(initial, growth, i >= 5),
    }
  })
  const [body, tech, magic, society, origin] = stats.map(s => s.total)
  const hp = tech == null || magic == null || society == null ? null : tech + magic + society
  const lp = body == null || origin == null ? null : Math.ceil((body + origin) / 2)
  const resources = [
    { key: 'hp', name: 'HP', base: hp, gear: hpMod },
    { key: 'lp', name: 'LP', base: lp, gear: 0 },
  ].map(r => ({ ...r, total: r.base === null ? null : r.base + r.gear + number(data[r.key + 'Mod']) }))
  const costs = branchCosts(list)
  const sBranchCount = list.filter((row, i) => i > 0 &&
    (row.source === 'Sブランチ' || row.source === '自動：Sブランチ') &&
    typeof row.meme === 'string' && row.meme.trim() &&
    typeof row.branch === 'string' && row.branch.trim()).length
  let powers = 0
  for (const row of rows(data.powers)) {
    powers += number(row.experienceAdjustment)
    if (!row.name) continue
    const level = number(row.level ?? 1)
    const free = row.source === '自動' ? 1 : 0
    powers += 5 * Math.max(0, level - free)
  }
  const creationSociety = typeof data.creationSociety === 'number' ? data.creationSociety : society
  const initialStock = creationSociety === null ? null : creationSociety * 3
  const adjustment = number(data.stockMod)
  const spent = [...equipment, ...rows(data.items)].reduce((sum, row) => sum + number(row.stock), 0)
  const remaining = initialStock === null ? null : initialStock + adjustment - spent
  const stockPoints = { creationSociety, initial: initialStock, adjustment, spent, remaining }
  const stock = remaining === null ? (spent ? null : 0) : Math.max(0, -remaining)
  const xp = {
    initial: -25,
    abilities: stats.reduce((sum, stat) => sum + (stat.xp ?? 0), 0),
    branches: costs.reduce<number>((sum, cost) => sum + cost, 0),
    powers, stock, paths: number(data.pathChanges) * 2, adjustment: number(data.xpMod),
  }
  const pending = stock === null || stats.some(s => s.growth && s.xp === null)
  const totalXp = pending ? null : Object.values(xp).reduce<number>((a, b) => a + (b ?? 0), 0)
  return { stats, resources, costs, sBranchCount, stockPoints, xp, totalXp }
}
