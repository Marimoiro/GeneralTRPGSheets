import type { Sheet, SheetRepository } from '@general-trpg-sheets/sheet-kit'
import { browserSheetRepository, listBrowserSheets } from './browserSheetRepository'
import { maxSheetFileMiB } from './sheetFile'

const endpoint = '/__local_sheets'
export const usesFileStorage = import.meta.env.DEV && ['127.0.0.1', 'localhost'].includes(window.location.hostname)
const key = (systemId: string, version: number, id: string) => [systemId, id, version].join('.')

function request(path: string, method = 'GET', sheet?: Sheet) {
  return fetch(endpoint + path, {
    method,
    headers: { 'X-Local-Sheets': '1' },
    body: sheet && JSON.stringify(sheet),
  })
}

async function copyBrowserSheet(path: string, sheet: Sheet) {
  const response = await request(path, 'POST', sheet)
  if (response.status === 413) return false
  if (!response.ok && response.status !== 409) throw new Error('ブラウザのシートを移行できませんでした。')
  return true
}

export function localSheetRepository(systemId: string, version: number, id: string): SheetRepository {
  const browser = browserSheetRepository(systemId, version, id)
  if (!usesFileStorage) return browser
  const path = '/' + key(systemId, version, id)
  return {
    async load() {
      const result = await request(path)
      if (result.ok) return result.json() as Promise<Sheet>
      if (result.status !== 404) throw new Error('シートファイルを読み込めませんでした。')
      const previous = await browser.load().catch(() => null)
      if (!previous) return null
      if (!await copyBrowserSheet(path, previous)) return previous
      const migrated = await request(path)
      if (!migrated.ok) throw new Error('移行したシートを読み込めませんでした。')
      return migrated.json() as Promise<Sheet>
    },
    async save(sheet) {
      const response = await request(path, 'PUT', sheet)
      if (response.status === 413) throw new Error(`シートの JSON は ${maxSheetFileMiB} MiB まで保存できます。`)
      if (!response.ok) throw new Error('シートファイルに保存できませんでした。')
    },
  }
}

export async function listLocalSheets(): ReturnType<typeof listBrowserSheets> {
  if (!usesFileStorage) return listBrowserSheets()
  const response = await request('')
  if (!response.ok) throw new Error('シートファイルの一覧を読み込めませんでした。')
  const records: Awaited<ReturnType<typeof listBrowserSheets>> = await response.json()
  const existing = new Set(records.map(({ id, sheet }) => key(sheet.systemId, sheet.blueprintVersion, id)))
  const previous = await listBrowserSheets().catch(() => [])
  const missing = previous.filter(({ id, sheet }) => !existing.has(key(sheet.systemId, sheet.blueprintVersion, id)))
  if (!missing.length) return records
  const keptInBrowser = (await Promise.all(missing.map(async (record) => {
    const { id, sheet } = record
    return await copyBrowserSheet('/' + key(sheet.systemId, sheet.blueprintVersion, id), sheet) ? [] : [record]
  }))).flat()
  const updated = await request('')
  if (!updated.ok) throw new Error('移行したシートの一覧を読み込めませんでした。')
  return [...await updated.json() as typeof records, ...keptInBrowser]
}
