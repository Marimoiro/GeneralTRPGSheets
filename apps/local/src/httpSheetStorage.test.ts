import { describe, expect, it, vi } from 'vitest'
import { createHttpSheetStorage } from '@general-trpg-sheets/sheet-kit'

const target = { systemId: 'dx3rd', version: 1, id: 'sheet-1' }
const sheet = { systemId: 'dx3rd', blueprintVersion: 1, data: { name: 'テスト' } }
const path = '/api/sheets/dx3rd/1/sheet-1'

describe('HTTP シート保存', () => {
  it('一覧とシートを取得し、同じURLに保存する', async () => {
    const records = [{ id: target.id, sheet }]
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(records))
      .mockResolvedValueOnce(Response.json(sheet))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    const storage = createHttpSheetStorage('/api/sheets/', request)

    await expect(storage.list()).resolves.toEqual(records)
    await expect(storage.load(target)).resolves.toEqual(sheet)
    await expect(storage.save(target, sheet)).resolves.toBeUndefined()
    expect(request).toHaveBeenNthCalledWith(1, '/api/sheets', expect.objectContaining({ credentials: 'same-origin' }))
    expect(request).toHaveBeenNthCalledWith(2, path, expect.objectContaining({ cache: 'no-store' }))
    expect(request).toHaveBeenNthCalledWith(3, path, expect.objectContaining({ method: 'PUT', body: JSON.stringify(sheet) }))
  })

  it('404 を未保存として扱い、403 はエラーとして返す', async () => {
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
    const storage = createHttpSheetStorage(undefined, request)
    await expect(storage.load(target)).resolves.toBeNull()
    await expect(storage.load(target)).rejects.toThrow('HTTP 403')
  })
})
