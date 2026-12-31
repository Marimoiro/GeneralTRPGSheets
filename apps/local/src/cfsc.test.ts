import { expect, it } from 'vitest'
import { createValidator } from '@general-trpg-sheets/sheet-kit'
import { createBlankSheet, systems } from './testSystems'
import { calculate, growthCost, selectBranch, branchCosts } from '../../../sheet-kit/systems/cfsc/rules'
import { coronas, memes, branches } from '../../../sheet-kit/systems/cfsc/catalog'

const system = systems.find(s => s.id === 'cfsc')!
const first = { meme: 'フォーリナー', branch: '切り札', source: '初期' }
const data = { corona: '聖戦士', branches: [first], bonus: 'society' }

it('has all reference rows, with five numbers per ability group', () => {
  expect([coronas.length, memes.length, branches.length]).toEqual([4, 15, 96])
  expect(coronas.every(c => c.values.length === 10)).toBe(true)
  expect([...memes, ...branches].every(r => r.values.length === 5)).toBe(true)
  expect(branches.every(b => memes.some(m => m.name === b.meme))).toBe(true)
})
it('matches the workbook and uses only the first pair', () => {
  const value = calculate({ ...data, branches: [first, { meme: 'オリジン', branch: 'ファイター' }] })
  expect(value.stats.map(s => s.total)).toEqual([6, 6, 5, 5, 12, 5, 5, 8, 9, 7])
  expect(value.resources.map(s => s.total)).toEqual([16, 9])
  expect(calculate({}).resources.map(s => s.total)).toEqual([null, null])
})
it('keeps edited contributions across JSON round trips and resets only the selected branch', () => {
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, data, { bodyCorona: 0, branches: [{ ...first, body: 8, melee: 7 }] })
  const copy = JSON.parse(JSON.stringify(sheet))
  expect(createValidator(system)(copy)).toEqual([])
  expect(calculate(copy.data).stats[0].total).toBe(8)
  expect(calculate(copy.data).stats[5].total).toBe(10)
  const changed = selectBranch(copy.data.branches[0], 'branch', '協力者')
  expect(changed).toMatchObject({ body: 8, melee: 2, dodge: 3 })
  const custom = { meme: '自作世界', branch: '自作職業', body: 2, action: 6 }
  expect(calculate({ ...data, branches: [custom] }).stats[9].total).toBe(9)
})
it('charges starting points separately from growth', () => {
  const extra = { meme: 'オリジン', branch: 'ファイター' }
  const list = [first, extra, { meme: '富嶽', branch: '剣客' }, { ...first, branch: '協力者' },
    { ...extra, branch: 'シーフ', source: '成長' }]
  expect(branchCosts(list).map(r => r.points)).toEqual([0, 0, 2, 2, 0])
  const result = calculate({ ...data, branches: list, powers: [
    { name: '特技A', level: 2, initial: 1 }, { name: '特技B', level: 1, initial: 0 },
  ], equipment: [{ hp: 4, action: -2, stock: 3 }], items: [{ stock: 2 }], pathChanges: 1,
    bodyGrowth: 2, bodyMod: 1, hpMod: -1, actionMod: 1 })
  expect(result.points).toBe(5)
  expect(result.xp).toMatchObject({ branches: 10, powers: 10, abilities: 26, stock: 5, paths: 2 })
  expect(result.totalXp).toBe(53)
  expect(result.resources.map(r => r.total)).toEqual([19, 11])
  expect(result.stats[9].total).toBe(6)
  expect(growthCost(9, 1, true)).toBe(28)
})
