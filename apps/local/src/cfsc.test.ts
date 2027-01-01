import { expect, it } from 'vitest'
import { createValidator } from '@general-trpg-sheets/sheet-kit'
import { createBlankSheet, prepareSheet, systems } from './testSystems'
import { calculate, growthCost, selectBranch, branchCosts, memeGroups } from '../../../sheet-kit/systems/cfsc/rules'
import { coronas, memes, branches } from '../../../sheet-kit/systems/cfsc/catalog'

const system = systems.find(s => s.id === 'cfsc')!
const first = { meme: 'フォーリナー', branch: '切り札', source: '初期' }
const data = { corona: '聖戦士', branches: [first], bonus: 'society' }

it('has all reference rows, with five numbers per ability group', () => {
  expect([coronas.length, memes.length, branches.length]).toEqual([6, 30, 384])
  expect(new Set(branches.map(b => b.name)).size).toBe(220)
  expect(new Set(branches.map(b => b.meme + '/' + b.name)).size).toBe(branches.length)
  expect(coronas.every(c => c.values.length === 10)).toBe(true)
  expect([...memes, ...branches].every(r => r.values.length === 5)).toBe(true)
  expect(branches.every(b => memes.some(m => m.name === b.meme))).toBe(true)
})
it('fills every listed combination and leaves shared branch names ambiguous until a meme is chosen', () => {
  for (const b of branches) {
    const row = selectBranch(selectBranch({}, 'meme', b.meme), 'branch', b.name)
    expect([row.melee, row.ranged, row.dodge, row.spirit, row.action]).toEqual(b.values)
  }
  const shared = selectBranch({}, 'branch', '吸血鬼')
  expect(shared.meme).toBeUndefined()
  expect(selectBranch(shared, 'meme', 'ルイムニー')).toMatchObject({ body: 9, branch: '吸血鬼' })
  expect(selectBranch({}, 'branch', 'イェーガー')).toMatchObject({ meme: 'ルイムニー', melee: 5, action: 4 })
  expect(calculate({ ...data, branches: [{ meme: 'アラドゥス', branch: 'バカボンド' }] }).stats[5].total).toBe(8)
})
it('keeps the selected acquisition type for all four talent-only pairs', () => {
  const extra = branches.filter(b => b.talentOnly)
  expect(extra).toHaveLength(4)
  for (const { meme, name } of extra) {
    expect(selectBranch({ meme }, 'branch', name).source).toBeUndefined()
    for (const source of ['-', 'Sブランチ', '自動：Sブランチ', '自動取得']) {
      expect(selectBranch({ meme, source }, 'branch', name)).toMatchObject({ branch: name, source })
    }
  }
})
it('matches the workbook and uses only the first pair', () => {
  const value = calculate({ ...data, branches: [first, { meme: 'オリジン', branch: 'ファイター' }] })
  expect(value.stats.map(s => s.total)).toEqual([6, 6, 5, 5, 12, 5, 5, 8, 9, 7])
  expect(value.resources.map(s => s.total)).toEqual([16, 9])
  expect(calculate({}).resources.map(s => s.total)).toEqual([null, null])
})
it('preserves legacy totals while charging growth from the unmodified initial values', () => {
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, data, { societyOverride: 8, actionOverride: 10 })
  expect(calculate(sheet.data).xp.abilities).toBe(0)
  Object.assign(sheet.data, {
    societyGrowth: 2, societyMod: -1, actionGrowth: 1, actionMod: 2,
    equipment: [{ action: -3 }],
  })
  const result = calculate(sheet.data)
  expect(result.stats[3]).toMatchObject({ initial: 5, total: 9, xp: 22 })
  expect(result.stats[9]).toMatchObject({ initial: 7, total: 10, xp: 24 })
  expect(result.resources[0].total).toBe(20)
  expect(result.xp.abilities).toBe(46)
  prepareSheet(sheet, { editing: false })
  prepareSheet(sheet, { editing: true })
  expect(sheet.data).toMatchObject({ societyBeforeOverride: 10, actionBeforeOverride: 11 })
  expect(sheet.data).not.toHaveProperty('societyOverride')
  expect(calculate(sheet.data)).toEqual(result)
})
it('applies both overrides in order, then items and equipment, independently of growth costs', () => {
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, data, {
    societyGrowth: 2, societyBeforeOverride: 10, societyMod: 3, societyItemMod: -1,
    actionGrowth: 1, actionBeforeOverride: 9, actionMod: 1, actionItemMod: 2, equipment: [{ action: -3 }],
  })
  expect(calculate(sheet.data).stats[3].total).toBe(12)
  expect(calculate(sheet.data).stats[9].total).toBe(9)
  Object.assign(sheet.data, { societyAfterOverride: 0, actionAfterOverride: 12 })
  expect(createValidator(system)(sheet)).toEqual([])
  const result = calculate(sheet.data)
  expect(result.stats[3]).toMatchObject({ initial: 5, total: -1, xp: 22 })
  expect(result.stats[9]).toMatchObject({ initial: 7, total: 11, xp: 24 })
  expect(result.resources[0].total).toBe(10)
  expect(calculate({ bodyAfterOverride: 9, bodyGrowth: 1 }).totalXp).toBeNull()
})
it('accepts zero without source values and restores automatic calculation when cleared', () => {
  const sheet = createBlankSheet(system)
  sheet.data.bodyOverride = 0
  expect(createValidator(system)(JSON.parse(JSON.stringify(sheet)))).toEqual([])
  expect(calculate(sheet.data).stats[0].total).toBe(0)
  Object.assign(sheet.data, data, { bodyOverride: null })
  expect(createValidator(system)(sheet)).toEqual([])
  expect(calculate(sheet.data).stats[0].total).toBe(6)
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
it('charges for a second branch without using up the first free multi-meme', () => {
  const second = { ...first, branch: '協力者' }
  const other = { meme: 'オリジン', branch: 'ファイター' }
  expect(branchCosts([first, second, other])).toEqual([0, 10, 0])
  expect(branchCosts([first, other, second])).toEqual([0, 0, 10])
  expect(calculate({ branches: [first, second, other] }).xp.branches).toBe(10)
})
it.each(['-', '自動取得', '自動：Sブランチ', 'Sブランチ'])('always counts the first ability branch even with legacy source %s', source => {
  expect(branchCosts([{ ...first, source }, { ...first, branch: '協力者' }, { meme: 'B', branch: 'b' }]))
    .toEqual([0, 10, 0])
})
it('counts automatic S branches toward the S count but not XP or ordinary acquisition order', () => {
  const sheet = createBlankSheet(system)
  sheet.data.branches = [
    first,
    { meme: 'A', branch: 'a', source: '自動：Sブランチ' },
    { meme: 'B', branch: 'b', source: '自動取得' },
    { meme: 'C', branch: 'c', source: 'Sブランチ' },
    { meme: 'A', branch: 'a2', source: '-' },
    { meme: 'A', branch: '', source: '自動：Sブランチ' },
  ]
  expect(createValidator(system)(sheet)).toEqual([])
  expect(calculate(sheet.data)).toMatchObject({ costs: [0, 0, 0, 5, 0, 0], sBranchCount: 2, xp: { branches: 5 } })
})
it('counts only ordinary acquisitions after the ability branch', () => {
  const list = [
    { meme: 'C', branch: 'c', source: '能力値用' },
    { meme: 'A', branch: 'a', source: 'Sブランチ' },
    { meme: 'B', branch: 'b', source: '自動取得' },
    { meme: 'C', branch: 's', source: 'Sブランチ' },
    { meme: 'A', branch: 'a2', source: '-' },
    { meme: 'A', branch: 'a3', source: '自動取得' },
    { meme: 'A', branch: 'a4', source: '-' },
    { meme: 'D', branch: 'd', source: '-' },
    { meme: 'D', branch: '', source: 'Sブランチ' },
  ]
  expect(branchCosts(list)).toEqual([0, 5, 0, 5, 0, 0, 10, 10, 0])
  expect(calculate({ branches: list }).xp.branches).toBe(30)
  list[4].source = '自動取得'
  expect(branchCosts(list)).toEqual([0, 5, 0, 5, 0, 0, 0, 10, 0])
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
it('creates independent equipment slots once and respects deleted slots', () => {
  const sheet = createBlankSheet(system)
  const slots = sheet.data.equipment as { slot: string; kind: string }[]
  expect(slots.map(row => row.slot)).toEqual(['右手', '左手', '胴部', 'その他', '乗り物'])
  expect(sheet.data.items).toEqual([{ kind: '' }, { kind: '' }])
  expect(slots.every(row => row.kind === '')).toBe(true)
  expect(createValidator(system)(sheet)).toEqual([])
  slots[0].kind = '白兵'
  expect(createBlankSheet(system).data.equipment).not.toEqual(slots)
  slots.pop()
  sheet.data.items = []
  prepareSheet(sheet, { editing: true })
  expect(sheet.data.equipment).toHaveLength(4)
  expect(sheet.data.items).toEqual([])
})
it('allows blank and legacy equipment kinds and keeps general items separate', () => {
  const sheet = createBlankSheet(system)
  const validate = createValidator(system)
  sheet.data.equipment = [{ slot: '右手' }, { slot: '左手', kind: '' }, { kind: '特殊武器', stock: 4 }]
  sheet.data.items = [{ name: '旧データ' }, { kind: '' }, { kind: '食事', stock: 1 }]
  prepareSheet(sheet, { editing: true })
  expect(validate(sheet)).toEqual([])
  expect(calculate(sheet.data).stockPoints.spent).toBe(5)
  expect(calculate(sheet.data).xp.stock).toBeNull()
  expect(calculate(sheet.data).totalXp).toBeNull()
  expect(sheet.data.equipment).toHaveLength(3)
  expect(sheet.data.items).toHaveLength(3)
})
it('preserves editable ability requirements only on equipment, including legacy rows without them', () => {
  const sheet = createBlankSheet(system)
  const validate = createValidator(system)
  sheet.data.equipment = [{ slot: '右手', requiredAbility: '【肉体】12' }, { slot: '左手' }]
  const copy = JSON.parse(JSON.stringify(sheet))
  prepareSheet(copy, { editing: true })
  expect(validate(copy)).toEqual([])
  expect(copy.data.equipment).toEqual(sheet.data.equipment)
  sheet.data.items = [{ requiredAbility: '肉体 6' }]
  expect(validate(sheet)).not.toEqual([])
})
it('accepts free-text kinds for equipment and general items but rejects non-text values', () => {
  const sheet = createBlankSheet(system)
  const validate = createValidator(system)
  for (const key of ['equipment', 'items']) {
    sheet.data[key] = [{ kind: '独自の種別' }]
    expect(validate(JSON.parse(JSON.stringify(sheet)))).toEqual([])
    expect(validate({ ...sheet, data: { ...sheet.data, [key]: [{ kind: 123 }] } })).not.toEqual([])
  }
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
  expect(result.xp).toMatchObject({ initial: -25, branches: 30, powers: 15, abilities: 26, stock: 0, paths: 2 })
  expect(result.totalXp).toBe(48)
  expect(result.resources.map(r => r.total)).toEqual([19, 11])
  expect(result.stats[9].total).toBe(6)
  expect(growthCost(9, 1, true)).toBe(28)
})
it('charges experience for purchased levels only, even when extra levels exceed the purchase cap', () => {
  const sheet = createBlankSheet(system)
  sheet.data.powers = [{ name: 'A', level: 1, extraLevel: 1 }, { name: 'B', source: '自動', level: 5, extraLevel: 2 }]
  expect(createValidator(system)(sheet)).toEqual([])
  expect(calculate(sheet.data).xp.powers).toBe(25)
})
it('uses current society for stock until a creation value is entered, including zero', () => {
  expect(calculate({ ...data, societyMod: 2 }).stockPoints.initial).toBe(21)
  expect(calculate({ ...data, societyMod: 2, creationSociety: null }).stockPoints.initial).toBe(21)
  expect(calculate({ ...data, creationSociety: 0 }).stockPoints.initial).toBe(0)
  expect(calculate({ creationSociety: 6 }).stockPoints.initial).toBe(18)
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, data, {
    creationSociety: 5,
    societyGrowth: 3, societyBeforeOverride: 15, societyMod: 2, societyAfterOverride: 8, societyItemMod: 4,
    stockMod: 2, equipment: [{ stock: 13 }], items: [{ stock: 7 }],
  })
  expect(createValidator(system)(sheet)).toEqual([])
  const result = calculate(sheet.data)
  expect(result.stats[3].total).toBe(12)
  expect(result.stockPoints).toEqual({ creationSociety: 5, initial: 15, adjustment: 2, spent: 20, remaining: -3 })
  expect(result.xp.stock).toBe(3)
  expect(result.totalXp).toBe(-25 + 36 + 3)
  expect(calculate({ ...sheet.data, stockMod: 5 }).xp.stock).toBe(0)
  expect(calculate({ ...sheet.data, bonus: 'body' }).xp.stock).toBe(3)
  expect(calculate({ ...sheet.data, creationSociety: null }).stockPoints.initial).toBe(36)
})
