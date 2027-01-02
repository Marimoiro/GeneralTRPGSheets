import type { Cell, SheetData, TableRow } from '../../common/core/contracts'

export const defaultComboConditions = ['100%未満', '100%以上']
export const maximumComboConditions = 5
const conditionKeys = new Set(['condition', 'dice', 'critical', 'modifier', 'attack', 'check', 'checkBonus', 'abilityOverride', 'skillLevelOverride', 'levelAdjustment'])

export function groupComboConditions(rows: readonly TableRow[]) {
  const groups = new Map<string | TableRow, TableRow[]>()
  for (const row of rows) {
    const key = typeof row.comboId === 'string' && row.comboId
      ? `id:${row.comboId}`
      : row.name && row.condition ? legacyComboKey(row) : row
    const group = groups.get(key)
    if (group) group.push(row)
    else groups.set(key, [row])
  }
  return [...groups.values()]
}

function legacyComboKey(row: TableRow) {
  const common = Object.entries(row).filter(([key, value]) =>
    !conditionKeys.has(key) && key !== 'comboId' && value != null && value !== '',
  ).sort(([a], [b]) => a.localeCompare(b))
  return `legacy:${JSON.stringify(common)}`
}
const abilityKeys = new Map([
  ['肉体', 'body'], ['感覚', 'sense'], ['精神', 'mind'], ['社会', 'social'],
])
export const fixedSkillAbilities = new Map([
  ['白兵', '肉体'], ['回避', '肉体'], ['射撃', '感覚'], ['知覚', '感覚'],
  ['RC', '精神'], ['意志', '精神'], ['交渉', '社会'], ['調達', '社会'],
])
const skillCategories = new Map([
  ['運転', '肉体'], ['芸術', '感覚'], ['知識', '精神'], ['情報', '社会'],
])

export function normalizeSkill(value: string) {
  return value.normalize('NFKC').trim().replace(/^[<〈〖]|[>〉〗]$/g, '')
}

export function comboConditionBase(data: SheetData, skill: Cell) {
  if (typeof skill !== 'string') return {}
  const name = normalizeSkill(skill)
  const skills = Array.isArray(data.skills) ? data.skills : []
  const registered = skills.find(row => typeof row.name === 'string' && normalizeSkill(row.name) === name)
  const ability = fixedSkillAbilities.get(name) ?? skillCategories.get(name.split(':')[0])
    ?? (typeof registered?.ability === 'string' ? registered.ability : undefined)
  const abilityKey = abilityKeys.get(ability ?? name)
  if (!abilityKey) return {}

  const base = data[abilityKey]
  const level = typeof registered?.level === 'number' ? registered.level : 0
  const modifier = typeof registered?.modifier === 'number' ? registered.modifier : 0
  return {
    dice: typeof base === 'number' ? base : undefined,
    modifier: ability ? level + modifier : undefined,
  }
}
export function comboLevelAdjustment(row: TableRow) {
  if (typeof row.levelAdjustment === 'number') return row.levelAdjustment
  if (typeof row.condition !== 'string') return 0
  return /^100%(?:以上|~)?$/.test(row.condition.normalize('NFKC').replace(/\s/g, '')) ? 1 : 0
}
function addCheckTerm(base: number | undefined, value: Cell | undefined) {
  if (value == null || value === '') return base
  const numeric = Number(value)
  if (Number.isFinite(numeric)) return (base ?? 0) + numeric
  return base ? `${base}${signedTerm(value)}` : value
}

function signedTerm(value: Cell) {
  const term = String(value).trim()
  return /^[-+]/.test(term) ? term : `+${term}`
}

export function comboCheckParts(row: TableRow, base: Readonly<Record<string, number | undefined>>, auto: TableRow) {
  const ability = typeof row.abilityOverride === 'number' ? row.abilityOverride : base.dice
  if (typeof row.checkBonus !== 'string' && typeof row.check === 'string' && row.check !== '') {
    const legacy = row.check.trim().match(/^(-?\d+)dx(?:\+(.*)|(-.*))?$/i)
    return legacy
      ? { ability: typeof row.abilityOverride === 'number' ? row.abilityOverride : Number(legacy[1]), bonus: legacy[2] ?? legacy[3] ?? '' }
      : { ability: typeof row.abilityOverride === 'number' ? row.abilityOverride : undefined, bonus: row.check }
  }
  if (typeof row.checkBonus === 'string' && row.checkBonus !== '') return { ability, bonus: row.checkBonus }

  const skillBase = typeof row.skillLevelOverride === 'number' ? row.skillLevelOverride : base.modifier
  const dx = auto.dice ?? row.dice
  const fixed = addCheckTerm(skillBase, auto.modifier ?? (row.modifier === '' ? null : row.modifier))
  const terms: Cell[] = []
  if (dx && Number(dx) !== 0) terms.push(`${Number.isFinite(Number(dx)) ? dx : `(${dx})`}DX`)
  if (auto.checkDice) terms.push(`${auto.checkDice}D`)
  if (fixed) terms.push(fixed)
  const bonus = terms.map((term, index) => index === 0 ? String(term) : signedTerm(term)).join('')
  return { ability, bonus: bonus || (fixed === 0 || dx === 0 ? '0' : '') }
}
