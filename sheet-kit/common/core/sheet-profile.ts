import type { SheetProfile } from './contracts.js'

export const sheetProfileFieldLimit = 120

export function parseSheetProfile(value: unknown): SheetProfile | null | undefined {
  if (value === undefined) return undefined
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const fields = value as Record<string, unknown>
  const profile: SheetProfile = {}
  for (const key of ['title', 'playerName'] as const) {
    const field = fields[key]
    if (field === undefined) continue
    if (typeof field !== 'string' || field.length > sheetProfileFieldLimit || /[\u0000-\u001f\u007f]/.test(field)) return null
    if (field.trim()) profile[key] = field.trim()
  }
  return Object.keys(profile).length ? profile : undefined
}
