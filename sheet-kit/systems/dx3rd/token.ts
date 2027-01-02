import { numberOf, oneLine, parameter, status, type TokenBuilder } from '../../common/formats/token'
import { withDx3rdSheetData } from './secondary-abilities'

const token: TokenBuilder = source => {
  const data = withDx3rdSheetData(source)
  const commands: string[] = []
  const initiative = numberOf(data.initiative)
  const hp = numberOf(data.maxHp)
  const statuses = [...status('HP', hp, hp), ...status('侵蝕率', numberOf(data.baseErosion), null)]
  const attributes = { body: '肉体', sense: '感覚', mind: '精神', social: '社会' } as const
  const attributeValues = new Map<string, number>()
  for (const [key, label] of Object.entries(attributes)) {
    const value = numberOf(data[key])
    if (value !== null) attributeValues.set(label, value)
  }
  const params = [...attributeValues].flatMap(([label, value]) => parameter(label, value))
  const skills = Array.isArray(data.skills) ? data.skills : []
  for (const row of skills) {
    const label = oneLine(row.name)
    const level = numberOf(row.level)
    if (!label || level === null) continue
    const modifier = level + (numberOf(row.modifier) ?? 0)
    params.push(...parameter(label, modifier))
    const dice = attributeValues.get(oneLine(row.ability))
    if (dice !== undefined && dice > 0) commands.push(`${dice}DX${modifier < 0 ? '' : '+'}${modifier} ${label}`)
  }
  return { statuses, params, commands, initiative }
}

export default token
