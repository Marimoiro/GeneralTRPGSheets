const key = 'GeneralTRPGSheets.recent'
interface SheetReference { systemId: string; id: string }

export function recentSheets(): SheetReference[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(data) ? data.filter(item => typeof item?.systemId === 'string' && typeof item.id === 'string') : []
  } catch { return [] }
}

export function rememberSheet(systemId: string, id: string) {
  const previous = recentSheets().filter(sheet => sheet.systemId !== systemId || sheet.id !== id)
  try { localStorage.setItem(key, JSON.stringify([{ systemId, id }, ...previous].slice(0, 5))) }
  catch { /* History is optional. */ }
}
