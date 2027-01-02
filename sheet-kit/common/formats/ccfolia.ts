import { Ajv } from 'ajv'
import schema from './ccfolia.schema.json'
import type { Sheet } from '../core/contracts'
import { tokenData, type Palette, type TokenBuilder } from './token'

const validate = new Ajv({ ownProperties: true, strictNumbers: true }).compile(schema)

export function assertCcfoliaToken(token: unknown) {
  if (validate(token)) return
  const error = validate.errors?.[0]
  const field = error?.params.missingProperty ?? error?.params.additionalProperty
  const path = (error?.instancePath ?? '') + (field ? '/' + field : '')
  throw new Error(`ココフォリア駒の出力形式に誤りがあります（${path || '/'}）。`)
}

export function ccfoliaFormat(build: TokenBuilder, palette?: Palette) {
  return {
    id: 'ccfolia', label: 'ココフォリア駒', suffix: 'クリップボード',
    exportAction: 'コピー',
    exportNote: 'コピーしたデータをココフォリアの盤面に貼り付けます。立ち絵はココフォリア側で設定できます。',
    serialize(sheet: Sheet) {
      const base = tokenData(sheet, build)
      const { name, statuses, initiative } = base
      const expanded = palette?.(sheet, base)
      const params = expanded?.params ?? base.params
      const commands = expanded?.commands ?? base.commands
      const token = { kind: 'character', data: {
        name, status: statuses, params, commands: commands.join('\n'),
        ...(initiative === null ? {} : { initiative }),
      } }
      assertCcfoliaToken(token)
      return JSON.stringify(token)
    },
  } as const
}
