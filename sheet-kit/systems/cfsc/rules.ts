import type { SheetData, TableRow } from '../../common/core/contracts'
import { branches, coronas, memes } from './catalog'

export const basic = ['肉体', '技術', '魔術', '社会', '根源']
export const combat = ['白兵値', '射撃値', '回避値', '心魂値', '行動値']
export const keys = ['body', 'tech', 'magic', 'society', 'origin', 'melee', 'ranged', 'dodge', 'spirit', 'action']

export function selectBranch(previous: TableRow, key: string, value: TableRow[string]) {
  const row = { ...previous, [key]: value }
  if (key !== 'branch' && key !== 'meme') return row
  const branch = branches.find(b => b.name === value && (!row.meme || row.meme === b.meme))
  if (key === 'branch' && branch && !row.meme) row.meme = branch.meme
  if (key === 'meme' || row.meme !== previous.meme) {
    const meme = memes.find(m => m.name === row.meme)
    if (meme || memes.some(m => m.name === previous.meme)) {
      keys.slice(0, 5).forEach((k, i) => { row[k] = meme?.values[i] ?? null })
    }
  }
  const wasListed = branches.some(b => b.name === previous.branch && b.meme === previous.meme)
  if (key === 'meme' && row.meme !== previous.meme && wasListed) {
    row.branch = ''
  }
  const next = branches.find(b => b.meme === row.meme && b.name === row.branch)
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

export function branchCosts(list: TableRow[]) {
  const seen = new Set<string>()
  return list.map(({ meme, branch, source }, index) => {
    if (!meme || !branch || typeof meme !== 'string') return { points: 0, xp: 0 }
    if (index > 0 && source === '成長') return { points: 0, xp: 10 }
    const points = seen.has(meme) || seen.size >= 2 ? 2 : 0
    seen.add(meme)
    return { points, xp: 0 }
  })
}

export function calculate(data: SheetData) {
  const list = rows(data.branches)
  const first = list[0]
  const corona = coronas.find(c => c.name === data.corona)
  const meme = memes.find(m => m.name === first?.meme)
  const branch = branches.find(b => b.meme === first?.meme && b.name === first?.branch)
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
    const start = base == null || extra == null ? null : base + extra + bonus
    const gear = key === 'action' ? action : 0
    return {
      key, base, extra, bonus, growth, modifier, gear,
      total: start === null ? null : start + growth + gear + modifier,
      xp: start === null ? null : growthCost(start, growth, i >= 5),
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
  let points = costs.reduce((sum, c) => sum + c.points, 0)
  let powers = 0
  for (const row of rows(data.powers)) {
    if (!row.name) continue
    const level = number(row.level)
    const initial = Math.min(level, number(row.initial))
    if (row.source !== '自動') points += initial
    powers += 5 * (level - initial)
  }
  const stock = [...equipment, ...rows(data.items)].reduce((sum, row) => sum + number(row.stock), 0)
  const xp = {
    abilities: stats.reduce((sum, stat) => sum + (stat.xp ?? 0), 0),
    branches: costs.reduce((sum, c) => sum + c.xp, 0),
    powers, stock, paths: number(data.pathChanges) * 2, adjustment: number(data.xpMod),
  }
  const pending = stats.some(s => s.growth && s.xp === null)
  return { stats, resources, costs, points, xp, totalXp: pending ? null : Object.values(xp).reduce((a, b) => a + b, 0) }
}
