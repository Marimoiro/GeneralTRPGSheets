import type { Sheet } from './contracts.ts'

export const maxSheetFileMiB = 5
export const maxSheetFileBytes = maxSheetFileMiB * 1024 * 1024

const encoder = new TextEncoder()

export function jsonTextBytes(text: string) {
  return encoder.encode(text).length
}

export function sheetJsonSizeBytes(sheet: Sheet) {
  return jsonTextBytes(JSON.stringify(sheet))
}
