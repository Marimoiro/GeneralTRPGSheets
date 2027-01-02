import { expect, it } from 'vitest'
import { createValidator } from '@general-trpg-sheets/sheet-kit'
import { loadPreset, systemPresets } from '@general-trpg-sheets/sheet-kit/systems'
import { createBlankSheet, prepareSheet, systems } from './testSystems'
import { classData } from '../../../sheet-kit/systems/mmm/classes'
import { syncPowers } from '../../../sheet-kit/systems/mmm/prepare'
import { calculate, levelExperience } from '../../../sheet-kit/systems/mmm/rules'

const system = systems.find(s => s.id === 'mmm')!

it('サンプルは登録したシステムだけに表示し、毎回独立したシートを作る', async () => {
  expect(await systemPresets('srs')).toEqual([])
  const presets = await systemPresets('mmm')
  expect(presets.map(item => item.key)).toEqual(presets.map(item => item.key).sort())
  for (const [name, points, hp, mp] of [['名もなき旅人', 50, 41, 15], ['針の魔女', 40, 27, 18]] as const) {
    const { key } = presets.find(entry => entry.name === name)!
    const sheet = await loadPreset(system, key)
    prepareSheet(sheet, { editing: true })
    expect(createValidator(system)(sheet)).toEqual([])
    expect(calculate(sheet.data)).toMatchObject({ points, funds: points, powerLevels: 8, resources: { hp, mp } })
    sheet.data.name = '編集後'
    expect((await loadPreset(system, key)).data.name).toBe(name)
  }
  await expect(loadPreset(system, '../invalid')).rejects.toThrow()
})

it('複数の特技補正と装備中の補正を合算し、旧形式の補正を一度だけ取り込む', () => {
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, {
    hitPower: 1, hitMod: 2, slashMod: 2,
    equipment: [{ hit: 2, slash: 1 }, { equipped: 0, hit: 6, slash: 9 }],
    powerModifiers: [{ name: '一', hit: 3, slash: 2, endurance: 4 }, { name: '二', hit: -1, slash: 1 }],
  })
  prepareSheet(sheet, { editing: true })
  prepareSheet(sheet, { editing: false })
  expect(sheet.data.powerModifiers).toHaveLength(3)
  const result = calculate(sheet.data)
  expect(result.combat[0]).toMatchObject({ gear: 2, power: 5, total: 7 })
  expect(sheet.data.hitMod).toBeUndefined()
  expect(result.defense[0]).toMatchObject({ gear: 1, power: 5, total: 6 })
  expect(sheet.data.slashMod).toBeUndefined()
  expect(result.resources.hp).toBe(14)
  expect(result.powerLevels).toBe(0)
  expect(createValidator(system)(sheet)).toEqual([])
})

it('装備は5部位で開始し、外した装備も常備化点のみ集計する', () => {
  const sheet = createBlankSheet(system)
  const rows = sheet.data.equipment
  if (!Array.isArray(rows)) throw new Error('equipment')
  expect(rows.map(row => row.slot)).toEqual(['右手', '左手', '防具', 'アクセ', '特技/他'])
  expect(rows.every(row => row.equipped === 1)).toBe(true)
  expect(rows.map(row => row.kind)).toEqual(['', '', '防具', 'ｱｸｾｻﾘ', ''])
  sheet.data.items = [{ name: '一般アイテム', kind: '使い捨て', quantity: 1 }]
  Object.assign(rows[0], { name: '剣', attribute: '斬', hit: 2, damage: 3, slash: 4, points: 5 })
  expect(calculate(sheet.data).combat[0].gear).toBe(2)
  rows[0].equipped = 0
  const result = calculate(sheet.data)
  expect(result.combat.every(stat => stat.gear === 0)).toBe(true)
  expect(result.defense.every(stat => stat.gear === 0)).toBe(true)
  expect(result.points).toBe(5)
  rows.pop()
  prepareSheet(sheet, { editing: true })
  expect(sheet.data.equipment).toHaveLength(4)
  expect(createValidator(system)(sheet)).toEqual([])
})

it('戦闘移動の補正は全力移動に反映し、常備化点や装備の使用点は財産ポイントに影響しない', () => {
  const result = calculate({ hpMod: 3, mpMod: -1, movementMod: 2, sprintMod: 1, fundsMod: 5, equipment: [{ points: 4 }] })
  expect(result.resources).toEqual({ hp: 13, mp: -1, movement: 7, sprint: 15 })
  expect(result.secondary).toMatchObject({ movementBase: 5, sprintBase: 14, fundsBase: 10, funds: 15, wealth: 0 })
  expect(calculate({ societyMod: 15, fundsMod: 5, equipment: [{ points: 4 }], wealthMod: -2 }).secondary)
    .toMatchObject({ funds: 65, wealthBase: 5, wealth: 3 })
})

it('旧副能力値の手入力値を0も含めて補正へ移し、再読込しても合計を変えない', () => {
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, { hp: 0, mp: 23, movement: 16, sprint: 35, funds: 30, wealth: 24 })
  prepareSheet(sheet, { editing: true })
  prepareSheet(sheet, { editing: false })
  expect(sheet.data).toMatchObject({ hpMod: -10, movementMod: 11, sprintMod: 3, fundsMod: 20, wealthMod: 24 })
  expect(calculate(sheet.data)).toMatchObject({ resources: { hp: 0, mp: 23, movement: 16, sprint: 35 }, funds: 30, wealth: 24 })
  expect(createValidator(system)(sheet)).toEqual([])
})

it('各クラスの作成時Lv＋成長Lvは10まで、複数クラスの合計は10を超えてよい', () => {
  const sheet = createBlankSheet(system)
  const validate = createValidator(system)
  for (const initial of [0, 1, 2, 3]) {
    const row = { name: '戦人', initial, growth: 10 - initial }
    sheet.data.classes = [row, { name: '術者', initial: 3 - initial, growth: 7 + initial }]
    expect(validate(sheet)).toEqual([])
    expect(calculate(sheet.data).level).toBe(20)
    row.growth++
    expect(validate(sheet).length).toBeGreaterThan(0)
  }
})

it('成長・補正後の社会ボーナスを基準に常備化点と財産ポイントを計算する', () => {
  const sheet = { classes: [{ name: '戦人', initial: 3 }], societyGrowth: 2, equipment: [{ points: 6 }] }
  expect(calculate(sheet)).toMatchObject({ societyBonus: 4, funds: 50, wealth: 4 })
  expect(calculate({ ...sheet, societyMod: 1 })).toMatchObject({ societyBonus: 5, funds: 60, wealth: 5 })
  expect(calculate({ ...sheet, creationBonus: 'society' }).funds).toBe(60)
  expect(calculate({ ...sheet, funds: 0 })).toMatchObject({ baseFunds: 50, funds: 0 })
})

it('特技枠は必須取得を含めて8Lvから演者Lvごとに2Lv増え、空行は数えない', () => {
  const classes = [{ name: '戦人', initial: 2, growth: 0 }, { name: '術者', initial: 1, growth: 0 }]
  const powers = syncPowers(classes, [{ name: '特技A', level: 3 }, { name: '特技B', level: 3 }, { name: ' ', level: 1 }])
  expect(calculate({ classes, powers })).toMatchObject({ powerLevels: 8, requiredPowerLevels: 8 })
  expect(calculate({ classes, powers, startingLevel: 4 }).requiredPowerLevels).toBe(8)
  classes[0].growth = 1
  expect(calculate({ classes, powers }).requiredPowerLevels).toBe(10)
  classes[1].growth = 1
  expect(calculate({ classes, powers })).toMatchObject({ level: 5, powerLevels: 8, requiredPowerLevels: 12 })
})

it('初期レベルは3からの累積経験点を与え、演者レベルの実際の成長分を消費する', () => {
  const sheet = createBlankSheet(system)
  expect(sheet.data.startingLevel).toBe(3)
  expect([3, 4, 5, 6].map(levelExperience)).toEqual([0, 8, 18, 30])
  sheet.data.startingLevel = 5
  expect(calculate(sheet.data)).toMatchObject({ startingXp: 18, remaining: 18 })
  sheet.data.classes = [{ name: '戦人', initial: 2, growth: 1 }, { name: '術者', initial: 1, growth: 1 }]
  expect(calculate(sheet.data)).toMatchObject({ level: 5, levelCost: 18, remaining: 0 })
  expect(createValidator(system)(sheet)).toEqual([])
})

it('新規作成は連動オンで、チェックの切り替えや再読込で経験点を変えない', () => {
  const sheet = createBlankSheet(system)
  expect(sheet.data.linkLevelXp).toBe(1)
  Object.assign(sheet.data, { startingLevel: 4, earned: 3, classes: [{ name: '戦人', initial: 3, growth: 2 }] })
  for (const flag of [1, 0, 1]) {
    sheet.data.linkLevelXp = flag
    prepareSheet(sheet, { editing: true })
    expect(sheet.data.linkLevelXp).toBe(flag)
    expect(calculate(sheet.data)).toMatchObject({ earned: 11, remaining: -7 })
  }
})

it('連動オンでもクラスの成長は獲得点を増やさず、残り経験点は負になる', () => {
  const sheet = createBlankSheet(system)
  for (const [growth, remaining] of [[0, 0], [1, -8], [2, -18], [0, 0]]) {
    sheet.data.classes = [{ name: '戦人', initial: 3, growth }]
    expect(calculate(sheet.data)).toMatchObject({ earned: 0, remaining })
  }
})

it('成長1点は5点、固定・入れ替えは各1点で、セッション履歴は獲得・使用ともに集計しない', () => {
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, {
    bodyGrowth: 2, societyGrowth: 1, creationBonus: 'body', bodyMod: 4,
    connections: [{ name: '相手', fixed: '固定' }, { name: '未固定' }], partnerChanges: 2,
    earned: 20, spent: 1, history: [{ earned: 5, spent: 18 }],
  })
  expect(calculate(sheet.data)).toMatchObject({ earned: 20, abilityCost: 15, partnerCost: 3, spent: 19, remaining: 1 })
  expect(createValidator(system)(sheet)).toEqual([])
})

it('旧形式の基本剥離値を一度だけ補正に変換し、作成時Lvの変更を反映する', () => {
  const sheet = createBlankSheet(system)
  sheet.data.classes = [{ name: '裁縫師', initial: 1 }]
  sheet.data.erosion = 0
  prepareSheet(sheet, { editing: true })
  expect(sheet.data.erosion).toBeUndefined()
  expect(calculate(sheet.data)).toMatchObject({ baseErosion: 2, erosionMod: -2, erosion: 0 })
  sheet.data.classes = [{ name: '裁縫師', initial: 2 }]
  prepareSheet(sheet, { editing: true })
  expect(calculate(sheet.data).erosion).toBe(2)
  expect(createValidator(system)(sheet)).toEqual([])
})

it('新規は逸脱能力3枠、必須特技込みで特技4枠。入力済みの行は上書きしない', () => {
  const sheet = createBlankSheet(system)
  expect(sheet.data.specials).toEqual([{}, {}, {}])
  expect(sheet.data.powers).toHaveLength(4)
  expect(calculate(sheet.data).powerLevels).toBe(0)
  const rows = syncPowers([{ name: '戦人' }, { name: '術者' }], sheet.data.powers)
  expect(rows).toHaveLength(4)
  rows[2].detail = 'メモ'
  rows[3].name = '手入力'
  const full = syncPowers([{ name: '戦人' }, { name: '術者' }, { name: '道化' }], rows)
  expect(full).toHaveLength(5)
  expect(full.slice(3)).toEqual(rows.slice(2))
  expect(syncPowers([], rows)).toHaveLength(4)
  sheet.data.specials = []
  sheet.data.powers = []
  prepareSheet(sheet, { editing: true })
  expect(sheet.data.specials).toEqual([])
  expect(sheet.data.powers).toEqual([])
})

it('全クラスの必須取得特技はLv1、種別「必」、効果欄は空で保存できる', () => {
  const sheet = createBlankSheet(system)
  for (const entry of classData) {
    sheet.data.classes = [{ name: entry.name, initial: 1 }]
    prepareSheet(sheet, { editing: true })
    expect(sheet.data.powers).toEqual([expect.objectContaining({
      autoClass: entry.name, source: entry.name, name: entry.requiredPower,
      level: 1, kind: '必', detail: '', check: '自動成功', difficulty: 'なし', page: '書架P' + entry.bookPage,
    }), { level: 1 }, { level: 1 }, { level: 1 }])
    expect(createValidator(system)(sheet)).toEqual([])
  }
})

it('既存の自動取得行は空の参照Pだけを補い、クラス変更時は新しい参照Pに切り替える', () => {
  const classes = [{ name: '戦人' }, { name: '道化' }]
  const rows = syncPowers(classes, [])
  expect(rows.map(row => row.page)).toEqual(['書架P16', '書架P142'])
  rows[0].page = ''
  rows[1].page = '別冊P3'
  const loaded = syncPowers(classes, rows)
  expect(loaded.map(row => row.page)).toEqual(['書架P16', '別冊P3'])
  expect(syncPowers([{ name: '職工' }], loaded)[0].page).toBe('書架P100')
})

it('クラスを変更したときは該当する自動行だけを更新し、同名の手入力行は残す', () => {
  const manual = { name: '勇猛なる血', kind: '必', source: '戦人', detail: '手入力' }
  const classes = [{ name: '戦人' }, { name: '賢者' }, { name: '戦人' }]
  const first = syncPowers(classes, [manual])
  expect(first).toHaveLength(3)
  expect(first[1]).toMatchObject({ timing: '判定の直後', cost: '3MP', target: '単体', range: '20m' })
  first[1].detail = '追記'
  first[1].level = 2
  first[0].source = '変更済み'
  expect(syncPowers(classes, first)).toEqual(first)
  const next = syncPowers([{ name: '僧侶' }, { name: '賢者' }], first)
  expect(next).toEqual([
    expect.objectContaining({ name: '慈母の祈り', autoClass: '僧侶', detail: '', uses: 'ラウンド1回' }),
    expect.objectContaining({ name: '賢者の知恵', level: 2, detail: '追記' }), manual,
  ])
  expect(syncPowers([{ name: '' }, { name: '未登録' }], next)).toEqual([manual])
})

it('新規のパートナーは独立した空の3行で、再読み込みで削除分を復活させない', () => {
  const sheet = createBlankSheet(system)
  const rows = sheet.data.connections
  if (!Array.isArray(rows)) throw new Error('connections')
  expect(rows).toHaveLength(3)
  rows[0].name = '相手'
  expect(rows[1].name).toBe('')
  rows.splice(0)
  prepareSheet(sheet, { editing: true })
  expect(sheet.data.connections).toEqual([])
})

it('各クラスの成長は戦闘修正だけを現在Lvの値に更新する', () => {
  expect(new Set(classData.map(c => c.name)).size).toBe(classData.length)
  for (const entry of classData) {
    expect(Object.values(entry.base).reduce((a, b) => a + b)).toBe(24)
    for (let growth = 0; growth < 10; growth++) {
      const result = calculate({ classes: [{ name: entry.name, initial: 1, growth }] })
      expect(result.basic.map(s => s.total)).toEqual(Object.values(entry.base))
      expect(result.combat.map(s => s.values[0])).toEqual(Object.values(entry.combat).map(row => row[growth]))
      expect(result.erosion).toBe(entry.erosion)
    }
  }
})

it('複数の初期クラスを合算し、手入力の0と未登録クラスを区別する', () => {
  const classes = [{ name: '戦人', initial: 2 }, { name: '裁縫師', initial: 1 }]
  const result = calculate({ classes })
  expect(result.basic.map(s => s.total)).toEqual([16, 13, 10, 10, 11, 12])
  expect(result.combat.map(s => s.values[0])).toEqual([2, 2, 1, 1, 2, 6, 3, 2])
  expect(result.erosion).toBe(2)
  expect(calculate({ classes, erosion: 0 }).erosion).toBe(0)
  expect(calculate({ classes: [{ name: '術者', initial: 1, magic: 0 }] }).combat[2].values[0]).toBe(0)
  expect(calculate({ classes: [{ name: '未登録', initial: 1 }] }).erosion).toBeNull()
})
it('作成時ボーナスは選んだ能力だけを1増やし、選び直すと移る', () => {
  const sheet = createBlankSheet(system)
  const totals = () => calculate(sheet.data).basic.map(stat => stat.total)
  expect(totals()).toEqual([0, 0, 0, 0, 0, 0])
  sheet.data.creationBonus = 'body'
  expect(totals()).toEqual([1, 0, 0, 0, 0, 0])
  sheet.data.creationBonus = 'perception'
  expect(totals()).toEqual([0, 1, 0, 0, 0, 0])
  expect(createValidator(system)(sheet)).toEqual([])
})

it('旧シートの配分を再読込しても基本値が変わらない', () => {
  const sheet = createBlankSheet(system)
  sheet.data.willAllocation = 1
  prepareSheet(sheet, { editing: true })
  expect(sheet.data.creationBonus).toBe('will')
  Object.assign(sheet.data, { bodyAllocation: 2, perceptionAllocation: 1, bodyMod: 3 })
  prepareSheet(sheet, { editing: true })
  prepareSheet(sheet, { editing: false })
  expect(calculate(sheet.data).basic.map(stat => stat.total)).toEqual([5, 1, 1, 0, 0, 0])
})

const data = {
  bodyMod: 12, perceptionMod: 17, willMod: 6,
  sensitivityMod: 11, societyMod: 18, sewingMod: 14,
}

it('改訂版の戦闘値は能力ボーナス、耐久力と精神力は基本値を使い端数を切り捨てる', () => {
  const result = calculate(data)
  expect(result.basic.map(s => s.bonus)).toEqual([4, 5, 2, 3, 6, 4])
  expect(result.combat.map(s => s.base)).toEqual([4, 3, 2, 3, 8, 24, 8, 0])
  expect(result.resources).toEqual({ hp: 24, mp: 8, movement: 13, sprint: 26 })
  expect(result.funds).toBe(70)
})

it('補正後の行動値から移動を計算し、手入力のゼロを優先する', () => {
  const sheet = createBlankSheet(system)
  Object.assign(sheet.data, data, {
    classes: [{ name: '試験', initial: 1, growth: 2, body: 3, action: 1 }],
    actionPower: 2, actionMod: -1, equipment: [{ name: '鎧', action: -2, stitch: 1 }],
    specials: [{ name: '試験', cost: '1' }], erosion: 0, hp: 0, perceptionGrowth: 1,
  })
  expect(createValidator(system)(sheet)).toEqual([])
  const result = calculate(sheet.data)
  expect(result.basic[0].total).toBe(15)
  expect(result.defense.map(s => s.total)).toEqual([0, 0, 0, 0, 1])
  expect(result.resources).toEqual({ hp: 0, mp: 8, movement: 14, sprint: 28 })
})
