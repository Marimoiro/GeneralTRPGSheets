import { numberOf, oneLine, parameter, rows, status, type TokenBuilder } from '../../common/formats/token'
import { withDx3rdSheetData } from './secondary-abilities'

const token: TokenBuilder = source => {
  const data = withDx3rdSheetData(source)
  const initiative = numberOf(data.initiative)
  const hp = numberOf(data.maxHp)
  const statuses = [...status('HP', hp, hp), ...status('侵蝕率', numberOf(data.baseErosion) ?? 0, 200)]
  const states = rows(data.lois).filter(l => oneLine(l.name)).map(l => oneLine(l.state).normalize('NFKC'))
  const active = states.filter(state => state !== 'Dロイス' && state !== 'タイタス').length
  const dLois = states.filter(state => state === 'Dロイス').length
  statuses.push({ label: 'ロイス', value: active, max: Math.max(0, 7 - dLois) })
  if (typeof data.savings === 'number') statuses.push({ label: '財産点', value: data.savings, max: 0 })
  const attributes = { body: '肉体', sense: '感覚', mind: '精神', social: '社会' } as const
  const params = Object.entries(attributes).flatMap(([key, label]) => parameter(label, numberOf(data[key])))
  return { statuses, params, commands: [], initiative }
}

export default token
