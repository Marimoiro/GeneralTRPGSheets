import { describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { createValidator } from '@general-trpg-sheets/sheet-kit'
import { systems } from './testSystems'
import { assertCcfoliaToken } from '../../../sheet-kit/common/formats/ccfolia'
import { parseSheetFile, serializeSheetFile, sheetFileFormats } from './sheetFile'

const validators = new Map(systems.map(system => [system.id, createValidator(system)]))
const [system] = systems
const sheet = { systemId: system.id, blueprintVersion: system.version, data: { ...system.initialData, name: '検証キャラクター' } }

describe('シートファイル', () => {
  it('ユドナリウム駒はカオスフレアの出力にだけ表示し、補正後の値とパレットをZIPに収める', async () => {
    expect(systems.filter(s => sheetFileFormats(s.id, 'export').some(f => f.id === 'udonarium')).map(s => s.id)).toEqual(['cfsc'])
    expect(sheetFileFormats('cfsc', 'import').map(f => f.id)).toEqual(['native'])
    const format = sheetFileFormats('cfsc', 'export').find(f => 'archive' in f)!
    const zip = await format.archive({
      systemId: 'cfsc', blueprintVersion: 1,
      data: {
        name: 'A&B<聖戦士>', corona: '聖戦士', branches: [{ meme: 'フォーリナー', branch: '切り札' }],
        bonus: 'society', equipment: [{ hp: 4, action: -2 }], hpMod: -1, actionMod: 1,
        meleeOverride: 8, meleeGrowth: 2, meleeMod: -1, memo: '非公開メモ',
      },
    })
    expect(zip.type).toBe('application/zip')
    const files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
    expect(Object.keys(files)).toEqual(['data.xml'])
    const xml = strFromU8(files['data.xml'])
    expect(xml).toContain('A&amp;B&lt;聖戦士&gt;')
    expect(xml).not.toContain('非公開メモ')
    expect(xml).toContain('name="HP" type="numberResource" currentValue="19">19</data>')
    expect(xml).toContain('name="LP" type="numberResource" currentValue="9">9</data>')
    expect(xml).toContain('name="行動値">6</data>')
    expect(xml).toContain('<chat-palette dicebot="ChaosFlare">CF+6 肉体')
    expect(xml).toContain('CF+9 白兵値')
  })

  it('駒の画像は先頭の1枚だけをSHA-256の識別子で参照する', async () => {
    const format = sheetFileFormats('cfsc', 'export').find(f => 'archive' in f)!
    const zip = await format.archive({
      systemId: 'cfsc', blueprintVersion: 1, data: { bodyOverride: 0, meleeOverride: 1, meleeMod: -3 },
      images: [{ name: 'a', src: 'data:image/png;base64,YWJj' }, { name: 'b', src: 'data:image/jpeg;base64,ZA==' }],
    })
    const files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
    const id = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    expect(Object.keys(files).sort()).toEqual([id + '.png', 'data.xml'])
    expect(strFromU8(files[id + '.png'])).toBe('abc')
    const xml = strFromU8(files['data.xml'])
    expect(xml).toContain('type="image">' + id + '</data>')
    expect(xml).toContain('CF+0 肉体\nCF-2 白兵値')
  })

  it.each(['dx3rd', 'coc6', 'coc7', 'cfsc'])('%s のコピー用JSONが共通の駒スキーマを満たす', id => {
    const system = systems.find(entry => entry.id === id)!
    const format = sheetFileFormats(id, 'export').filter(item => 'serialize' in item).find(item => item.id === 'ccfolia')!
    const json = format.serialize({ systemId: id, blueprintVersion: system.version, data: structuredClone(system.initialData) })
    expect(() => assertCcfoliaToken(JSON.parse(json))).not.toThrow()
  })

  it('駒の出力漏れや型の誤りを検出し、該当する項目を通知する', () => {
    const data = { name: 'テスト', status: [], params: [], commands: '' }
    const check = (changes: Record<string, unknown>) =>
      () => assertCcfoliaToken({ kind: 'character', data: { ...data, ...changes } })
    expect(() => assertCcfoliaToken({ kind: 'item', data })).toThrow('/kind')
    expect(check({ name: '  ' })).toThrow('/data/name')
    expect(check({ status: [{ label: 'HP', value: 1 }] })).toThrow('/data/status/0/max')
    expect(check({ params: [{ label: '肉体', value: 3 }] })).toThrow('/data/params/0/value')
    expect(check({ commands: undefined })).toThrow('/data/commands')
    expect(check({ initiative: Infinity })).toThrow('/data/initiative')
    expect(check({ unexpected: true })).toThrow('/data/unexpected')
  })

  it('JSON の往復で日本語と入力値を保つ', () => {
    expect(parseSheetFile(serializeSheetFile(sheet), validators)).toEqual(sheet)
  })
  it('プロフィール画像を複数枚保存して元の順序で読み込む', () => {
    const src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6ZkAAAAASUVORK5CYII='
    const withImages = { ...sheet, images: [{ name: '立ち絵.png', src }, { name: '差分.png', src }] }
    expect(parseSheetFile(serializeSheetFile(withImages), validators)).toEqual(withImages)
    expect(() => parseSheetFile(serializeSheetFile({ ...sheet, images: [{ name: '外部画像', src: 'https://example.com/image.png' }] }), validators)).toThrow(/画像/)
  })
  it('壊れた JSON とシート以外の JSON を拒否する', () => {
    expect(() => parseSheetFile('{', validators)).toThrow(/JSON/)
    expect(() => parseSheetFile('[]', validators)).toThrow(/シート/)
  })
  it('未知のシステムと非互換な版を拒否する', () => {
    expect(() => parseSheetFile(serializeSheetFile({ ...sheet, systemId: 'unknown' }), validators)).toThrow(/定義/)
    expect(() => parseSheetFile(serializeSheetFile({ ...sheet, blueprintVersion: 200 }), validators)).toThrow(/バージョン/)
  })
  it('既知のシステムでもスキーマ違反を拒否する', () => {
    expect(() => parseSheetFile(serializeSheetFile({ ...sheet, data: { ...sheet.data, name: 123 } }), validators)).toThrow(/\/name/)
  })
})

describe('ゆとシート DX3rd JSON', () => {
  const blueprint = systems.find(entry => entry.id === 'dx3rd')!

  it('番号付きのデータを編集できるシートに変換し、独自形式で往復できる', () => {
    const ytsheet = {
      name: '検証キャラクター', aka: '検証用', createType: 'F', expSpent: '12',
      age: '外見は10代', height: '約160 cm', weight: '不明',
      syndrome1: '自由記入', sttSyn1Body: '2', sttTotalBody: '5', sttWorks: 'body', sttGrowBody: '0',
      encroachFixed: '1', encroachFixedValue: '45', lifepathUrgeCheck: 'on', lifepathUrgeNote: '変異暴走の効果',
      skillMelee: '3', skillAddMelee: '-1', skillInfo1Name: 'UGN', skillInfo1: '2',
      effect1Name: '検証効果', effect1Lv: '2', effect1Type: 'easy', effect1Note: '1行目<br>2行目',
      combo1Name: '検証コンボ', combo1Combo: '《検証効果》', combo1Skill: '白兵', combo1Condition1: '100%未満',
      combo1Dice1: '7', combo1Fixed1: '3', combo1Crit1: '8', combo1Atk1: '14',
      combo1Condition2: '100%以上', combo1Dice2: '5', combo1Fixed2: '2',
      lois1Name: '検証用ロイス', lois1Relation: 'D', lois1State: 'ロイス',
      memory1Relation: '家族', memory1Emo: '感謝', memory1Note: '備考',
      weapon1Name: '検証用装備', weapon1Stock: '2', weapon1Atk: 'Lv+3',
      freeNote: '設定の記録', freeHistory: '履歴の記録',
    }
    const imported = parseSheetFile(JSON.stringify(ytsheet), validators, blueprint)
    expect(imported).toMatchObject({
      systemId: 'dx3rd',
      blueprintVersion: blueprint.version,
      data: {
        name: '検証キャラクター', spentExperience: 12, syndromeOne: '自由記入', firstBody: 2, body: 5, adjustBody: 0,
        age: '外見は10代', height: '約160 cm', weight: '不明',
        baseErosion: 45, erosionFixed: 1, mutatedImpulse: 1,
        effects: [{ name: '検証効果', level: 2, acquisition: 'イージー', detail: '1行目\n2行目' }],
        combos: [{ condition: '100%未満', check: '7DX+3', critical: '8', attack: '14' }, { condition: '100%以上', check: '5DX+2' }],
        memories: [{ relationship: '家族', emotion: '感謝' }],
        weapons: [{ name: '検証用装備', stock: 2, attack: 'Lv+3' }],
        notes: '設定の記録', historyNotes: '履歴の記録',
      },
    })
    expect(imported.data.skills).toEqual(expect.arrayContaining([
      { ability: '肉体', name: '白兵', level: 3, modifier: -1 },
      { ability: '社会', name: '情報：UGN', level: 2, modifier: 0 },
    ]))
    expect(parseSheetFile(serializeSheetFile(imported), validators, blueprint)).toEqual(imported)
    const format = sheetFileFormats(blueprint.id).filter(item => 'serialize' in item).find(item => item.id === 'ytsheet-dx3rd')!
    const output = format.serialize(imported)
    expect(JSON.parse(output)).toMatchObject({
      characterName: '検証キャラクター', combo1Dice1: '7', combo1Fixed1: '3',
      freeNote: '設定の記録', freeHistory: '履歴の記録',
      age: '外見は10代', height: '約160 cm', weight: '不明',
      combo1DiceAdd1: '7', comboNum: 1, effectNum: 1, skillInfoNum: 1, weaponNum: 1,
      effect1Type: 'easy', lois1Relation: 'Dロイス', weapon1Atk: 'Lv+3',
    })
    expect(parseSheetFile(output, validators, blueprint, format.id).data).toMatchObject({
      name: '検証キャラクター',
      combos: [{ check: '7DX+3' }, { check: '5DX+2' }],
      effects: [{ detail: '1行目\n2行目' }],
    })
  })

  it('既存の DX3rd JSON に数値と未入力のプロフィール値があっても読み込める', () => {
    const saved = {
      systemId: blueprint.id, blueprintVersion: blueprint.version,
      data: { ...blueprint.initialData, age: 17, height: 163.5, weight: null },
    }
    expect(parseSheetFile(serializeSheetFile(saved), validators)).toEqual(saved)
  })

  it('他システムと、DX3rdの項目を持たないJSONをゆとシートとして扱わない', () => {
    const input = JSON.stringify({ name: '検証用', syndrome1: 'キュマイラ' })
    expect(() => parseSheetFile(input, validators, system)).toThrow(/形式/)
    expect(() => parseSheetFile('{"name":"検証用"}', validators, blueprint)).toThrow(/形式/)
  })

  it('システムごとの形式を選べ、選択と異なるJSONは取り込まない', () => {
    expect(sheetFileFormats('coc6').map(format => format.id)).toEqual(['native'])
    expect(sheetFileFormats('coc7').map(format => format.id)).toEqual(['native'])
    expect(sheetFileFormats('dx3rd').map(format => format.id)).toEqual(['native', 'ytsheet-dx3rd'])
    const dxSheet = { systemId: blueprint.id, blueprintVersion: blueprint.version, data: blueprint.initialData }
    expect(() => parseSheetFile(serializeSheetFile(dxSheet), validators, blueprint, 'ytsheet-dx3rd')).toThrow(/選択した形式/)
    expect(() => parseSheetFile('{"characterName":"検証","syndrome1":"キュマイラ"}', validators, blueprint, 'native')).toThrow(/形式/)
  })

  it('ココフォリア駒は書き出し専用で、CoCの現在値と最大値を分ける', () => {
    const format = sheetFileFormats('coc7', 'export').filter(item => 'serialize' in item).find(item => item.id === 'ccfolia')!
    const token = JSON.parse(format.serialize({
      systemId: 'coc7', blueprintVersion: 1,
      data: { name: '探索者', con: 50, siz: 60, pow: 45, hpAdjustment: 2, currentHp: 0, currentSan: 37 },
    }))
    expect(token).toMatchObject({ kind: 'character', data: { name: '探索者', status: [
      { label: 'HP', value: 0, max: 13 }, { label: 'MP', value: 9, max: 9 }, { label: 'SAN', value: 37, max: 99 },
    ] } })
    expect(token.data.commands).toContain('CC<=20 聞き耳')
    expect(token.data).not.toHaveProperty('iconUrl')
    expect(sheetFileFormats('coc7', 'import').map(item => item.id)).toEqual(['native'])
  })

  it('カオスフレアの駒に補正後のHP・LP、行動値、能力値と判定を含める', () => {
    const format = sheetFileFormats('cfsc', 'export').filter(item => 'serialize' in item).find(item => item.id === 'ccfolia')!
    const token = JSON.parse(format.serialize({
      systemId: 'cfsc', blueprintVersion: 1,
      data: {
        name: '聖戦士', corona: '聖戦士', branches: [{ meme: 'フォーリナー', branch: '切り札' }],
        bonus: 'society', equipment: [{ hp: 4, action: -2 }], hpMod: -1, actionMod: 1,
        meleeOverride: 8, meleeGrowth: 2, meleeMod: -1,
      },
    }))
    expect(token).toMatchObject({ kind: 'character', data: { name: '聖戦士', initiative: 6, status: [
      { label: 'HP', value: 19, max: 19 }, { label: 'LP', value: 9, max: 9 },
    ] } })
    expect(token.data.params).toHaveLength(10)
    expect(token.data.params).toContainEqual({ label: '白兵値', value: '9' })
    expect(token.data.commands.split('\n')).toHaveLength(9)
    expect(token.data.commands).toContain('CF+6 肉体')
    expect(token.data.commands).toContain('CF+9 白兵値')
    expect(token.data.commands).not.toContain('行動値')
    expect(sheetFileFormats('cfsc', 'import').map(item => item.id)).toEqual(['native'])
  })

  it('カオスフレアの未確定値を省き、0と負の補正値を保持する', () => {
    const format = sheetFileFormats('cfsc', 'export').filter(item => 'serialize' in item).find(item => item.id === 'ccfolia')!
    const token = JSON.parse(format.serialize({
      systemId: 'cfsc', blueprintVersion: 1,
      data: { bodyOverride: 0, meleeOverride: 1, meleeMod: -3 },
    }))
    expect(token.data.status).toEqual([])
    expect(token.data).not.toHaveProperty('initiative')
    expect(token.data.commands).toBe('CF+0 肉体\nCF-2 白兵値')
  })

  it('DX3rdのココフォリア駒に行動値、基本侵蝕率、技能判定を含める', () => {
    const format = sheetFileFormats('dx3rd', 'export').filter(item => 'serialize' in item).find(item => item.id === 'ccfolia')!
    const token = JSON.parse(format.serialize({
      systemId: 'dx3rd', blueprintVersion: 1,
      data: {
        name: 'オーヴァード', body: 3, mind: 2, sense: 4, social: 1, initiativeAdjustment: 1,
        erosionFixed: 1, fixedErosion: 35, skills: [{ name: '白兵', ability: '肉体', level: 2, modifier: -1 }],
      },
    }))
    expect(token.data).toMatchObject({
      initiative: 11, status: [{ label: 'HP', value: 28, max: 28 }, { label: '侵蝕率', value: 35, max: 0 }],
      commands: '3DX+1 白兵',
    })
  })
})
