import type { Sheet, SheetRepository } from '@general-trpg-sheets/sheet-kit'
import { maxSheetFileBytes, maxSheetFileMiB, sheetJsonSizeBytes } from '@general-trpg-sheets/sheet-kit/size'
import { serializeSheetFile } from './sheetFile'

const database = 'GeneralTRPGSheets.local'
const store = 'sheets'
const legacyDraftId = 'legacy-draft'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(store)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export function browserSheetRepository(systemId: string, version: number, sheetId: string): SheetRepository {
  const key: IDBValidKey = [systemId, sheetId, version]
  async function transact<T>(mode: IDBTransactionMode, run: (data: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await openDB()
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode)
        const request = run(tx.objectStore(store))
        tx.oncomplete = () => resolve(request.result)
        tx.onabort = () => reject(tx.error ?? request.error ?? new Error('ブラウザ保存が中断されました。'))
        tx.onerror = () => reject(tx.error ?? request.error)
      })
    } finally {
      db.close()
    }
  }
  return {
    async load() {
      const saved = await transact<Sheet | undefined>('readonly', data => data.get(key))
      if (saved !== undefined) return saved

      // Preserve saves made by the earlier DX3rd branch until the next explicit save.
      const legacy = localStorage.getItem(JSON.stringify(['GeneralTRPGSheets.sheet', systemId, sheetId, version]))
      if (legacy !== null) return JSON.parse(legacy) as Sheet

      // The first demo used one draft per system, not per character.
      return sheetId === legacyDraftId
        ? (await transact<Sheet | undefined>('readonly', data => data.get([systemId, version]))) ?? null
        : null
    },
    async save(sheet) {
      if (sheet.systemId !== systemId || sheet.blueprintVersion !== version) {
        throw new Error('保存先とシートのシステムまたは版が一致しません。')
      }
      const plain = JSON.parse(serializeSheetFile(sheet))
      if (sheetJsonSizeBytes(plain) > maxSheetFileBytes) throw new Error(`シートの JSON は ${maxSheetFileMiB} MiB まで保存できます。`)
      await transact('readwrite', data => data.put(plain, key))
    },
  }
}

export async function listBrowserSheets(): Promise<{ id: string; sheet: Sheet }[]> {
  const db = await openDB()
  try {
    const records = await new Promise<{ id: string; sheet: Sheet }[]>((resolve, reject) => {
      const results: { id: string; sheet: Sheet }[] = []
      const transaction = db.transaction(store, 'readonly')
      const request = transaction.objectStore(store).openCursor()
      transaction.oncomplete = () => resolve(results)
      transaction.onabort = () => reject(transaction.error ?? request.error)
      request.onsuccess = () => {
        const cursor = request.result
        if (!cursor) return
        const key = cursor.key
        if (Array.isArray(key) && key.length === 3 && typeof key[1] === 'string') {
          results.push({ id: key[1], sheet: cursor.value as Sheet })
        } else if (Array.isArray(key) && key.length === 2 && typeof key[0] === 'string' && typeof key[1] === 'number') {
          results.push({ id: legacyDraftId, sheet: cursor.value as Sheet })
        }
        cursor.continue()
      }
    })
    const recordKey = ({ id, sheet }: { id: string; sheet: Sheet }) => JSON.stringify([sheet.systemId, id, sheet.blueprintVersion])
    const byKey = new Map(records.map(record => [recordKey(record), record]))
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index)
      if (!key?.startsWith('["GeneralTRPGSheets.sheet",')) continue
      try {
        const [, systemId, id, version] = JSON.parse(key)
        const sheet: Sheet = JSON.parse(localStorage.getItem(key) ?? 'null')
        if (typeof id !== 'string' || sheet?.systemId !== systemId || sheet.blueprintVersion !== version) continue
        const record = { id, sheet }
        if (!byKey.has(recordKey(record))) byKey.set(recordKey(record), record)
      } catch { /* Ignore malformed entries from older versions. */ }
    }
    return [...byKey.values()]
  } finally {
    db.close()
  }
}
