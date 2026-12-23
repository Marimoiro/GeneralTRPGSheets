import { Ajv } from 'ajv'
import type { Blueprint, Sheet } from './contracts'

const ajv = new Ajv({ allErrors: true, ownProperties: true })
export function createValidator(blueprint: Pick<Blueprint, 'id' | 'version' | 'schema'>) {
  const validate = ajv.compile(blueprint.schema)
  return (sheet: Sheet): string[] => {
    if (sheet.systemId !== blueprint.id || sheet.blueprintVersion !== blueprint.version) {
      return ['システムまたは Blueprint のバージョンが一致しません。']
    }
    return validate(sheet.data) ? [] : (validate.errors ?? []).map(e => `${e.instancePath || '/'}: ${e.message ?? '不正な値'}`)
  }
}
