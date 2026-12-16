import type { Cell, ParameterField, SheetData } from '../core/contracts'

export function readCell(data: SheetData, key: string): Cell {
  const value = data[key]
  return Array.isArray(value) || !Object.hasOwn(data, key) ? null : value
}

export function parameterText(data: SheetData, field: ParameterField) {
  const value = readCell(data, field.key) ?? field.defaultValue
  return value == null || value === '' ? '—' : String(value) + (field.unit ?? '')
}
