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
