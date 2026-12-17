import type { SheetData } from '../../common/core/contracts'
import { constructionConcentrate, effectType } from './effects'

const abilities = ['Body', 'Sense', 'Mind', 'Social'] as const
const constructionLimits = { ability: 3, skill: 5, effects: 4, effectLevels: 2 }
const fixedSkills = new Set(['白兵', '回避', '射撃', '知覚', 'RC', '意志', '交渉', '調達'])

function integer(value: SheetData[string] | undefined) {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : 0
}

function levelsInRange(start: number, end: number, lower: number, upper = Infinity) {
  return Math.max(0, Math.min(end, upper) - Math.max(start, lower))
}

function abilityGrowth(data: SheetData) {
  let points = 0
  let experience = 0
  for (const ability of abilities) {
    const base = integer(data['first' + ability]) + integer(data['second' + ability])
      + integer(data['works' + ability])
    const growth = Math.max(0, integer(data['growth' + ability]))
    const end = base + growth
    points += growth
    experience += levelsInRange(base, end, 0, 11) * 10
      + levelsInRange(base, end, 11, 21) * 20
      + levelsInRange(base, end, 21) * 30
  }
  return { points, experience }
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

function effectGrowth(data: SheetData, construction: boolean) {
  const effects = Array.isArray(data.effects) ? data.effects : []
  const initialConcentrate = construction ? constructionConcentrate(effects) : undefined
  let acquisitions = 0
  let levels = 0
  let experience = 0

  for (const effect of effects) {
    const level = integer(effect.level)
    experience += integer(effect.experienceAdjustment)
    if (level < 1) continue

    const acquisition = effect === initialConcentrate ? '自動' : effectType(effect)
    if (acquisition === 'イージー') {
      experience += level * 2
      continue
    }
    const initialLevel = effect === initialConcentrate ? 2 : 1
    if (acquisition === '通常') {
      acquisitions++
      experience += 15
    }
    const growth = Math.max(0, level - initialLevel)
    levels += growth
    experience += growth * 5
  }
  return { acquisitions, levels, experience }
}

function usedQuota(points: number, limit: number) {
  return Math.min(limit, Math.max(0, points)) + ' / ' + limit
}

export function experienceTotals(data: SheetData) {
  // ゆとシートと同じく、方式の指定がない保存データはフルスクラッチで集計します。
  const construction = data.creationRegulation === 'コンストラクション'
  const ability = abilityGrowth(data)
  const skill = skillCost(data)
  const effect = effectGrowth(data, construction)
  const items = integer(data.inventoryExperience)
  const abilityExperience = construction ? Math.max(0, ability.experience - constructionLimits.ability * 10) : ability.experience
  const skillExperience = construction ? Math.max(0, skill - constructionLimits.skill * 2) : skill
  const initialEffectExperience = constructionLimits.effects * 15 + constructionLimits.effectLevels * 5
  const effectExperience = construction ? Math.max(0, effect.experience - initialEffectExperience) : effect.experience
  const memories = Array.isArray(data.memories) ? data.memories : []
  const memoryExperience = memories.filter(row =>
    [row.relationship, row.name].some(value => typeof value === 'string' && value.trim()),
  ).length * 15
  const totalExperienceUsed = abilityExperience + skillExperience + effectExperience + items + memoryExperience
  const experienceBudget = (construction ? 0 : 130) + integer(data.spentExperience)
  return {
    abilityExperience, skillExperience, effectExperience, memoryExperience,
    constructionAbilityPoints: usedQuota(ability.points, constructionLimits.ability),
    constructionSkillPoints: usedQuota(skill / 2, constructionLimits.skill),
    constructionEffectCount: usedQuota(effect.acquisitions, constructionLimits.effects),
    constructionEffectLevels: usedQuota(effect.levels, constructionLimits.effectLevels),
    experienceBudget, totalExperienceUsed,
    remainingExperience: experienceBudget - totalExperienceUsed,
  }
}
