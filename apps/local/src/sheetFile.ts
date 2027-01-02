import type { Blueprint, Sheet, SheetImage } from '@general-trpg-sheets/sheet-kit'
import { parseSheetProfile } from '@general-trpg-sheets/sheet-kit/profile'
import { maxSheetFileBytes, maxSheetFileMiB } from '../sheetFileLimits'

import { systemFormats, type ExternalFormat } from '@general-trpg-sheets/sheet-kit/systems'

export { maxSheetFileBytes, maxSheetFileMiB }
export type SheetValidators = ReadonlyMap<string, (sheet: Sheet) => string[]>

const nativeFormat = { id: 'native', label: 'このアプリのシート', suffix: '.sheet.json', serialize: serializeSheetFile } as const
export type SheetFileFormat = typeof nativeFormat | ExternalFormat

export function downloadFileName(sheet: Sheet, suffix: string) {
  const title = sheet.profile?.title?.trim() || (typeof sheet.data.name === 'string' ? sheet.data.name.trim() : '')
  const safe = title.replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, '_')
    .replace(/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?= *(?:\.|$))/i, '_$1')
  // Leave room for compound extensions on filesystems with a 255-byte name limit.
  const encoder = new TextEncoder()
  let remaining = 255 - encoder.encode(suffix).length
  let stem = ''
  for (const char of safe) {
    remaining -= encoder.encode(char).length
    if (remaining < 0) break
    stem += char
  }
  stem = stem.replace(/[. ]+$/, '') || 'シート'
  return stem + suffix
}

export function sheetFileFormats(systemId: string, direction: 'import' | 'export' = 'import'): SheetFileFormat[] {
  return [nativeFormat, ...systemFormats(systemId).filter(format => direction === 'export' || 'parse' in format)]
}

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
  const profile = parseSheetProfile(candidate.profile)
  if (profile === null) throw new Error('タイトルまたはプレイヤー名の形式が正しくありません。')
  if (profile) sheet.profile = profile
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

export function parseSheetFile(text: string, validators: SheetValidators, target?: Blueprint, format?: SheetFileFormat['id']): Sheet {
  let decoded: unknown
  if (new TextEncoder().encode(text).length > maxSheetFileBytes) {
    throw new Error(`読み込める JSON は ${maxSheetFileMiB} MiB までです。`)
  }
  try { decoded = JSON.parse(text.trim()) }
  catch { throw new Error('JSON ファイルの形式が正しくありません。') }
  const externalFormat = target && sheetFileFormats(target.id).find(candidate => candidate.id !== 'native' &&
    (format === undefined || format === candidate.id))
  if (target && externalFormat && 'parse' in externalFormat && externalFormat.parse && decoded && typeof decoded === 'object' &&
      !Array.isArray(decoded) && !Object.hasOwn(decoded, 'systemId')) {
    const source = decoded as Record<string, unknown>
    const data = externalFormat.parse(source)
    if (data) {
      const profile = parseSheetProfile({ title: data.name, playerName: source.playerName || undefined })
      return checkSheet({ systemId: target.id, blueprintVersion: target.version, data, profile: profile || undefined }, validators)
    }
  }
  if (format && format !== 'native') throw new Error('選択した形式のシートではありません。')
  return checkSheet(decoded, validators)
}

export function serializeSheetFile(sheet: Sheet): string {
  return JSON.stringify({
    systemId: sheet.systemId, blueprintVersion: sheet.blueprintVersion, data: sheet.data, profile: sheet.profile, images: sheet.images,
  }, null, 2) + '\n'
}
