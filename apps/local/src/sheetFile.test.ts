import { describe, expect, it } from 'vitest'
import { createValidator } from '@general-trpg-sheets/sheet-kit'
import { systems } from '@general-trpg-sheets/sheet-kit/systems'
import { parseSheetFile, serializeSheetFile } from './sheetFile'

const validators = new Map(systems.map(system => [system.id, createValidator(system)]))
const [system] = systems
const sheet = { systemId: system.id, blueprintVersion: system.version, data: { ...system.initialData, name: '検証キャラクター' } }

describe('シートファイル', () => {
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
      syndrome1: '自由記入', sttSyn1Body: '2', sttTotalBody: '5', sttWorks: 'body', sttGrowBody: '0',
      encroachFixed: '1', encroachFixedValue: '45', lifepathUrgeCheck: 'on', lifepathUrgeNote: '変異暴走の効果',
      skillMelee: '3', skillAddMelee: '-1', skillInfo1Name: 'UGN', skillInfo1: '2',
      effect1Name: '検証効果', effect1Lv: '2', effect1Type: 'easy', effect1Note: '1行目<br>2行目',
      combo1Name: '検証コンボ', combo1Combo: '《検証効果》', combo1Skill: '白兵', combo1Condition1: '100%未満',
      combo1Dice1: '7', combo1Fixed1: '3', combo1Crit1: '8', combo1Atk1: '14',
      combo1Dice2: '5', combo1Fixed2: '2',
      lois1Name: '検証用ロイス', lois1Relation: 'D', lois1State: 'ロイス',
      memory1Relation: '家族', memory1Emo: '感謝', memory1Note: '備考',
      weapon1Name: '検証用装備', weapon1Stock: '2', weapon1Atk: 'Lv+3',
      freeHistory: '履歴の記録',
    }
    const imported = parseSheetFile(JSON.stringify(ytsheet), validators, blueprint)
    expect(imported).toMatchObject({
      systemId: 'dx3rd',
      blueprintVersion: blueprint.version,
      data: {
        name: '検証キャラクター', spentExperience: 12, syndromeOne: '自由記入', firstBody: 2, body: 5, adjustBody: 0,
        baseErosion: 45, erosionFixed: 1, mutatedImpulse: 1,
        effects: [{ name: '検証効果', level: 2, acquisition: 'イージー', detail: '1行目\n2行目' }],
        combos: [{ condition: '100%未満', check: '7DX+3', critical: '8', attack: '14' }],
        memories: [{ relationship: '家族', emotion: '感謝' }],
        weapons: [{ name: '検証用装備', stock: 2, attack: 'Lv+3' }],
        noteSections: [{ title: '履歴', text: '履歴の記録' }],
      },
    })
    expect(imported.data.skills).toEqual(expect.arrayContaining([
      { ability: '肉体', name: '白兵', level: 3, modifier: -1 },
      { ability: '社会', name: '情報：UGN', level: 2, modifier: 0 },
    ]))
    expect(parseSheetFile(serializeSheetFile(imported), validators, blueprint)).toEqual(imported)
  })

  it('他システムと、DX3rdの項目を持たないJSONをゆとシートとして扱わない', () => {
    const input = JSON.stringify({ name: '検証用', syndrome1: 'キュマイラ' })
    expect(() => parseSheetFile(input, validators, system)).toThrow(/形式/)
    expect(() => parseSheetFile('{"name":"検証用"}', validators, blueprint)).toThrow(/形式/)
  })
})
