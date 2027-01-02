import type { Blueprint, Sheet, SheetImage } from '@general-trpg-sheets/sheet-kit'
import { parseSheetProfile } from '@general-trpg-sheets/sheet-kit/profile'
import { maxSheetFileBytes, maxSheetFileMiB } from '../sheetFileLimits'

import { createCcfoliaToken, dx3rdRuntime, hasTokenBuilder } from '@general-trpg-sheets/sheet-kit/systems'

export { maxSheetFileBytes, maxSheetFileMiB }
export type SheetValidators = ReadonlyMap<string, (sheet: Sheet) => string[]>

const nativeFormat = { id: 'native', label: 'このアプリのシート', suffix: '.sheet.json', serialize: serializeSheetFile } as const
const dx3rdFormat = {
  id: 'ytsheet-dx3rd', label: 'ゆとシートⅡ（DX3rd）', suffix: '.ytsheet.json',
  exportNote: '画像やアプリ固有の項目は含まれません。完全なバックアップにはこのアプリの形式を選んでください。',
  serialize: (sheet: Sheet) => JSON.stringify(dx3rdRuntime().exportYtSheetDx3rd(sheet), null, 2) + '\n',
  parse: (source: Record<string, unknown>) => dx3rdRuntime().convertYtSheetDx3rd(source),
} as const
const ccfoliaFormat = {
  id: 'ccfolia', label: 'ココフォリア駒', suffix: 'クリップボード',
  exportAction: 'コピー',
  exportNote: 'コピーしたデータをココフォリアの盤面に貼り付けます。立ち絵はココフォリア側で設定できます。',
  serialize: (sheet: Sheet) => JSON.stringify(createCcfoliaToken(sheet)),
} as const
export type SheetFileFormat = typeof nativeFormat | typeof dx3rdFormat | typeof ccfoliaFormat

export function sheetFileFormats(systemId: string, direction: 'import' | 'export' = 'import'): SheetFileFormat[] {
  const formats: SheetFileFormat[] = systemId === 'dx3rd' ? [nativeFormat, dx3rdFormat] : [nativeFormat]
  if (direction === 'export' && (hasTokenBuilder(systemId) || ['dx3rd', 'coc6', 'coc7', 'cfsc'].includes(systemId))) formats.push(ccfoliaFormat)
  return formats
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
  if (target && externalFormat && 'parse' in externalFormat && decoded && typeof decoded === 'object' &&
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
