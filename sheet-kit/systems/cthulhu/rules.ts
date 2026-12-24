import type { Cell, SheetData, TableRow } from '../../common/core/contracts'

export type CocEdition = 6 | 7

export function cocEdition(systemId: string): CocEdition | undefined {
  if (systemId === 'coc6') return 6
  if (systemId === 'coc7') return 7
}

export const abilities = [
  { key: 'str', name: '筋力' }, { key: 'con', name: '体力' },
  { key: 'siz', name: '体格' }, { key: 'dex', name: '敏捷性' },
  { key: 'app', name: '外見' }, { key: 'int', name: '知性' },
  { key: 'pow', name: '精神力' }, { key: 'edu', name: '教育' },
] as const

type Ability = (typeof abilities)[number]['key']

export function occupationFormulas(edition: CocEdition) {
  const multiplier = edition === 6 ? 10 : 2
  return abilities.map(({ key }) => ({
    key,
    name: key === 'edu' ? `EDU×${multiplier * 2}` : `EDU×${multiplier}＋${key.toUpperCase()}×${multiplier}`,
    multiplier,
  })).sort((left, right) => Number(right.key === 'edu') - Number(left.key === 'edu'))
}

export const skillPointFields = [
  { key: 'occupation', name: '職業' }, { key: 'interest', name: '興味' },
  { key: 'growth', name: '成長' }, { key: 'adjustment', name: 'その他' },
] as const

export function numberOf(value: SheetData[string]): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function calculate(inputs: (number | null)[], formula: (...numbers: number[]) => number): number | null {
  return inputs.every(value => value !== null) ? formula(...inputs) : null
}

export function rollAbility(edition: CocEdition, ability: Ability | 'luck', rollDie = () => 1 + Math.floor(Math.random() * 6)) {
  const lowerRoll = ability === 'siz' || ability === 'int' || (edition === 7 && ability === 'edu')
  const offset = lowerRoll ? 6 : ability === 'edu' ? 3 : 0
  const sum = Array.from({ length: lowerRoll ? 2 : 3 }, rollDie).reduce((total, value) => total + value, offset)
  return edition === 7 ? sum * 5 : sum
}

export function thresholds(value: number | null) {
  return value === null ? [null, null] : [Math.floor(value / 2), Math.floor(value / 5)]
}

export function skillBudgets(edition: CocEdition, data: SheetData) {
  const edu = numberOf(data.edu)
  const int = numberOf(data.int)
  const options = occupationFormulas(edition)
  const formula = options.find(({ key }) => key === data.occupationFormula) ?? options[0]
  const occupation = calculate([edu, numberOf(data[formula.key])], (education, stat) => (education + stat) * formula.multiplier)
  const interest = calculate([int], value => value * (edition === 6 ? 10 : 2))
  return { occupation, interest, occupationFormula: formula.name, interestFormula: edition === 6 ? 'INT×10' : 'INT×2' }
}

export function skillBase(edition: CocEdition, row: TableRow, data: SheetData) {
  if (row.id === 'dodge') return calculate([numberOf(data.dex)], value => edition === 6 ? value * 2 : Math.floor(value / 2))
  if (row.id === 'own-language') return calculate([numberOf(data.edu)], value => edition === 6 ? value * 5 : value)
  return numberOf(row.base)
}

export function skillValue(edition: CocEdition, row: TableRow, data: SheetData) {
  return calculate([skillBase(edition, row, data)], base =>
    skillPointFields.reduce((total, { key }) => total + (numberOf(row[key]) ?? 0), base))
}

type DerivedStat = { key: string; label: string; value: Cell; base?: number | null; adjustment?: 'hpAdjustment' | 'mpAdjustment' }

export function derivedStats(edition: CocEdition, data: SheetData): DerivedStat[] {
  const { str, con, siz, dex, int, pow, edu, age } = data
  const hpBase = calculate([numberOf(con), numberOf(siz)], (body, size) =>
    edition === 6 ? Math.ceil((body + size) / 2) : Math.floor((body + size) / 10))
  const mpBase = calculate([numberOf(pow)], power => edition === 6 ? power : Math.floor(power / 5))
  const adjusted = (base: number | null, adjustment: SheetData[string]) =>
    base === null ? null : base + (numberOf(adjustment) ?? 0)
  const startingSan = calculate([numberOf(pow)], power => edition === 6 ? power * 5 : power)
  const skills = Array.isArray(data.skills) ? data.skills : []
  const mythos = skills.find(row => row.id === 'mythos')
  const maxSan = Math.max(0, 99 - (mythos ? skillValue(edition, mythos, data) ?? 0 : 0))
  const total = calculate([numberOf(str), numberOf(siz)], (strength, size) => strength + size)
  const result: DerivedStat[] = [
    { key: 'hp', label: '最大耐久力', value: adjusted(hpBase, data.hpAdjustment), base: hpBase, adjustment: 'hpAdjustment' },
    { key: 'mp', label: '最大MP', value: adjusted(mpBase, data.mpAdjustment), base: mpBase, adjustment: 'mpAdjustment' },
    { key: 'san', label: '初期正気度', value: startingSan }, { key: 'maxSan', label: '最大正気度', value: maxSan },
  ]
  if (edition === 6) {
    const bonus = total === null ? null : total <= 12 ? '−1D6' : total <= 16 ? '−1D4' : total <= 24 ? '0'
      : total <= 32 ? '+1D4' : `+${1 + Math.ceil((total - 40) / 16)}D6`
    return [...result,
      { key: 'idea', label: 'アイデア', value: calculate([numberOf(int)], value => value * 5) },
      { key: 'luck', label: '幸運', value: startingSan },
      { key: 'knowledge', label: '知識', value: calculate([numberOf(edu)], value => Math.min(99, value * 5)) },
      { key: 'db', label: 'ダメージボーナス', value: bonus },
    ]
  }
  const build = total === null ? null : total <= 64 ? -2 : total <= 84 ? -1 : total <= 124 ? 0
    : total <= 164 ? 1 : 2 + Math.ceil((total - 204) / 80)
  const bonus = build === null ? null : build < 1 ? String(build) : build === 1 ? '+1D4' : `+${build - 1}D6`
  const move = calculate([numberOf(str), numberOf(dex), numberOf(siz)], (strength, speed, size) => {
    const base = strength < size && speed < size ? 7 : strength > size && speed > size ? 9 : 8
    const penalty = Math.min(5, Math.max(0, Math.floor((numberOf(age) ?? 0) / 10) - 3))
    return base - penalty
  })
  return [...result, { key: 'db', label: 'ダメージボーナス', value: bonus },
    { key: 'build', label: 'ビルド', value: build }, { key: 'move', label: '移動率', value: move }]
}
