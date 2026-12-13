import { describe, expect, it } from 'vitest'
import { createValidator, type ViewNode } from '@general-trpg-sheets/sheet-kit'
import { systems, updateLifePathErosion, updateSyndromeSelection, withSyndromeAbilities } from '@general-trpg-sheets/sheet-kit/systems'
import { updateDx3rdSheetData, withDx3rdSheetData } from '@general-trpg-sheets/sheet-kit/systems'

function boundKeys(nodes: readonly ViewNode[]): string[] {
  return nodes.flatMap(node => {
    if ('children' in node) return boundKeys(node.children)
    if (node.type === 'fieldRow' && node.selection) return [node.selection.key, ...node.fields.map(field => field.key)]
    if ('fields' in node) return node.fields.flatMap(field => [field.key, field.adjustmentKey, field.baseKey]
      .filter((key): key is string => key !== undefined))
    if (node.type === 'fieldRowHeader') return []
    return [node.key]
  })
}

describe('付属の Blueprint', () => {
  it('別々のデータ構造を同じ入口から読み込む', () => {
    expect(systems.map(system => system.id)).toEqual(['adventurer', 'dx3rd', 'investigator', 'profile'])
    expect(systems.find(system => system.id === 'adventurer')?.initialData).toHaveProperty('skills')
    expect(systems.find(system => system.id === 'dx3rd')?.initialData).toHaveProperty('effects')
    expect(systems.find(system => system.id === 'investigator')?.initialData).toHaveProperty('clues')
  })

  it.each(['dx3rd', 'profile'])('%s は同じ項目を用途別のレイアウトで表示する', (id) => {
    const system = systems.find(system => system.id === id)!
    expect(system.editView).not.toEqual(system.displayView)
    expect(boundKeys(system.editView).sort()).toEqual(boundKeys(system.displayView).sort())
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
    expect(withDx3rdSheetData(data)).toMatchObject({ maxHp: 34, initiative: 6, stock: 4, savings: 3 })
    updateDx3rdSheetData(data, 'growthSense', 1)
    expect(data).toMatchObject({ initiative: 8, combatMove: 13, fullMove: 26 })
    updateDx3rdSheetData(data, 'skills', [{ ability: '社会', name: '調達', level: 2 }])
    expect(data).toMatchObject({ stock: 8, savings: 7 })
    updateDx3rdSheetData(data, 'equipment', [{ name: '試験装備', kind: '一般', stock: 9, detail: '' }])
    expect(data.savings).toBe(0)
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
