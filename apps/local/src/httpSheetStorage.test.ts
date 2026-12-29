import { describe, expect, it, vi } from 'vitest'
import { createHttpSheetStorage, SheetSaveConflictError } from '@general-trpg-sheets/sheet-kit'
import { jsonTextBytes, maxSheetFileBytes } from '@general-trpg-sheets/sheet-kit/size'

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

  it('UTF-8 の JSON が上限を1バイト超えたら送信しない', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }))
    const storage = createHttpSheetStorage(undefined, request)
    const record = { ...sheet, data: { ...sheet.data, notes: 'あ' } }
    record.data.notes += 'a'.repeat(maxSheetFileBytes - jsonTextBytes(JSON.stringify(record)))

    await expect(storage.save(target, record)).resolves.toBeUndefined()
    record.data.notes += 'a'
    await expect(storage.save(target, record)).rejects.toThrow(/5 MiB/)
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('サーバーの 413 をサイズ制限として表示する', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 413 }))
    await expect(createHttpSheetStorage(undefined, request).save(target, sheet)).rejects.toThrow(/5 MiB/)
  })

  it('更新番号のない保存が409になったらシートの開き直しを案内する', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 409 }))
    const storage = createHttpSheetStorage(undefined, request)

    await expect(storage.save(target, sheet)).rejects.toThrow('保存に必要なシートのバージョンを確認できませんでした。')
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('読み込んだ更新番号で保存し、競合時は再試行で上書きしない', async () => {
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(sheet, { headers: { 'X-Sheet-Revision': '4' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204, headers: { 'X-Sheet-Revision': '5' } }))
      .mockResolvedValueOnce(new Response(null, { status: 409, headers: { 'X-Sheet-Revision': '6' } }))
      .mockResolvedValueOnce(new Response(null, { status: 409 }))
    const storage = createHttpSheetStorage(undefined, request)
    await storage.load(target)
    await storage.save(target, sheet)
    await expect(storage.save(target, sheet)).rejects.toBeInstanceOf(SheetSaveConflictError)
    await expect(storage.save(target, sheet)).rejects.toBeInstanceOf(SheetSaveConflictError)
    expect(request.mock.calls.slice(1).map(([, options]) => new Headers(options?.headers).get('X-Sheet-Revision')))
      .toEqual(['4', '5', '5'])
  })
})
