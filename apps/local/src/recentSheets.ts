import { shallowRef } from 'vue'

const key = 'GeneralTRPGSheets.recent'
const editedKey = 'GeneralTRPGSheets.recentEdits'
interface SheetReference { systemId: string; id: string }

export function recentSheets(): SheetReference[] {
  return readHistory(key)
}

function readHistory(storageKey: string): SheetReference[] {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(data) ? data.filter(item => typeof item?.systemId === 'string' && typeof item.id === 'string') : []
  } catch { return [] }
}

export const recentlyEditedSheets = shallowRef(readHistory(editedKey))

export function forgetSheet(systemId: string, id: string) {
  const keep = (sheet: SheetReference) => sheet.systemId !== systemId || sheet.id !== id
  recentlyEditedSheets.value = recentlyEditedSheets.value.filter(keep)
  try {
    localStorage.setItem(editedKey, JSON.stringify(recentlyEditedSheets.value))
    localStorage.setItem(key, JSON.stringify(recentSheets().filter(keep)))
  } catch { /* History is optional. */ }
}

export function rememberSheetEdit(systemId: string, id: string) {
  const previous = recentlyEditedSheets.value.filter(sheet => sheet.systemId !== systemId || sheet.id !== id)
  recentlyEditedSheets.value = [{ systemId, id }, ...previous].slice(0, 5)
  try { localStorage.setItem(editedKey, JSON.stringify(recentlyEditedSheets.value)) }
  catch { /* Keep the current tab's history. */ }
}

export function rememberSheet(systemId: string, id: string) {
  const previous = recentSheets().filter(sheet => sheet.systemId !== systemId || sheet.id !== id)
  try { localStorage.setItem(key, JSON.stringify([{ systemId, id }, ...previous].slice(0, 5))) }
  catch { /* History is optional. */ }
}
