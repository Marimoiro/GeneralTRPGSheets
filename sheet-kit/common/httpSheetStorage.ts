import type { Sheet } from './core/contracts'
import { jsonTextBytes, maxSheetFileBytes, maxSheetFileMiB } from './core/sheet-size'
import type { SheetRecord, SheetStorage, SheetTarget } from './runtime'

export class SheetSaveConflictError extends Error {
  constructor(hasRevision = true) {
    const reason = hasRevision ? '保存先のシートが更新されています。' : '保存に必要なシートのバージョンを確認できませんでした。'
    super(reason + '編集中の内容をJSONに書き出してから、シートを開き直してください。')
  }
}

export function createHttpSheetStorage(
  baseUrl = '/api/sheets',
  request: typeof fetch = (input, init) => fetch(input, init),
): SheetStorage {
  const collection = baseUrl.replace(/\/+$/, '')
  const revisions = new Map<string, string>()
  const revisionHeader = 'X-Sheet-Revision'

  function item(target: SheetTarget) {
    return collection + '/' + [target.systemId, target.version, target.id].map(encodeURIComponent).join('/')
  }

  function requireSuccess(response: Response) {
    if (!response.ok) throw new Error(`シートAPIのリクエストに失敗しました (HTTP ${response.status})。`)
  }

  return {
    label: 'サーバー',
    async list() {
      const response = await request(collection, { cache: 'no-store', credentials: 'same-origin' })
      requireSuccess(response)
      return response.json() as Promise<SheetRecord[]>
    },
    async load(target) {
      const path = item(target)
      const response = await request(path, { cache: 'no-store', credentials: 'same-origin' })
      if (response.status === 404) {
        revisions.delete(path)
        return null
      }
      requireSuccess(response)
      const sheet = await response.json() as Sheet
      const revision = response.headers.get(revisionHeader)
      if (revision) revisions.set(path, revision)
      else revisions.delete(path)
      return sheet
    },
    async save(target, sheet) {
      if (target.systemId !== sheet.systemId || target.version !== sheet.blueprintVersion) {
        throw new Error('保存先とシートのシステムまたは版が一致しません。')
      }
      const body = JSON.stringify(sheet)
      const sizeError = `シートの JSON は画像込みで ${maxSheetFileMiB} MiB まで保存できます。`
      if (jsonTextBytes(body) > maxSheetFileBytes) throw new Error(sizeError)
      const path = item(target)
      const headers = new Headers({ 'Content-Type': 'application/json' })
      const revision = revisions.get(path)
      if (revision) headers.set(revisionHeader, revision)
      const response = await request(path, {
        method: 'PUT',
        credentials: 'same-origin',
        headers,
        body,
      })
      if (response.status === 409) throw new SheetSaveConflictError(Boolean(revision))
      if (response.status === 413) throw new Error(sizeError)
      requireSuccess(response)
      const savedRevision = response.headers.get(revisionHeader)
      if (savedRevision) revisions.set(path, savedRevision)
    },
  }
}
