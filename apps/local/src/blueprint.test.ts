import { describe, expect, it } from 'vitest'
import { createValidator, type SheetData, type TableRow, type ViewNode } from '@general-trpg-sheets/sheet-kit'
import { initializeEffects, initializeInventory, initializeLoisSlots, initializeSecondaryAbilities, systems, updateLifePathErosion, updateSyndromeSelection, withSyndromeAbilities } from './testSystems'
import { updateDx3rdSheetData, withDx3rdSheetData } from './testSystems'

function boundKeys(nodes: readonly ViewNode[]): string[] {
  return nodes.flatMap(node => {
    if ('children' in node) return boundKeys(node.children)
    if (node.type === 'fieldRow' && node.selection) return [node.selection.key, ...node.fields.map(field => field.key)]
    if ('fields' in node) return node.fields.flatMap(field => [field.key, field.adjustmentKey, field.baseKey]
      .filter((key): key is string => key !== undefined))
    if (node.type === 'fieldRowHeader' || node.type === 'slot') return []
    return [node.key]
  })
}

describe('付属の Blueprint', () => {
  it('セッションは旧データと日付別のメモをどちらも読める', () => {
    const validate = createValidator(systems.find(system => system.id === 'session')!)
    const data = { name: '夜の部', participants: [] }
    const sheet = { systemId: 'session', blueprintVersion: 1, data, profile: { playerName: 'GM' } }
    expect(validate(sheet)).toEqual([])
    const dates = [{ id: 'a', date: '2027-01-01', memo: '開始' }, { id: 'b', date: '', memo: '日程調整中' }]
    expect(validate({ ...sheet, data: { ...data, scenarioName: '星の声', dates } })).toEqual([])
    expect(validate({ ...sheet, data: { ...data, dates: [{ id: 'a', date: 'abc' }] } })).not.toEqual([])
  })
  it('別々のデータ構造を同じ入口から読み込む', () => {
    expect(systems.map(system => system.id)).toEqual(expect.arrayContaining(['adventurer', 'cfsc', 'coc6', 'coc7', 'dx3rd', 'investigator', 'profile', 'session', 'srs']))
    expect(new Set(systems.map(system => system.id)).size).toBe(systems.length)
    expect(systems.find(system => system.id === 'adventurer')?.initialData).toHaveProperty('skills')
    expect(systems.find(system => system.id === 'dx3rd')?.initialData).toHaveProperty('effects')
    expect(systems.find(system => system.id === 'investigator')?.initialData).toHaveProperty('clues')
  })

  it.each(['dx3rd', 'profile'])('%s は同じ項目を用途別のレイアウトで表示する', (id) => {
    const system = systems.find(system => system.id === id)!
    expect(system.editView).not.toEqual(system.displayView)
    expect(boundKeys(system.editView).sort()).toEqual(boundKeys(system.displayView).sort())
  })

  it('DX3rd のメモリーと侵蝕率固定・変異暴走を保存して集計できる', () => {
    const system = systems.find(entry => entry.id === 'dx3rd')!
    const data: SheetData = {
      ...structuredClone(system.initialData),
      memories: [
        { relationship: '家族', name: '', emotion: '感謝', detail: '' },
        { relationship: '', name: '', emotion: '後悔', detail: '' },
      ],
      awakening: '死', impulse: '解放', erosionFixed: 1, fixedErosion: 50,
      mutatedImpulse: 1, mutatedImpulseEffect: '検証効果',
    }
    expect(createValidator(system)({ systemId: system.id, blueprintVersion: system.version, data })).toEqual([])
    expect(withDx3rdSheetData(data)).toMatchObject({ baseErosion: 50, memoryExperience: 15 })
    updateDx3rdSheetData(data, 'erosionFixed', 0)
    expect(data.baseErosion).toBe(36)
    expect(withDx3rdSheetData(data).mutatedImpulseEffect).toBe('検証効果')
  })

  it('DX3rd は追加したプロフィール項目を持たない保存データを読み込める', () => {
    const system = systems.find(system => system.id === 'dx3rd')!
    const data = { ...system.initialData }
    for (const key of [
      'nameReading', 'codeNameReading', 'spentExperience', 'creationRegulation', 'stage', 'creationNotes',
      'works', 'cover', 'breed', 'optionalSyndrome',
      'lifePathOrigin', 'lifePathOriginNotes', 'lifePathExperience', 'lifePathExperienceNotes',
      'lifePathEncounter', 'lifePathEncounterNotes', 'awakening', 'awakeningErosion', 'awakeningNotes',
      'impulse', 'impulseErosion', 'impulseNotes', 'erosionAdjustment', 'erosionAdjustmentNotes',
    ]) {
      delete data[key]
    }
    data.playerName = '以前の保存データ'
    expect(createValidator(system)({
      systemId: system.id, blueprintVersion: system.version, data,
    })).toEqual([])
  })

  it('DX3rd はロイスの表感情を保存でき、未設定の既存データも読み込める', () => {
    const system = systems.find(system => system.id === 'dx3rd')!
    const validate = createValidator(system)
    const sheet = { systemId: system.id, blueprintVersion: system.version, data: system.initialData }
    const lois = Array.isArray(sheet.data.lois) ? sheet.data.lois[0] : undefined
    expect(lois).toBeDefined()
    expect(validate(sheet)).toEqual([])
    for (const primaryEmotion of ['', 'P', 'N']) {
      expect(validate({ ...sheet, data: { ...sheet.data, lois: [{ ...lois, primaryEmotion }] } })).toEqual([])
    }
  })

  it('DX3rd の新規シートは固定エフェクト2件とコンセントレイトLv2から始まる', () => {
    const system = systems.find(system => system.id === 'dx3rd')!
    const data = { ...structuredClone(system.initialData), effects: [] }
    initializeEffects(data, { includeConcentrate: true })
    expect(data.effects).toMatchObject([
      { name: 'ワーディング', level: 1, fixedEffect: 'warding' },
      { name: 'リザレクト', level: 1, fixedEffect: 'resurrect' },
      { name: 'コンセントレイト', level: 2, critical: '-Lv', detail: 'C値をLv分下げる。下限は7。' },
    ])
    expect(createValidator(system)({ systemId: system.id, blueprintVersion: system.version, data })).toEqual([])
  })

  it('DX3rd は同名の既存エフェクトを引き継ぎ、削除済みのコンセントレイトを復元しない', () => {
    const data: { effects: TableRow[] } = { effects: [
      { name: '別のエフェクト', effectId: 'other' },
      { name: '《リザレクション》', effectId: 'existing', level: 2, detail: '既存の補足' },
    ] }
    initializeEffects(data)
    expect(data.effects).toMatchObject([
      { name: 'ワーディング', fixedEffect: 'warding' },
      { name: '《リザレクション》', effectId: 'existing', level: 2, detail: '既存の補足', fixedEffect: 'resurrect' },
      { name: '別のエフェクト', effectId: 'other' },
    ])
    const initialized = structuredClone(data.effects)
    initializeEffects(data)
    expect(data.effects).toEqual(initialized)
  })

  it('DX3rd のコンセントレイトは旧初期説明だけを更新する', () => {
    const data: { effects: TableRow[] } = { effects: [
      { name: 'コンセントレイト：キュマイラ', detail: 'C値をLv分下げる。下限は7。名称には取得したシンドロームを追記できる。' },
      { name: 'コンセントレイト', detail: '独自の補足' },
    ] }
    initializeEffects(data)
    expect(data.effects.slice(2).map(row => row.detail)).toEqual(['C値をLv分下げる。下限は7。', '独自の補足'])
  })

  it('DX3rd のロイスは初回に7枠を用意し、その後の削除を引き継ぐ', () => {
    const system = systems.find(system => system.id === 'dx3rd')!
    const empty = { name: '', primaryEmotion: '', positive: '', negative: '', state: 'ロイス', detail: '' }
    const newData = { ...structuredClone(system.initialData), lois: [] }
    initializeLoisSlots(newData)
    expect(newData.lois).toEqual(Array.from({ length: 7 }, () => empty))

    const data = structuredClone(system.initialData)
    const existing = data.lois
    initializeLoisSlots(data)
    expect(data.lois).toEqual([...(Array.isArray(existing) ? existing : []), ...Array.from({ length: 5 }, () => empty)])
    expect(createValidator(system)({ systemId: system.id, blueprintVersion: system.version, data })).toEqual([])

    data.lois = existing
    initializeLoisSlots(data)
    expect(data.lois).toEqual(existing)

    const legacy = { ...data, lois: [{ ...empty, state: '' }, { ...empty, state: 'タイタス' }] }
    initializeLoisSlots(legacy)
    expect(legacy.lois.map(row => row.state)).toEqual(['ロイス', 'タイタス'])
  })

  it('DX3rd は旧メモを1欄にまとめ、編集後は旧項目を重複表示しない', () => {
    const system = systems.find(system => system.id === 'dx3rd')!
    const data = { ...system.initialData, personality: '人物紹介', story: '', notes: '自由記入の内容' }
    expect(withDx3rdSheetData(data).notes).toBe('人物像\n人物紹介\n\n自由記入の内容')

    const edited = [{ title: 'セッション記録', text: '第一話\n第二話' }, { title: '次回', text: '' }]
    updateDx3rdSheetData(data, 'noteSections', edited)
    expect(withDx3rdSheetData(data).notes).toBe('セッション記録\n第一話\n第二話\n\n次回')
    updateDx3rdSheetData(data, 'notes', '編集後')
    expect(createValidator(system)({ systemId: system.id, blueprintVersion: system.version, data })).toEqual([])
    expect(withDx3rdSheetData(data).notes).toBe('編集後')
  })

  it('DX3rd は覚醒・衝動とその他の修正を侵蝕率基本値に反映する', () => {
    const data = { ...systems.find(system => system.id === 'dx3rd')!.initialData }
    expect(data.baseErosion).toBe(0)
    expect(withDx3rdSheetData({ ...data, baseErosion: 34 }).baseErosion).toBe(0)
    data.awakening = '死'
    data.impulse = '飢餓'
    updateLifePathErosion(data, 'awakening')
    expect(data).toMatchObject({ awakeningErosion: 18, impulseErosion: 14, baseErosion: 32 })
    data.erosionAdjustment = -2
    updateLifePathErosion(data, 'erosionAdjustment')
    expect(data.baseErosion).toBe(30)
    data.impulse = ''
    updateLifePathErosion(data, 'impulse')
    expect(data).toMatchObject({ impulseErosion: null, baseErosion: 16 })
  })

  it('DX3rd は既存のシンドロームを読み込み、ブリードごとの固定値を返す', () => {
    const data = { ...systems.find(system => system.id === 'dx3rd')!.initialData }
    expect(withSyndromeAbilities(data)).toMatchObject({
      syndromeOne: 'ハヌマーン', syndromeTwo: 'ブラックドッグ',
      breed: 'クロスブリード', firstBody: 1, secondBody: 2, adjustBody: 3, body: 6,
    })
    updateSyndromeSelection(data, 'syndromeOne', 'キュマイラ')
    updateSyndromeSelection(data, 'syndromeTwo', 'キュマイラ')
    expect(withSyndromeAbilities(data)).toMatchObject({ breed: 'ピュアブリード', firstBody: 3, secondBody: 3, body: 9 })
    updateSyndromeSelection(data, 'optionalSyndrome', 'ソラリス')
    expect(data.breed).toBe('トライブリード')
    updateSyndromeSelection(data, 'syndromeTwo', 'ブラックドッグ')
    expect(withSyndromeAbilities(data)).toMatchObject({ breed: 'トライブリード', firstBody: 3, secondBody: 2, body: 8 })
    updateSyndromeSelection(data, 'growthBody', 2)
    expect(data.body).toBe(10)
    updateSyndromeSelection(data, 'optionalSyndrome', '')
    expect(data.breed).toBe('クロスブリード')
    updateSyndromeSelection(data, 'syndromeTwo', '')
    expect(withSyndromeAbilities(data)).toMatchObject({
      breed: 'ピュアブリード', syndromeTwo: '', firstBody: 3, secondBody: 3, body: 11,
    })
  })

  it('DX3rd のワークス修正は一箇所だけに適用し、旧ボーナス分は引き継ぐ', () => {
    const data = { ...systems.find(system => system.id === 'dx3rd')!.initialData, adjustBody: 1, creationBody: 2 }
    expect(withSyndromeAbilities(data)).toMatchObject({ adjustBody: 3, body: 6 })
    updateSyndromeSelection(data, 'worksBody', 1)
    expect(data).toMatchObject({ worksBody: 1, worksSense: 0, adjustBody: 3, body: 7 })
    expect(data).not.toHaveProperty('creationBody')
    updateSyndromeSelection(data, 'worksSense', 1)
    expect(data).toMatchObject({ worksBody: 0, worksSense: 1, body: 6, sense: 3 })
  })

  it('DX3rd の副能力値は既存の修正を保ち、能力値・調達・装備に連動する', () => {
    const data = { ...systems.find(system => system.id === 'dx3rd')!.initialData }
    expect(withDx3rdSheetData(data)).toMatchObject({ maxHp: 34, initiative: 6, stock: 4, savings: 2 })
    updateDx3rdSheetData(data, 'growthSense', 1)
    expect(data).toMatchObject({ initiative: 8, combatMove: 13, fullMove: 26 })
    updateDx3rdSheetData(data, 'skills', [{ ability: '社会', name: '調達', level: 2 }])
    expect(data).toMatchObject({ stock: 8, savings: 6 })
    updateDx3rdSheetData(data, 'armor', [{ name: '試験装備', kind: '防具', stock: 9, detail: '' }])
    expect(data.savings).toBe(-1)
  })

  it('DX3rd は既存の装備を各表へ一度だけ移行し、所持品の常備化と経験点を合算する', () => {
    const system = systems.find(system => system.id === 'dx3rd')!
    const data = structuredClone(system.initialData)
    for (const key of ['weapons', 'armor', 'vehicles', 'items']) delete data[key]
    data.equipment = [
      { name: '武器A', kind: '武器', stock: 1, detail: '' },
      { name: '防具A', kind: '防具', stock: 2, detail: '既存の解説' },
      { name: '車両A', kind: 'ヴィークル', stock: 3, detail: '' },
      { name: '道具A', kind: '一般', stock: 4, detail: '' },
    ]
    const validate = createValidator(system)
    const sheet = { systemId: system.id, blueprintVersion: system.version, data }
    expect(validate(sheet)).toEqual([])
    initializeInventory(data)
    initializeInventory(data)
    expect(data).toMatchObject({
      equipment: [],
      weapons: [{ name: '武器A', stock: 1 }],
      armor: [{ name: '防具A', stock: 2, detail: '既存の解説' }],
      vehicles: [{ name: '車両A', stock: 3 }],
      items: [{ name: '道具A', stock: 4 }],
    })
    expect(withDx3rdSheetData(data).inventoryStockUsed).toBe(10)
    updateDx3rdSheetData(data, 'vehicles', [
      { name: '車両A', kind: 'ヴィークル', stock: 4, experience: 5, dash: '100m', detail: '' },
    ])
    expect(withDx3rdSheetData(data)).toMatchObject({ inventoryStockUsed: 11, inventoryExperience: 5, savings: -7 })
    expect(validate(sheet)).toEqual([])
  })

  it('DX3rd はエフェクトのタイプと経験点補正を集計する', () => {
    const data: SheetData = {
      effects: [
        { name: '通常', level: 2, acquisition: '通常' },
        { name: '旧通常', level: 1, acquisition: '-' },
        { name: '自動', level: 2, acquisition: '自動', experienceAdjustment: -2 },
        { name: 'Dロイス', level: 3, acquisition: '自動:Dロイス', experienceAdjustment: 3 },
        { name: 'イージー', level: 4, acquisition: 'イージー' },
      ],
    }
    expect(withDx3rdSheetData(data).effectExperience).toBe(59)
    initializeEffects(data)
    expect((data.effects as TableRow[]).map(effect => effect.acquisition)).toEqual([
      '自動', '自動', '通常', '通常', '自動', '自動:Dロイス', 'イージー',
    ])
  })

  it('DX3rd は作成方式に応じて経験点の初期枠と各項目の消費を計算する', () => {
    const data: SheetData = {
      syndromeOne: 'キュマイラ', syndromeTwo: 'キュマイラ', worksBody: 1,
      growthBody: 15, growthMind: 1, adjustBody: 40, spentExperience: 25,
      skills: [
        { name: 'ＲＣ', ability: '精神', level: 22, modifier: 6 },
        { name: '情報：噂話', ability: '社会', level: 7, modifier: 2 },
      ],
      effects: [
        { name: 'ワーディング', level: 1, fixedEffect: 'warding' },
        { name: 'コンセントレイト：キュマイラ', level: 3 },
        { name: '通常効果', level: 2 },
        { name: 'Dロイス由来', level: 3, acquisition: 'Dロイス' },
        { name: 'イージー効果', level: 3, acquisition: 'イージー' },
        { name: '自動取得効果', level: 2, acquisition: '自動取得' },
        { name: 'エネミー効果', level: 1, acquisition: 'エネミー', experienceAdjustment: 3 },
        { name: '別の通常効果', level: 3 },
      ],
      weapons: [{ name: '武器', experience: 4 }],
      items: [{ name: 'アイテム', experience: 6 }],
    }

    expect(withDx3rdSheetData({ ...data, creationRegulation: 'フルスクラッチ' })).toMatchObject({
      abilityExperience: 280, skillExperience: 87, effectExperience: 109, inventoryExperience: 10,
      experienceBudget: 155, totalExperienceUsed: 486, remainingExperience: -331,
    })
    expect(withDx3rdSheetData({ ...data, creationRegulation: 'コンストラクション' })).toMatchObject({
      abilityExperience: 250, skillExperience: 77, effectExperience: 19, inventoryExperience: 10,
      experienceBudget: 25, totalExperienceUsed: 356, remainingExperience: -331,
    })
  })

  it('DX3rd はコンストラクションの初期割り振りを項目ごとの単位で表示する', () => {
    const data: SheetData = {
      creationRegulation: 'コンストラクション',
      growthBody: 1, adjustBody: 4,
      skills: [{ name: '白兵', level: 5, modifier: 3 }],
      effects: [
        { name: '通常効果', level: 2, acquisition: '通常' },
        { name: 'イージー効果', level: 4, acquisition: 'イージー', experienceAdjustment: 5 },
        { name: 'コンセントレイト', level: 2, acquisition: '自動' },
      ],
    }
    expect(withDx3rdSheetData(data)).toMatchObject({
      constructionAbilityPoints: '1 / 3',
      constructionSkillPoints: '0.5 / 5',
      constructionEffectCount: '1 / 4',
      constructionEffectLevels: '1 / 2',
    })
    expect(withDx3rdSheetData({
      ...data,
      growthBody: 5,
      skills: [{ name: '白兵', level: 10 }],
      effects: Array.from({ length: 5 }, (_, i) => ({ name: '効果' + i, level: 2, acquisition: '通常' })),
    })).toMatchObject({
      constructionAbilityPoints: '3 / 3',
      constructionSkillPoints: '5 / 5',
      constructionEffectCount: '4 / 4',
      constructionEffectLevels: '2 / 2',
      abilityExperience: 20,
      skillExperience: 5,
      effectExperience: 30,
    })
  })

  it('DX3rd コンストラクションでは通常表記だったコンセントレイトも最初のLv2が別枠になる', () => {
    const effects: TableRow[] = [
      { name: 'コンセントレイト（キュマイラ）', level: 2, acquisition: '通常' },
      { name: '任意の効果', level: 1, acquisition: '通常' },
    ]
    const data: SheetData = { creationRegulation: 'フルスクラッチ', effects }
    expect(withDx3rdSheetData(data).effectExperience).toBe(35)

    updateDx3rdSheetData(data, 'creationRegulation', 'コンストラクション')
    expect(effects[0].acquisition).toBe('自動')
    expect(withDx3rdSheetData(data)).toMatchObject({
      constructionEffectCount: '1 / 4',
      constructionEffectLevels: '0 / 2',
    })
    effects[0].level = 3
    expect(withDx3rdSheetData(data).constructionEffectLevels).toBe('1 / 2')

    updateDx3rdSheetData(data, 'creationRegulation', 'フルスクラッチ')
    expect(effects[0].acquisition).toBe('通常')
    expect(withDx3rdSheetData(data).effectExperience).toBe(40)
  })

  it('DX3rd コンストラクションの初期枠は項目ごとに適用する', () => {
    const data: SheetData = {
      creationRegulation: 'コンストラクション', spentExperience: 10, growthBody: 3,
      skills: [{ name: '白兵', level: 2 }],
      effects: [
        { name: 'リザレクト', level: 1, fixedEffect: 'resurrect' },
        { name: 'コンセントレイト', level: 2 },
      ],
      armor: [{ name: '防具', experience: 11 }],
    }
    expect(withDx3rdSheetData(data)).toMatchObject({
      abilityExperience: 0, skillExperience: 0, effectExperience: 0,
      experienceBudget: 10, totalExperienceUsed: 11, remainingExperience: -1,
    })
    expect(withDx3rdSheetData({ ...data, creationRegulation: '' })).toMatchObject({
      abilityExperience: 30, skillExperience: -5, effectExperience: 20,
      experienceBudget: 140, totalExperienceUsed: 56, remainingExperience: 84,
    })
  })

  it('DX3rd の常備化は調達の補正を含み、財産ポイントは常備化の残りになる', () => {
    const data = { ...systems.find(system => system.id === 'dx3rd')!.initialData, savingsAdjustment: 99 }
    updateDx3rdSheetData(data, 'skills', [{ ability: '社会', name: '調達', level: 2, modifier: 1 }])
    expect(withDx3rdSheetData(data)).toMatchObject({ stockBase: 8, stock: 10, savings: 8 })
    updateDx3rdSheetData(data, 'skills', [{ ability: '社会', name: '調達', level: 0, modifier: -1 }])
    expect(withDx3rdSheetData(data)).toMatchObject({ stockBase: 0, stock: 2, savings: 0 })
  })

  it('DX3rd の新規シートと旧版の未入力シートは副能力値の補正を0から始める', () => {
    const data = {
      ...systems.find(system => system.id === 'dx3rd')!.initialData,
      syndromes: '', optionalSyndrome: '', body: 0, sense: 0, mind: 0, social: 0,
      maxHp: 0, initiative: 0, combatMove: 0, fullMove: 0, stock: 0, savings: 0,
      skills: [], armor: [], items: [],
    }
    const initial = { maxHp: 20, initiative: 0, combatMove: 5, fullMove: 10, stock: 0, savings: 0 }
    expect(withDx3rdSheetData(data)).toMatchObject({ ...initial, maxHpAdjustment: 0, combatMoveAdjustment: 0 })
    initializeSecondaryAbilities(data)
    expect(data).toMatchObject({ ...initial, maxHpAdjustment: 0, combatMoveAdjustment: 0 })
  })

  it('DX3rd の副能力値は自動計算値と補正を分け、前提が空欄なら計算を保留する', () => {
    const data = { ...systems.find(system => system.id === 'dx3rd')!.initialData }
    expect(withDx3rdSheetData(data)).toMatchObject({ stockBase: 2, stockAdjustment: 2, stock: 4 })
    Object.assign(data, { syndromes: '', body: null, mind: null, sense: null, social: null })
    expect(withDx3rdSheetData(data)).toMatchObject({
      maxHpBase: null, maxHp: null, initiative: null, combatMove: null, fullMove: null, stock: null, savings: null,
    })
  })

  for (const system of systems) {
    const validate = createValidator(system)
    const sheet = { systemId: system.id, blueprintVersion: system.version, data: system.initialData }
    it(`${system.id}: 初期データと両ビューの参照が一致する`, () => {
      expect(validate(sheet)).toEqual([])
      const viewData = system.id === 'dx3rd' ? withDx3rdSheetData(sheet.data) : sheet.data
      for (const key of boundKeys([...system.editView, ...system.displayView])) {
        expect(Object.hasOwn(viewData, key)).toBe(true)
      }
    })
    it(`${system.id}: 不正なデータと互換性のない版を拒否する`, () => {
      expect(validate({ ...sheet, data: { ...sheet.data, name: 123 } })).not.toEqual([])
      expect(validate({ ...sheet, blueprintVersion: system.version + 1 })).not.toEqual([])
    })
  }
})
