import type { SheetData, TableRow } from '../../common/core/contracts'

const fixedEffects = [
  {
    key: 'warding', names: ['ワーディング'],
    row: { name: 'ワーディング', level: 1, timing: 'オート', difficulty: '自動成功', skill: '―',
      target: 'シーン', range: '視界', cost: '0', restriction: '―',
      detail: 'シーン内の非オーヴァードをエキストラとして扱う。' },
  },
  {
    key: 'resurrect', names: ['リザレクト', 'リザレクション'],
    row: { name: 'リザレクト', level: 1, timing: 'オート', difficulty: '自動成功', skill: '―',
      target: '自身', range: '至近', cost: '効果参照', restriction: '―', attackEffect: 'LvD',
      detail: 'Lv個のダイスの合計だけHPを回復し、同じ値だけ侵蝕値を上げる。' },
  },
] as const

const concentrate = {
  name: 'コンセントレイト', level: 2, timing: 'メジャー', skill: 'シンドローム', difficulty: '―',
  target: '―', range: '―', cost: '2', restriction: '―', critical: '-Lv',
  detail: 'C値をLv分下げる。下限は7。名称には取得したシンドロームを追記できる。',
} satisfies TableRow

function effectName(row: TableRow) {
  return typeof row.name === 'string' ? row.name.normalize('NFKC').trim().replace(/^[《〈]|[》〉]$/gu, '').trim() : ''
}

export function ensureEffectIds(data: SheetData) {
  if (!Array.isArray(data.effects)) return
  const used = new Set<string>()
  for (const effect of data.effects) {
    if (typeof effect.effectId !== 'string' || !effect.effectId || used.has(effect.effectId)) {
      effect.effectId = crypto.randomUUID()
    }
    used.add(effect.effectId)
  }
}

export function initializeEffects(data: SheetData, { includeConcentrate = false } = {}) {
  if (!Array.isArray(data.effects)) return
  const remaining = [...data.effects]
  const pinned = fixedEffects.map(({ key, names, row }) => {
    const identified = remaining.findIndex(effect => effect.fixedEffect === key)
    const index = identified >= 0 ? identified : remaining.findIndex(effect =>
      names.some(name => name === effectName(effect)),
    )
    const existing = index >= 0 ? remaining.splice(index, 1)[0] : undefined
    return { ...row, ...existing, fixedEffect: key }
  })
  if (includeConcentrate) {
    const index = remaining.findIndex(effect => /^コンセントレイト(?:$|\s*:)/u.test(effectName(effect)))
    const existing = index >= 0 ? remaining.splice(index, 1)[0] : undefined
    remaining.unshift(existing ?? { ...concentrate })
  }
  data.effects = [...pinned, ...remaining]
  ensureEffectIds(data)
}
