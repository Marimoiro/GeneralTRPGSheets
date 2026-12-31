import { expect, it } from 'vitest'
import { createValidator } from '@general-trpg-sheets/sheet-kit'
import { createBlankSheet, prepareSheet, systems } from './testSystems'
import { calculate, growthCost, selectBranch, branchCosts, memeGroups } from '../../../sheet-kit/systems/cfsc/rules'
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
it('applies the initial allowance once and charges only paid levels', () => {
  expect(calculate({}).totalXp).toBe(-25)
  expect(calculate({ powers: [{ name: 'A', level: 5, initial: 5 }] }).totalXp).toBe(0)
  expect(calculate({ powers: [{ name: 'A', level: 3, initial: 1, source: '自動' }] }).totalXp).toBe(-15)
})
it('waives level one of automatic powers and applies signed adjustments', () => {
  const power = { name: 'A', origin: 'コロナ', source: '自動', experienceAdjustment: 0, level: 1 }
  const cost = (row: typeof power) => calculate({ powers: [row] }).xp.powers
  expect(cost(power)).toBe(0)
  expect(cost({ ...power, level: 2 })).toBe(5)
  expect(cost({ ...power, level: 2, source: '通常' })).toBe(10)
  expect(cost({ ...power, level: 2, experienceAdjustment: -2 })).toBe(3)
  expect(cost({ ...power, source: '通常', experienceAdjustment: 4 })).toBe(9)
})
it('converts legacy initial levels once without changing the experience total', () => {
  const sheet = createBlankSheet(system)
  const powers = [0, 1, 2, 5].map(initial => ({ name: 'A', source: '自動', initial, level: 3 }))
  sheet.data.powers = powers
  const validate = createValidator(system)
  expect(validate(sheet)).toEqual([])
  prepareSheet(sheet, { editing: false })
  prepareSheet(sheet, { editing: true })
  expect(validate(sheet)).toEqual([])
  expect(powers).toEqual([5, 0, -5, -10].map(experienceAdjustment =>
    ({ name: 'A', source: '自動', level: 3, experienceAdjustment })))
  expect(calculate(sheet.data).xp.powers).toBe(30)
})
it('groups existing pairs, skips blanks and charges each distinct branch once', () => {
  const pair = { meme: 'B', branch: 'b' }
  const list = [first, pair, { ...first, branch: '協力者' }, { ...pair, branch: '' }, pair]
  expect(memeGroups(list)).toEqual([[0, 2], [1, 3, 4]])
  expect(branchCosts(list)).toEqual([0, 0, 10, 0, 0])
  const branches = [{ ...first, memeGroup: 'a' }, { ...first, memeGroup: 'a', branch: '協力者' },
    { ...pair, source: '成長' }, { meme: 'C', branch: 'c' }]
  expect(branchCosts(branches)).toEqual([0, 10, 0, 10])
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, { branches, powers: [{ name: 'A', level: 1 }] })
  expect(createValidator(system)(sheet)).toEqual([])
  expect(calculate(sheet.data).totalXp).toBe(0)
})
it('combines powers, branches, growth and equipment in one experience total', () => {
  const extra = { meme: 'オリジン', branch: 'ファイター' }
  const list = [first, extra, { meme: '富嶽', branch: '剣客' }, { ...first, branch: '協力者' },
    { ...extra, branch: 'シーフ', source: '成長' }]
  expect(branchCosts(list)).toEqual([0, 0, 10, 10, 10])
  const result = calculate({ ...data, branches: list, powers: [
    { name: '特技A', level: 2, initial: 1 }, { name: '特技B', level: 1, initial: 0 },
  ], equipment: [{ hp: 4, action: -2, stock: 3 }], items: [{ stock: 2 }], pathChanges: 1,
    bodyGrowth: 2, bodyMod: 1, hpMod: -1, actionMod: 1 })
  expect(result.xp).toMatchObject({ initial: -25, branches: 30, powers: 15, abilities: 26, stock: 5, paths: 2 })
  expect(result.totalXp).toBe(53)
  expect(result.resources.map(r => r.total)).toEqual([19, 11])
  expect(result.stats[9].total).toBe(6)
  expect(growthCost(9, 1, true)).toBe(28)
})
