import { fields, line, oneLine, rows, section, type Palette } from '../../common/formats/token'
import { basic, memeGroups } from './rules'

const palette: Palette = ({ data, profile }, { name, params }) => {
  const branches = rows(data.branches)
  const affiliations = memeGroups(branches).flatMap(indices => {
    const meme = oneLine(branches[indices[0]].meme)
    const names = indices.map(i => oneLine(branches[i].branch)).filter(Boolean)
    return [meme, names.join('・')].filter(Boolean).join('：') || []
  })
  const info = fields({
    PL: profile?.playerName, フリガナ: data.reading, 年齢: data.age, 性別: data.gender,
    分類: data.classification, '種族・出身': data.race, コロナ: data.corona,
    'ミーム・ブランチ': affiliations.join(' / '),
  })
  const defenses = fields({ 肉体防御: data.defenseBody, 技術防御: data.defenseTech,
    魔術防御: data.defenseMagic, 社会防御: data.defenseSociety })
  const adjustments = fields({ 判定修正: 0 })
  const roll = (label: string) => `2D6+{${label}}+{判定修正}`
  const powers = rows(data.powers).filter(p => oneLine(p.name)).map(p => {
    const lv = Number(p.level ?? 1) + Number(p.extraLevel ?? 0)
    const title = `《${oneLine(p.name)}》Lv${lv}`
    const meta = line(p.timing, p.kind, p.ability, p.target, p.range, p.cost && '代償 ' + p.cost)
    const ability = oneLine(p.ability).replace(/^【|】$/g, '')
    const check = params.find(c => c.label === ability || c.label === ability + '値')
    return {
      field: { label: title, value: line(meta, p.origin, p.detail, p.ref), note: true },
      lines: [line(title, meta), ...(check && p.timing !== '常時' ? [roll(check.label) + ' 判定／--／' + title] : [])],
    }
  })
  const equipment = rows(data.equipment).filter(e => oneLine(e.name)).map(e => ({
    label: line(e.slot, e.name), value: line(e.kind, e.range, e.damage && 'ダメージ ' + e.damage, e.ref),
  }))
  const items = rows(data.items).filter(i => oneLine(i.name)).map(i => ({
    label: oneLine(i.name), value: line(i.kind, i.detail, i.ref), note: true,
  }))
  return {
    params: [...params, ...adjustments, ...defenses],
    groups: {
      基本情報: info, 基本能力値: params.filter(p => basic.includes(p.label)),
      戦闘能力値: params.filter(p => !basic.includes(p.label)), 防御属性: defenses,
      判定補正: adjustments,
      特技: powers.map(p => p.field), 装備: equipment, 一般装備: items,
    },
    commands: [
      ...section('基本情報', [line('【' + name + '】', data.corona, ...affiliations)]),
      ...section('基本能力値', params.filter(c => basic.includes(c.label)).map(c => roll(c.label) + ' 【' + c.label + '】判定')),
      ...section('戦闘能力値', params.filter(c => !basic.includes(c.label)).map(c => roll(c.label) + ' 【' + c.label + '】判定')),
      ...section('特技', powers.flatMap(p => p.lines)),
      ...section('その他', ['CF 素振り', 'FT 因縁表']),
    ],
  }
}

export default palette
