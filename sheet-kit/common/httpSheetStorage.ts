import type { Sheet } from './core/contracts'
import type { SheetRecord, SheetStorage, SheetTarget } from './runtime'

export function createHttpSheetStorage(
  baseUrl = '/api/sheets',
  request: typeof fetch = (input, init) => fetch(input, init),
): SheetStorage {
  const collection = baseUrl.replace(/\/+$/, '')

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
      const response = await request(item(target), { cache: 'no-store', credentials: 'same-origin' })
      if (response.status === 404) return null
      requireSuccess(response)
      return response.json() as Promise<Sheet>
    },
    async save(target, sheet) {
      if (target.systemId !== sheet.systemId || target.version !== sheet.blueprintVersion) {
        throw new Error('保存先とシートのシステムまたは版が一致しません。')
      }
      const response = await request(item(target), {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sheet),
      })
      requireSuccess(response)
    },
  }
}
