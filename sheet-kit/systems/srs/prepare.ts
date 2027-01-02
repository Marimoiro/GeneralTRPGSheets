import type { SheetData } from '../../common/core/contracts'

// 旧ひな形の単独欄を、既存の行と詳細を残したまま表に統合する。
export default function prepare(data: SheetData) {
  for (const [field, table] of [['quest', 'goals'], ['connection', 'connections']]) {
    const previous = data[field]
    if (typeof previous !== 'string') continue
    const name = previous.trim()
    const rows = Array.isArray(data[table]) ? data[table] : []
    if (name && !rows.some(row => String(row.name ?? '').trim() === name)) {
      data[table] = [{ name }, ...rows]
    }
    delete data[field]
  }
}
