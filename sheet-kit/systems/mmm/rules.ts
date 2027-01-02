import type { SheetData } from '../../common/core/contracts'
import { classData } from './classes'

export const abilities = {
  body: '肉体', perception: '知覚', will: '意志', sensitivity: '感応', society: '社会', sewing: '縫製',
}
export const battle = {
  hit: '命中', dodge: '回避', magic: '術操', resist: '抵抗', action: '行動',
  endurance: '耐久', spirit: '精神', damage: '攻撃',
}
export const defenses = { slash: '斬', pierce: '刺', blunt: '殴', sorcery: '術', stitch: '縫' }
type Ability = keyof typeof abilities
type Battle = keyof typeof battle
const average = (a: number, b: number) => Math.floor((a + b) / 2)

const rows = (value: SheetData[string]) => Array.isArray(value) ? value : []
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

// Lv3 から各レベルに上がるたびに、上昇後の演者レベル×2点を支払う。
export function levelExperience(level: number) {
  return level <= 3 ? 0 : level * (level + 1) - 12
}

export function calculate(data: SheetData) {
  const classes = rows(data.classes).slice()
  while (classes.length < 3) classes.push({})
  const active = classes.flatMap((row, index) => {
    const name = String(row.name ?? '').trim()
    if (!name) return []
    const initial = Number(row.initial ?? 0)
    const level = initial + Number(row.growth ?? 0)
    const definition = classData.find(entry => entry.name === name)
    return [{ name, index, row, initial, level, definition }]
  })
  const basic = (Object.keys(abilities) as Ability[]).map(key => {
    const values = active.map(c => c.row[key] ?? c.definition?.base[key] ?? null)
    const total = sum(values.map((v, j) => Number(v) * active[j].initial))
      + Number(data.creationBonus === key) + Number(data[key + 'Growth'] ?? 0) + Number(data[key + 'Mod'] ?? 0)
    return { key, label: abilities[key], values, total, bonus: Math.floor(total / 3) }
  })
  const bonuses = Object.fromEntries(basic.map(stat => [stat.key, stat.bonus]))
  const totals = Object.fromEntries(basic.map(stat => [stat.key, stat.total]))
  // 改訂版シートの大文字は能力ボーナス、小文字は能力基本値。
  const bases: Record<Battle, number> = {
    hit: average(bonuses.body, bonuses.perception),
    dodge: average(bonuses.perception, bonuses.will),
    magic: average(bonuses.will, bonuses.sensitivity),
    resist: average(bonuses.sensitivity, bonuses.sewing),
    action: bonuses.perception + bonuses.sensitivity,
    endurance: average(totals.body, totals.perception) + 10,
    spirit: average(totals.will, totals.sensitivity),
    damage: 0,
  }
  // 装備中フラグがない旧シートは従来どおり補正を有効にする。
  const allEquipment = rows(data.equipment)
  const equipped = allEquipment.filter(row => row.equipped !== 0)
  const equipment = (key: string) => sum(equipped.map(row => Number(row[key] ?? 0)))
  const powerModifier = (key: string) => sum(rows(data.powerModifiers).map(row => Number(row[key] ?? 0)))
    + Number(data[key + 'Power'] ?? 0)
  const defense = Object.entries(defenses).map(([key, label]) => {
    const gear = equipment(key)
    const power = powerModifier(key)
    return { key, label, gear, power, total: gear + power + Number(data[key + 'Mod'] ?? 0) }
  })
  const combat = (Object.keys(battle) as Battle[]).map(key => {
    const values = active.map(c => c.row[key] ?? c.definition?.combat[key][c.level - 1] ?? null)
    const base = bases[key]
    const gear = equipment(key)
    const power = powerModifier(key)
    const total = base + sum(values.map(Number)) + gear + power + Number(data[key + 'Mod'] ?? 0)
    return { key, label: battle[key], values, base, gear, power, total }
  })
  const stats = Object.fromEntries(combat.map(stat => [stat.key, stat.total]))
  const secondary: Record<string, number> = {}
  function adjusted(key: string, base: number) {
    const legacy = data[key]
    const mod = Number(data[key + 'Mod'] ?? (typeof legacy === 'number' ? legacy - base : 0))
    secondary[key + 'Base'] = base
    secondary[key + 'Mod'] = mod
    secondary[key] = base + mod
    return secondary[key]
  }
  const movement = adjusted('movement', stats.action + 5)
  const resources = {
    hp: adjusted('hp', stats.endurance), mp: adjusted('mp', stats.spirit),
    movement, sprint: adjusted('sprint', movement * 2),
  }
  const initialClasses = active.filter(c => c.initial > 0)
  const baseErosion = initialClasses.every(c => c.definition)
    ? sum(initialClasses.map(c => c.definition!.erosion * c.initial)) : null
  const adjustment = typeof data.erosionMod === 'number' ? data.erosionMod
    : typeof data.erosion === 'number' ? data.erosion - (baseErosion ?? 0) : null
  const erosionMod = adjustment ?? 0
  const erosion = baseErosion === null ? adjustment : baseErosion + erosionMod
  const societyBonus = bonuses.society
  const baseFunds = societyBonus * 10 + 10
  const funds = adjusted('funds', baseFunds)
  const points = sum(allEquipment.map(row => Number(row.points ?? 0)))
    + sum(rows(data.items).map(row => Number(row.points ?? 0) * Number(row.quantity ?? 1)))
  const wealth = adjusted('wealth', societyBonus)
  const startingLevel = Number(data.startingLevel ?? 3)
  const startingXp = levelExperience(startingLevel)
  // セッション履歴は獲得・使用ともに記録専用。
  const earned = startingXp + Number(data.earned ?? 0)
  const level = sum(active.map(c => c.level))
  const powerLevels = sum(rows(data.powers)
    .filter(row => String(row.name ?? '').trim())
    .map(row => Math.max(0, Number(row.level ?? 0))))
  const requiredPowerLevels = 8 + Math.max(0, level - 3) * 2
  const levelCost = levelExperience(level)
  const abilityCost = 5 * sum(basic.map(stat => Math.max(0, Number(data[stat.key + 'Growth'] ?? 0))))
  const partnerCost = rows(data.connections).filter(row => row.fixed === '固定').length
    + Math.max(0, Number(data.partnerChanges ?? 0))
  const spent = levelCost + abilityCost + partnerCost + Number(data.spent ?? 0)
  return {
    classes, active, basic, combat, defense, resources, points, earned, spent,
    initial: sum(active.map(c => c.initial)), level, powerLevels, requiredPowerLevels,
    startingLevel, startingXp, levelCost, abilityCost, partnerCost,
    remaining: earned - spent,
    baseErosion, erosionMod, erosion, societyBonus, baseFunds, funds, wealth, secondary,
  }
}
