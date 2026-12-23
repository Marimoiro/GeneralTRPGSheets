import { existsSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'
import type { Blueprint, Sheet } from '../common/core/contracts.ts'
import { createValidator } from '../common/core/validation.ts'

const validators = new Map<string, ReturnType<typeof createValidator>>()

export function validateSystemSheet(systemId: string, version: number, input: unknown): input is Sheet {
  if (!/^[a-z0-9-]+$/.test(systemId) || !input || typeof input !== 'object' || Array.isArray(input)) return false
  const sheet = input as Sheet
  if (sheet.systemId !== systemId || sheet.blueprintVersion !== version) return false

  const key = `${systemId}:${version}`
  let validate = validators.get(key)
  if (!validate) {
    const location = new URL(`./${systemId}/`, import.meta.url)
    try {
      const metadata: Pick<Blueprint, 'id' | 'version'> = JSON.parse(readFileSync(new URL('system.json', location), 'utf8'))
      if (metadata.id !== systemId || metadata.version !== version) return false
      const yaml = new URL('schema.yml', location)
      const schema = existsSync(yaml)
        ? parse(readFileSync(yaml, 'utf8'))
        : JSON.parse(readFileSync(new URL('schema.json', location), 'utf8'))
      validate = createValidator({ ...metadata, schema })
      validators.set(key, validate)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
      throw error
    }
  }
  return validate(sheet).length === 0
}
