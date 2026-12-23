import type { Blueprint, Sheet, SheetImage } from '@general-trpg-sheets/sheet-kit'
import { maxSheetFileBytes, maxSheetFileMiB } from '../sheetFileLimits'

import { convertYtSheetDx3rd } from '@general-trpg-sheets/sheet-kit/systems'

export { maxSheetFileBytes, maxSheetFileMiB }
export type SheetValidators = ReadonlyMap<string, (sheet: Sheet) => string[]>

export function checkSheet(value: unknown, validators: SheetValidators): Sheet {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('キャラクターシートの JSON ではありません。')
  }
  const candidate = value as Record<string, unknown>
  const { systemId, blueprintVersion, data, images } = candidate
  if (typeof systemId !== 'string' || typeof blueprintVersion !== 'number' ||
      !Number.isInteger(blueprintVersion) || typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('シート形式が正しくありません。')
  }
  const validate = validators.get(systemId)
  if (!validate) throw new Error('このシステムの定義は、このアプリにありません。')
  const sheet = { systemId, blueprintVersion, data } as Sheet
  if (images !== undefined) {
    if (!Array.isArray(images) || !images.every(isSheetImage)) throw new Error('画像データの形式が正しくありません。')
    sheet.images = images.map(({ name, src }) => ({ name, src }))
  }
  const errors = validate(sheet)
  if (errors.length) throw new Error(`読み込めないシートです: ${errors[0]}`)
  return sheet
}

function isSheetImage(image: unknown): image is SheetImage {
  const value = image as Partial<SheetImage> | null
  return typeof value?.name === 'string' && typeof value.src === 'string' &&
    /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value.src)
}

export function parseSheetFile(text: string, validators: SheetValidators, target?: Blueprint): Sheet {
  let decoded: unknown
  if (new TextEncoder().encode(text).length > maxSheetFileBytes) {
    throw new Error(`読み込める JSON は ${maxSheetFileMiB} MiB までです。`)
  }
  try { decoded = JSON.parse(text.trim()) }
  catch { throw new Error('JSON ファイルの形式が正しくありません。') }
  if (target?.id === 'dx3rd' && decoded && typeof decoded === 'object' &&
      !Array.isArray(decoded) && !Object.hasOwn(decoded, 'systemId')) {
    const data = convertYtSheetDx3rd(decoded as Record<string, unknown>)
    if (data) return checkSheet({ systemId: target.id, blueprintVersion: target.version, data }, validators)
  }
  return checkSheet(decoded, validators)
}

export function serializeSheetFile(sheet: Sheet): string {
  return JSON.stringify({
    systemId: sheet.systemId, blueprintVersion: sheet.blueprintVersion, data: sheet.data, images: sheet.images,
  }, null, 2) + '\n'
}
