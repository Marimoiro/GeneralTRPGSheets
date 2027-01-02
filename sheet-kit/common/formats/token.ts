import type { Sheet, SheetData } from '../core/contracts'

type Status = { label: string; value: number; max: number }
type Parameter = { label: string; value: string }

export type TokenBuilder = (data: SheetData) => {
  statuses: Status[]
  params: Parameter[]
  commands: string[]
  initiative: number | null
}

export function numberOf(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function status(label: string, value: number | null, max: number | null): Status[] {
  return value === null && max === null ? [] : [{ label, value: value ?? max ?? 0, max: max ?? 0 }]
}

export function parameter(label: string, value: number | null): Parameter[] {
  return value === null ? [] : [{ label, value: String(value) }]
}

export function oneLine(value: unknown) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

export function tokenData(sheet: Sheet, build: TokenBuilder) {
  const name = oneLine(sheet.data.name) || oneLine(sheet.profile?.title) || 'キャラクター'
  return { name, ...build(sheet.data) }
}
