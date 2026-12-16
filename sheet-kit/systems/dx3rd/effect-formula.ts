import type { TableRow } from '../../common/core/contracts'
import { effectType } from './effects'

function canCombine(effect: TableRow) {
  return effectType(effect) !== 'イージー'
}

interface Amount {
  fixed: number
  d: number
  dx: number
}

function amount(fixed = 0, d = 0, dx = 0): Amount {
  return { fixed, d, dx }
}

function add(left: Amount, right: Amount, sign = 1): Amount {
  return amount(left.fixed + right.fixed * sign, left.d + right.d * sign, left.dx + right.dx * sign)
}

function scale(value: Amount, factor: number): Amount {
  return amount(value.fixed * factor, value.d * factor, value.dx * factor)
}

function scalar(value: Amount) {
  return value.d === 0 && value.dx === 0
}

export function parseEffectFormula(source: string, level: number): Amount | null {
  const text = source.normalize('NFKC').toLowerCase().replace(/\s+/g, '').replace(/(?<!d)x|[×·・]/g, '*')
  if (!text) return amount()

  const tokens = text.match(/lv|dx|d|\d+(?:\.\d*)?|\.\d+|[+*/()-]/g) ?? []
  if (tokens.join('') !== text || tokens.length > 256) return null
  let position = 0
  const peek = () => tokens[position]
  const take = () => tokens[position++]

  function sum(): Amount {
    let result = product()
    while (peek() === '+' || peek() === '-') {
      const sign = take() === '-' ? -1 : 1
      result = add(result, product(), sign)
    }
    return result
  }

  function product(): Amount {
    let result = factor()
    while (peek() === '*' || peek() === '/') {
      const operator = take()
      const next = factor()
      if (operator === '/') {
        if (!scalar(next) || next.fixed === 0) throw new Error('Invalid divisor')
        result = scale(result, 1 / next.fixed)
      } else if (scalar(next)) {
        result = scale(result, next.fixed)
      } else if (scalar(result)) {
        result = scale(next, result.fixed)
      } else {
        throw new Error('Cannot multiply dice terms')
      }
    }
    return result
  }

  function factor(): Amount {
    const token = take()
    if (token === '+' || token === '-') return scale(factor(), token === '-' ? -1 : 1)
    if (token === 'd' || token === 'dx') return token === 'd' ? amount(0, 1) : amount(0, 0, 1)

    let result: Amount
    if (token === '(') {
      result = sum()
      if (take() !== ')') throw new Error('Expected closing parenthesis')
    } else if (token === 'lv') {
      result = amount(level)
    } else if (token && /^\d|^\./.test(token)) {
      result = amount(Number(token))
    } else {
      throw new Error('Expected a value')
    }

    if (scalar(result) && (peek() === 'd' || peek() === 'dx')) {
      return take() === 'd' ? amount(0, result.fixed) : amount(0, 0, result.fixed)
    }
    return result
  }

  try {
    const result = sum()
    return position === tokens.length && Object.values(result).every(Number.isFinite) ? result : null
  } catch {
    return null
  }
}

function sumEffectAmounts(effects: readonly TableRow[], levelAdjustment = 0) {
  let critical = 0
  let attack = amount()
  let check = amount()
  let incomplete = false
  for (const effect of effects) {
    const level = (typeof effect.level === 'number' ? effect.level : 0) + levelAdjustment
    const criticalEffect = parseEffectFormula(String(effect.critical ?? ''), level)
    if (criticalEffect && scalar(criticalEffect)) critical += criticalEffect.fixed
    else incomplete = true
    const attackEffect = parseEffectFormula(String(effect.attackEffect ?? ''), level)
    const checkEffect = parseEffectFormula(String(effect.checkEffect ?? ''), level)
    if (attackEffect) attack = add(attack, attackEffect)
    if (checkEffect) check = add(check, checkEffect)
    incomplete ||= attackEffect === null || checkEffect === null
  }
  return { critical: Number(critical.toPrecision(12)), attack, check, incomplete }
}

export function effectTotals(effects: readonly TableRow[]) {
  const { critical, attack, check, incomplete } = sumEffectAmounts(effects.filter(canCombine))
  return { critical, attack: formatAmount(attack), check: formatAmount(check), incomplete }
}

export function automaticComboValues(candidates: readonly TableRow[], levelAdjustment = 0): TableRow {
  const effects = candidates.filter(canCombine)
  if (!effects.length) return {}
  const { critical, attack, check } = sumEffectAmounts(effects, levelAdjustment)
  return {
    critical: 10 + critical,
    attack: formatAmount(attack),
    dice: check.dx,
    checkDice: check.d,
    modifier: check.fixed,
    timing: sharedEffectValue(effects, 'timing', value => value.replace(/(?:アクション|プロセス)$/u, '')),
    difficulty: sharedEffectValue(effects, 'difficulty'),
    skill: commonSkill(effects),
    target: narrower(effects, 'target', value => targetRanks.get(value)),
    range: narrower(effects, 'range', rangeRank),
  }
}

function formatAmount(value: Amount) {
  const terms = [[value.dx, 'DX'], [value.d, 'D'], [value.fixed, '']] as const
  return terms.filter(([coefficient]) => coefficient !== 0)
    .map(([coefficient, suffix], index) =>
      (index > 0 && coefficient > 0 ? '+' : '') + Number(coefficient.toPrecision(12)) + suffix,
    ).join('') || '0'
}

export function formatCombination(effects: readonly TableRow[]) {
  return effects.flatMap(effect => {
    const name = typeof effect.name === 'string' ? effect.name.trim() : ''
    return canCombine(effect) && name && !/[《》]/.test(name) ? [`《${name}》`] : []
  }).join(' + ')
}

export function combinationEffects(text: string, effects: readonly TableRow[]) {
  const remaining = new Set(effects.filter(canCombine))
  const matched: TableRow[] = []
  for (const [, name] of text.matchAll(/《([^《》]+)》/g)) {
    const effect = effects.find(row => remaining.has(row) && typeof row.name === 'string'
      && row.name.trim() === name.trim())
    if (!effect) continue
    remaining.delete(effect)
    matched.push(effect)
  }
  return matched
}
function effectValues(effects: readonly TableRow[], key: string) {
  return effects.flatMap(effect => {
    const value = effect[key]
    const label = typeof value === 'string' ? value.trim() : ''
    return label && !/^[-―—–－]+$/.test(label) ? [label] : []
  })
}

function sharedEffectValue(effects: readonly TableRow[], key: string, normalize = (value: string) => value) {
  const [first, ...other] = effectValues(effects, key)
  return first && other.every(value => normalize(value) === normalize(first)) ? first : null
}

function commonSkill(effects: readonly TableRow[]) {
  const groups = effectValues(effects, 'skill').flatMap(value => {
    const normalized = value.normalize('NFKC').replace(/[〈《＜]/g, '<').replace(/[〉》＞]/g, '>')
    const bracketed = [...normalized.matchAll(/<([^<>]+)>/g)].map(([, name]) => name)
    const entries = (bracketed.length ? bracketed : normalized.split(/[、,／/・]/)).map(name => name.trim())
    const names = entries.filter(name => name && name !== 'シンドローム' && name !== '効果参照')
    return names.length ? [{ value: names.length === entries.length ? value : null, names: new Set(names) }] : []
  })
  if (!groups.length) return null

  const common = [...groups[0].names].filter(name => groups.every(group => group.names.has(name)))
  if (!common.length) return null
  return groups.find(group => group.value && group.names.size === common.length)?.value
    ?? common.map(name => `〈${name}〉`).join('')
}

const targetRanks = new Map(['自身', '単体', '範囲', '範囲(選択)', 'シーン', 'シーン(選択)']
  .map((name, index) => [name, index]))

function rangeRank(value: string) {
  if (value === '至近') return 0
  if (value === '視界') return Infinity
  const distance = value.match(/^(\d+(?:\.\d+)?)m$/i)
  return distance ? Number(distance[1]) : undefined
}

function narrower(effects: readonly TableRow[], key: 'target' | 'range', rank: (value: string) => number | undefined) {
  const candidates = effectValues(effects, key).map(value => {
    const marked = /[*＊]+$/.test(value)
    const label = value.replace(/[*＊]+$/, '').trim()
    return { marked, label, normalized: label.normalize('NFKC').replace(/\s+/g, '') }
  }).filter(candidate => candidate.label)
  const prioritized = candidates.filter(candidate => candidate.marked)
  const eligible = prioritized.length ? prioritized : candidates
  if (!eligible.length) return null
  if (eligible.every(candidate => candidate.normalized === eligible[0].normalized)) return eligible[0].label

  const comparable = eligible.flatMap(candidate => {
    const order = rank(candidate.normalized)
    return order === undefined ? [] : [{ ...candidate, order }]
  })
  return comparable.sort((a, b) => a.order - b.order)[0]?.label ?? null
}