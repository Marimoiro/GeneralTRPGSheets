import type { Sheet } from '@general-trpg-sheets/sheet-kit'

export const maxSheetFileBytes = 2 * 1024 * 1024
export type SheetValidators = ReadonlyMap<string, (sheet: Sheet) => string[]>

export function checkSheet(value: unknown, validators: SheetValidators): Sheet {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('キャラクターシートの JSON ではありません。')
  }
  const candidate = value as Record<string, unknown>
  const { systemId, blueprintVersion, data } = candidate
  if (typeof systemId !== 'string' || typeof blueprintVersion !== 'number' ||
      !Number.isInteger(blueprintVersion) || typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('シート形式が正しくありません。')
  }
  const validate = validators.get(systemId)
  if (!validate) throw new Error('このシステムの定義は、このアプリにありません。')
  const sheet = { systemId, blueprintVersion, data } as Sheet
  const errors = validate(sheet)
  if (errors.length) throw new Error(`読み込めないシートです: ${errors[0]}`)
  return sheet
}

export function parseSheetFile(text: string, validators: SheetValidators): Sheet {
  let decoded: unknown
  try { decoded = JSON.parse(text) }
  catch { throw new Error('JSON ファイルの形式が正しくありません。') }
  return checkSheet(decoded, validators)
}

export function serializeSheetFile(sheet: Sheet): string {
  return JSON.stringify({ systemId: sheet.systemId, blueprintVersion: sheet.blueprintVersion, data: sheet.data }, null, 2) + '\n'
}
