import type { SheetData } from '../../common/core/contracts'
import { effectType, isConcentrate } from './effects'

const abilities = ['Body', 'Sense', 'Mind', 'Social'] as const
const fixedSkills = new Set(['白兵', '回避', '射撃', '知覚', 'RC', '意志', '交渉', '調達'])

function integer(value: SheetData[string] | undefined) {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : 0
}

function levelsInRange(start: number, end: number, lower: number, upper = Infinity) {
  return Math.max(0, Math.min(end, upper) - Math.max(start, lower))
}

function abilityGrowthCost(data: SheetData) {
  return abilities.reduce((sum, ability) => {
    const base = integer(data['first' + ability]) + integer(data['second' + ability])
      + integer(data['works' + ability])
    const end = base + Math.max(0, integer(data['growth' + ability]))
    return sum + levelsInRange(base, end, 0, 11) * 10
      + levelsInRange(base, end, 11, 21) * 20
      + levelsInRange(base, end, 21) * 30
  }, 0)
}

function skillCost(data: SheetData) {
  const skills = Array.isArray(data.skills) ? data.skills : []
  return skills.reduce((sum, row) => {
    const name = typeof row.name === 'string' ? row.name.normalize('NFKC').trim() : ''
    const level = integer(row.level)
    return sum + levelsInRange(0, level, 0, 6) * (fixedSkills.has(name) ? 2 : 1)
      + levelsInRange(0, level, 6, 11) * 3
      + levelsInRange(0, level, 11, 21) * 5
      + levelsInRange(0, level, 21) * 10
  }, -9) // ワークスで初期取得した技能分
}

function effectCost(data: SheetData, construction: boolean) {
  const effects = Array.isArray(data.effects) ? data.effects : []
  const initialConcentrate = construction ? effects.find(isConcentrate) : undefined
  return effects.reduce((sum, effect) => {
    const level = integer(effect.level)
    const adjustment = integer(effect.experienceAdjustment)
    if (level < 1) return sum + adjustment

    const acquisition = effectType(effect, effect === initialConcentrate)
    if (acquisition === 'イージー') return sum + adjustment + level * 2

    if (acquisition === '自動' || acquisition === '自動:Dロイス') {
      const initialLevel = construction && isConcentrate(effect) ? 2 : 1
      return sum + adjustment + Math.max(0, level - initialLevel) * 5
    }
    return sum + adjustment + 15 + (level - 1) * 5
  }, 0)
}

export function experienceTotals(data: SheetData) {
  // ゆとシートと同じく、方式の指定がない保存データはフルスクラッチで集計します。
  const construction = data.creationRegulation === 'コンストラクション'
  const ability = abilityGrowthCost(data)
  const skill = skillCost(data)
  const effect = effectCost(data, construction)
  const items = integer(data.inventoryExperience)
  const abilityExperience = construction ? Math.max(0, ability - 30) : ability
  const skillExperience = construction ? Math.max(0, skill - 10) : skill
  const effectExperience = construction ? Math.max(0, effect - 70) : effect
  const totalExperienceUsed = abilityExperience + skillExperience + effectExperience + items
  const experienceBudget = (construction ? 0 : 130) + integer(data.spentExperience)
  return {
    abilityExperience, skillExperience, effectExperience,
    experienceBudget, totalExperienceUsed,
    remainingExperience: experienceBudget - totalExperienceUsed,
  }
}
