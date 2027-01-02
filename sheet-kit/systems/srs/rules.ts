import type { SheetData } from '../../common/core/contracts'

export const abilities = {
  str: '体力', ref: '反射', per: '知覚', int: '理知', will: '意志', luck: '幸運',
}
export const battle = {
  hit: '命中', dodge: '回避', magic: '魔導', resist: '抗魔', action: '行動',
  endurance: '耐久', spirit: '精神', damage: '攻撃',
}
export const defenses = { slash: '斬', pierce: '刺', blunt: '殴', fire: '炎', ice: '氷', lightning: '雷' }
type Ability = keyof typeof abilities
type Battle = keyof typeof battle
const pairs: Partial<Record<Battle, [Ability, Ability]>> = {
  hit: ['ref', 'per'], dodge: ['ref', 'luck'], magic: ['int', 'per'],
  resist: ['will', 'luck'], action: ['ref', 'int'],
}

// 動作確認用の架空データ。列順は abilities / battle と同じ。戦闘値は各Lvの合計補正。
type Example = { name: string; base: number[]; levels: number[][] }
export const examples: Example[] = [
  { name: '守り手', base: [6, 4, 4, 2, 5, 3], levels: [[1, 1, 0, 1, 0, 4, 1, 1], [2, 1, 0, 2, 0, 8, 2, 2], [3, 2, 1, 2, 1, 12, 3, 3]] },
  { name: '斥候', base: [3, 6, 5, 3, 2, 5], levels: [[1, 1, 0, 0, 2, 3, 2, 1], [2, 2, 0, 1, 3, 6, 4, 2], [2, 3, 1, 1, 4, 9, 6, 3]] },
  { name: '術師', base: [2, 3, 4, 6, 5, 4], levels: [[0, 0, 1, 1, 1, 1, 4, 0], [0, 1, 2, 2, 1, 2, 8, 1], [1, 1, 3, 2, 2, 3, 12, 1]] },
]

const rows = (value: SheetData[string]) => Array.isArray(value) ? value : []
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

export function calculate(data: SheetData) {
  const classes = rows(data.classes).slice()
  while (classes.length < 3) classes.push({})
  const active = classes.flatMap((row, index) => {
    const name = String(row.name ?? '').trim()
    if (!name) return []
    const example = examples.find(c => c.name === name)
    const initial = Number(row.initial ?? 0)
    const level = initial + Number(row.growth ?? 0)
    return [{ name, index, row, initial, level, example }]
  })
  const basic = (Object.keys(abilities) as Ability[]).map((key, i) => {
    const values = active.map(c => c.row[key] ?? c.example?.base[i] ?? null)
    const total = sum(values.map((v, j) => Number(v) * active[j].initial))
      + Number(data.bonus === key) + Number(data[key + 'Mod'] ?? 0)
    return { key, label: abilities[key], values, total, bonus: Math.floor(total / 3) }
  })
  const bonuses = Object.fromEntries(basic.map(stat => [stat.key, stat.bonus]))
  const totals = Object.fromEntries(basic.map(stat => [stat.key, stat.total]))
  const equipment = (key: string) => sum(rows(data.equipment).map(row => Number(row[key] ?? 0)))
  const defense = Object.entries(defenses).map(([key, label]) => ({
    key, label, gear: equipment(key), total: equipment(key) + Number(data[key + 'Mod'] ?? 0),
  }))
  const combat = (Object.keys(battle) as Battle[]).map((key, i) => {
    const values = active.map(c => c.row[key] ?? c.example?.levels[c.level - 1]?.[i] ?? null)
    const pair = pairs[key]
    const base = pair ? Math.floor((bonuses[pair[0]] + bonuses[pair[1]]) / 2)
      : key === 'endurance' ? totals.str : key === 'spirit' ? totals.will : 0
    const gear = equipment(key)
    const power = Number(data[key + 'Power'] ?? 0)
    const total = base + sum(values.map(Number)) + gear + power + Number(data[key + 'Mod'] ?? 0)
    return { key, label: battle[key], values, base, gear, power, total }
  })
  const stats = Object.fromEntries(combat.map(stat => [stat.key, stat.total]))
  const movement = Number(data.movement ?? Math.max(0, stats.action + 5))
  const resources = {
    hp: Number(data.hp ?? stats.endurance), mp: Number(data.mp ?? stats.spirit),
    movement, sprint: Number(data.sprint ?? movement * 2),
  }
  const points = equipment('points') + sum(rows(data.items).map(row => Number(row.points ?? 0) * Number(row.quantity ?? 1)))
  const history = (key: string) => sum(rows(data.history).map(row => Number(row[key] ?? 0)))
  const earned = Number(data.earned ?? 0) + history('earned')
  const spent = Number(data.spent ?? 0) + history('spent')
  return {
    classes, active, basic, combat, defense, resources, points, earned, spent,
    initial: sum(active.map(c => c.initial)), level: sum(active.map(c => c.level)),
    remaining: earned - spent,
    wealth: Number(data.wealth ?? (Number(data.funds ?? 0) - points)),
  }
}
