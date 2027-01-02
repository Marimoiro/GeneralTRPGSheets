import { expect, it } from 'vitest'
import { createValidator, type TableRow } from '@general-trpg-sheets/sheet-kit'
import { createBlankSheet, prepareSheet, systems } from './testSystems'
import { calculate, examples } from '../../../sheet-kit/systems/srs/rules'
import { sheetFileFormats } from './sheetFile'

const system = systems.find(system => system.id === 'srs')!
const validate = createValidator(system)

it('旧目的・コネクション欄を重複なく表に移し、既存の詳細を残す', () => {
  const sheet = createBlankSheet(system)
  const friend = { name: '仲間', relation: '友人', detail: '幼なじみ' }
  Object.assign(sheet.data, { quest: '帰還', goals: [{ name: '探索' }], connection: ' 仲間 ', connections: [friend] })
  prepareSheet(sheet, { editing: false })
  prepareSheet(sheet, { editing: true })
  expect(sheet.data.goals).toEqual([{ name: '帰還' }, { name: '探索' }])
  expect(sheet.data.connections).toEqual([friend])
  expect(sheet.data).not.toHaveProperty('quest')
  expect(sheet.data).not.toHaveProperty('connection')
  expect(validate(sheet)).toEqual([])
})

it('パーソナリティ、行動プラン、成長履歴を保存して判定式を駒に出力する', () => {
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, {
    personality: '慎重', encounter: '旧友', circumstance: '独立',
    plans: [{ name: '先制攻撃', timing: 'メジャー', command: '2D6+6', combo: '弓', result: '2D6' }],
    history: [{ earned: 12, spent: 5 }], earned: 3, spent: 1,
    classes: [{ name: '守り手', initial: 3 }], hp: 0, damagePower: 2,
    equipment: [{ name: '弓', slash: 2, points: 4, damage: 3 }], slashMod: 1,
    items: [{ name: '矢', quantity: 3, points: 2 }], funds: 15,
  })
  expect(validate(sheet)).toEqual([])
  const result = calculate(sheet.data)
  expect(result).toMatchObject({ wealth: 5, points: 10, earned: 15, spent: 6, remaining: 9 })
  expect(result.defense[0].total).toBe(3)
  expect(result.combat.find(stat => stat.key === 'damage')?.total).toBe(8)
  expect(result.resources).toMatchObject({ hp: 0, mp: 18 })
  expect(calculate({ ...sheet.data, hp: null, movement: 8 }).resources).toMatchObject({ hp: 30, sprint: 16 })
  const format = sheetFileFormats('srs', 'export').find(f => f.id === 'ccfolia')!
  if (!('serialize' in format)) throw new Error('Expected JSON export')
  expect(JSON.parse(format.serialize(sheet)).data.commands).toContain('2D6+6 先制攻撃')
})

it('SRSひな形は空のまま保存でき、作成時Lvに負数は使えない', () => {
  const sheet = createBlankSheet(system)
  expect(validate(sheet)).toEqual([])
  expect(calculate(sheet.data).classes).toHaveLength(3)
  sheet.data.classes = [{ name: '自由入力', initial: 3, str: 4, hit: -1 }]
  expect(validate(sheet)).toEqual([])
  sheet.data.classes = [{ name: '自由入力', initial: -1 }]
  expect(validate(sheet)).not.toEqual([])
})

it.each([[3, 0, 0], [2, 1, 0], [1, 1, 1]])('作成時Lv %i / %i / %i の配分と＋1', (...levels) => {
  const classes = examples.map(({ name }, i) => ({ name, initial: levels[i] }))
  const result = calculate({ classes, bonus: 'str' })
  expect(result.initial).toBe(3)
  expect(result.basic.reduce((sum, stat) => sum + stat.total, 0)).toBe(73)
  expect(result.basic[0].total).toBe(6 * levels[0] + 3 * levels[1] + 2 * levels[2] + 1)
})

it('成長は戦闘値の参照Lvだけを変え、装備と補正を加算する', () => {
  const row = { name: '守り手', initial: 2 }
  const result = calculate({ classes: [{ ...row, growth: 1 }], equipment: [{ hit: 2 }, { hit: -1 }], hitMod: -2 })
  expect(result.basic).toEqual(calculate({ classes: [row] }).basic)
  expect(result.level).toBe(3)
  expect(result.combat[0]).toMatchObject({ base: 2, values: [3], gear: 1, total: 4 })
})

it('表の範囲外では手入力を使い、0での上書きも保持する', () => {
  const classes: TableRow[] = [{ name: '守り手', initial: 2, growth: 2, str: 0 }, { name: '独自', initial: 1, str: 4, hit: 2 }]
  const result = calculate({ classes, earned: 12, spent: 5 })
  expect(result.basic[0].total).toBe(4)
  expect(result.combat[0].values).toEqual([null, 2])
  expect(result.remaining).toBe(7)
})
