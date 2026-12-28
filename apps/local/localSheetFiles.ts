import { randomUUID } from 'node:crypto'
import { link, mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { maxSheetFileBytes } from './sheetFileLimits'

const apiPath = '/__local_sheets'
const sheetKey = /^([a-z0-9-]{1,96})\.([a-z0-9-]{1,96})\.(\d{1,10})$/

export function localSheetFiles(directory: string): Plugin {
  return {
    name: 'local-sheet-files',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = request.url?.split('?')[0] ?? ''
        if (path !== apiPath && !path.startsWith(apiPath + '/')) return next()

        function send(status: number, value?: unknown) {
          response.statusCode = status
          response.setHeader('Cache-Control', 'no-store')
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.end(value === undefined ? undefined : JSON.stringify(value))
        }

        const host = request.headers.host ?? ''
        const origin = request.headers.origin
        if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) ||
          (origin && origin !== 'http://' + host) || request.headers['x-local-sheets'] !== '1') {
          return send(403)
        }

        try {
          await mkdir(directory, { recursive: true })
          if (path === apiPath && request.method === 'GET') {
            const files = await readdir(directory, { withFileTypes: true })
            const records = await Promise.all(files.filter(file => file.isFile() &&
              file.name.endsWith('.json') && sheetKey.test(file.name.slice(0, -5))).map(async file => ({
              id: file.name.split('.')[1],
              sheet: JSON.parse(await readFile(join(directory, file.name), 'utf8')),
            })))
            return send(200, records)
          }

          const key = sheetKey.exec(path.slice(apiPath.length + 1))
          if (!key) return send(404)
          const [, systemId, id, version] = key
          const file = join(directory, `${systemId}.${id}.${version}.json`)
          if (request.method === 'GET') return send(200, JSON.parse(await readFile(file, 'utf8')))
          if (request.method !== 'PUT' && request.method !== 'POST') return send(405)

          const chunks: Buffer[] = []
          let bytes = 0
          for await (const chunk of request.iterator({ destroyOnReturn: false })) {
            bytes += chunk.length
            if (bytes > maxSheetFileBytes) {
              request.resume()
              return send(413)
            }
            chunks.push(chunk)
          }
          let sheet
          try { sheet = JSON.parse(Buffer.concat(chunks).toString('utf8')) }
          catch { return send(400) }
          if (sheet?.systemId !== systemId || sheet.blueprintVersion !== Number(version) ||
            !sheet.data || typeof sheet.data !== 'object' || Array.isArray(sheet.data)) return send(400)

          const compact = JSON.stringify(sheet)
          if (Buffer.byteLength(compact) > maxSheetFileBytes) return send(413)
          const formatted = JSON.stringify(sheet, null, 2) + '\n'
          const temporary = join(directory, `${randomUUID()}.tmp`)
          try {
            await writeFile(temporary, Buffer.byteLength(formatted) <= maxSheetFileBytes ? formatted : compact, { flag: 'wx' })
            if (request.method === 'POST') await link(temporary, file)
            else await rename(temporary, file)
          } finally {
            await unlink(temporary).catch(() => undefined)
          }
          return send(204)
        } catch (error) {
          const code = (error as NodeJS.ErrnoException).code
          if (code === 'ENOENT') return send(404)
          if (code === 'EEXIST' && request.method === 'POST') return send(409)
          server.config.logger.error(String(error))
          return send(500)
        }
      })
    },
  }
}
