import type { SheetData, TableRow } from '../../common/core/contracts'
import { fields, line, oneLine, rows, section, type Palette } from '../../common/formats/token'
import { comboCheckParts, comboConditionBase, comboLevelAdjustment, fixedSkillAbilities, groupComboConditions, normalizeSkill } from './combo-conditions'
import { automaticComboValues, combinationEffects, formatCombination, parseEffectFormula } from './effect-formula'
import { withDx3rdSheetData } from './secondary-abilities'

function roll(dice: string | number, critical: number, modifier: string | number) {
  return `(${dice}+{DB})DX(${critical}+{CB})${String(modifier).startsWith('-') ? '' : '+'}${modifier}+{AB}`
}

function comboLines(data: SheetData, group: TableRow[]) {
  const head = group[0]
  const effects = rows(data.effects)
  const ids = new Set(oneLine(head.effectIds).split(' ').filter(Boolean))
  const text = typeof head.combination === 'string' ? oneLine(head.combination)
    : formatCombination(effects.filter(e => ids.has(oneLine(e.effectId))))
  const name = oneLine(head.name) || text
  if (!name) return []
  const linked = combinationEffects(text, effects)
  const auto = automaticComboValues(linked)
  const skill = head.skill || auto.skill
  const base = comboConditionBase(data, skill)
  const cost = oneLine(head.cost) || linked.map(e => oneLine(e.cost)).filter(Boolean).join('+')
  const lines = [line('【' + name + '】', head.name && text, head.timing || auto.timing, skill,
    head.difficulty || auto.difficulty, head.target || auto.target, head.range || auto.range, cost && '侵蝕 ' + cost)]
  for (const row of group) {
    const values = automaticComboValues(linked, comboLevelAdjustment(row))
    // Older rows store the complete dice pool. Never add the ability twice.
    const hasPool = row.dice != null && row.dice !== '' || Boolean(row.check)
    const useBase = head.baseModifiers === 1 || (head.baseModifiers == null && (linked.length > 0 || !hasPool))
    const parts = comboCheckParts(row, useBase ? base : {}, values)
    const bonus = String(parts.bonus ?? '')
    const extra = /lv/i.test(bonus) ? null : parseEffectFormula(bonus, 0)
    const critical = Number(row.critical === '' || row.critical == null ? values.critical ?? 10 : row.critical)
    const label = (oneLine(row.condition) || '--') + '／' + name
    const hasCheck = parts.ability != null || Boolean(extra?.dx)
    if (extra && Number.isInteger(critical) && hasCheck) {
      const dice = (parts.ability ?? 0) + extra.dx
      lines.push(roll(dice, critical, extra.fixed) + ' 判定／' + label)
      if (extra.d) lines.push(`${Math.abs(extra.d)}D10 達成値${extra.d < 0 ? '減算' : '加算'}／${label}`)
    } else if (bonus || parts.ability != null) {
      lines.push(line('判定／' + label, parts.ability != null ? parts.ability + 'DX' : '', bonus, 'C値 ' + (row.critical || values.critical || 10)))
    }
    const attack = line(row.attack === '' || row.attack == null ? values.attack : row.attack)
    // A zero attack bonus still allows damage dice and the tabletop attack modifier.
    if (!hasCheck && (!attack || attack === '0')) continue
    const amount = /lv/i.test(attack) ? null : parseEffectFormula(attack, 0)
    if (!amount || amount.dx || amount.d < 0) {
      lines.push('攻撃力・効果値／' + label + ' ' + attack)
      continue
    }
    const dice = amount.d ? `({ダメージダイス数}+${amount.d})` : '{ダメージダイス数}'
    lines.push(`${dice}D10${amount.fixed < 0 ? '' : '+'}${amount.fixed}+{AtkB} ダメージ／${label}`)
  }
  return lines
}

const palette: Palette = ({ data: source, profile }, { name, params, initiative }) => {
  const data = withDx3rdSheetData(source)
  const syndromes = [...new Set([data.syndromeOne, data.syndromeTwo, data.optionalSyndrome].map(oneLine).filter(Boolean))].join(' / ')
  const abilities = params.filter(p => ['肉体', '感覚', '精神', '社会'].includes(p.label))
  const skills = new Map(fixedSkillAbilities)
  for (const row of rows(data.skills)) {
    const skill = normalizeSkill(oneLine(row.name))
    if (skill && !skills.has(skill)) skills.set(skill, oneLine(row.ability))
  }
  const skillValues = [...skills].map(([label, ability]) => ({
    label, ability, value: String(comboConditionBase(data, label).modifier ?? 0),
  }))
  const effects = rows(data.effects).filter(e => oneLine(e.name)).map(e => ({
    label: `《${oneLine(e.name)}》Lv${e.level ?? 1}`,
    value: line(e.timing, e.skill, e.difficulty, e.target, e.range, e.cost && '侵蝕 ' + e.cost, e.restriction, e.usageLimit),
  }))
  const adjustments = fields({ 侵蝕率ダイスボーナス: 0, ダイス修正: 0, C値修正: 0, 達成値修正: 0, 攻撃力修正: 0, ダメージダイス数: 1 })
  return {
    params: [...adjustments, ...abilities, ...skillValues.map(({ label, value }) => ({ label, value }))],
    groups: {
      基本情報: fields({ PL: profile?.playerName, コードネーム: data.codeName, ワークス: data.works, カヴァー: data.cover,
        ブリード: data.breed, シンドローム: syndromes, 年齢: data.age, 性別: data.gender }),
      戦闘: fields({ 行動値: initiative, 戦闘移動: data.combatMove, 全力移動: data.fullMove }),
      補正: adjustments,
      能力値: abilities, 技能: skillValues, エフェクト: effects,
    },
    commands: [
      ...section('基本情報', [line('【' + name + '】', data.codeName, data.works, data.cover, syndromes)]),
      ...section('能力値判定', abilities.map(p => roll('{' + p.label + '}', 10, 0) + ' 【' + p.label + '】判定')),
      ...section('技能判定', skillValues.filter(s => abilities.some(a => a.label === s.ability))
        .map(s => roll('{' + s.ability + '}', 10, '{' + s.label + '}') + ' 〈' + s.label + '〉判定')),
      ...section('コンボ', groupComboConditions(rows(data.combos)).flatMap(group => comboLines(data, group))),
      ...section('エフェクト', effects.map(e => line(e.label, e.value))),
      ...section('その他', ['1D10 登場侵蝕', '2D10 衝動判定後の侵蝕', 'ET 感情表']),
      '//DB={侵蝕率ダイスボーナス}+{ダイス修正}', '//CB={C値修正}', '//AB={達成値修正}', '//AtkB={攻撃力修正}',
    ],
  }
}

export default palette
