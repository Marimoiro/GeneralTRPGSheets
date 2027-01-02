import { numberOf, oneLine, parameter, status, type TokenBuilder } from '../../common/formats/token'
import { abilities, derivedStats, completeSkills, skillValue } from './runtime'

export function cocToken(edition: 6 | 7): TokenBuilder {
  return data => {
    const skills = completeSkills(edition, Array.isArray(data.skills) ? data.skills : [])
    const stats = new Map(derivedStats(edition, { ...data, skills }).map(stat => [stat.key, stat.value]))
    const roll = edition === 6 ? 'CCB' : 'CC'
    const statuses = [
      ...status('HP', numberOf(data.currentHp), numberOf(stats.get('hp') ?? null)),
      ...status('MP', numberOf(data.currentMp), numberOf(stats.get('mp') ?? null)),
      ...status('SAN', numberOf(data.currentSan) ?? numberOf(stats.get('san') ?? null), numberOf(stats.get('maxSan') ?? null)),
    ]
    const abilityParams = abilities.flatMap(({ key }) => parameter(key.toUpperCase(), numberOf(data[key])))
    const skillParams = skills.flatMap(row => {
      const label = oneLine(row.name)
      return label ? parameter(label, skillValue(edition, row, data)) : []
    })
    const checks = edition === 6
      ? [['アイデア', 'idea'], ['幸運', 'luck'], ['知識', 'knowledge']].flatMap(([label, key]) => parameter(label, numberOf(stats.get(key) ?? null)))
      : parameter('幸運', numberOf(data.luck))
    const params = [...abilityParams, ...checks, ...skillParams]
    const commands = [
      `${roll}<={SAN} 正気度ロール`,
      ...(edition === 6 ? [] : abilityParams).map(({ label, value }) => `${roll}<=${value} ${label}`),
      ...[...checks, ...skillParams].map(({ label, value }) => `${roll}<=${value} ${label}`),
    ]
    if (!statuses.some(item => item.label === 'SAN')) commands.shift()
    return { statuses, params, commands, initiative: null }
  }
}
