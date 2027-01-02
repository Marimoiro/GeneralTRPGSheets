import { ccfoliaFormat } from '../../common/formats/ccfolia'
import token from './token'
import { udonariumFormat } from '../../common/formats/udonarium'
import palette from './palette'
import type { Sheet } from '../../common/core/contracts'
import { convertYtSheetDx3rd, exportYtSheetDx3rd } from './ytsheet-import'

const dx3rdFormat = {
  id: 'ytsheet-dx3rd', label: 'ゆとシートⅡ（DX3rd）', suffix: '.ytsheet.json',
  exportNote: '画像やアプリ固有の項目は含まれません。完全なバックアップにはこのアプリの形式を選んでください。',
  serialize: (sheet: Sheet) => JSON.stringify(exportYtSheetDx3rd(sheet), null, 2) + '\n',
  parse: (source: Record<string, unknown>) => convertYtSheetDx3rd(source),
} as const

export default [dx3rdFormat, ccfoliaFormat(token, palette), udonariumFormat(token, 'DoubleCross', palette)] as const
