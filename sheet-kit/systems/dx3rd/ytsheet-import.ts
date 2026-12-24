import type { Cell, Sheet, SheetData, TableRow } from '../../common/core/contracts'
import { withSyndromeAbilities } from './abilities'
import { comboCheckParts, comboConditionBase, comboLevelAdjustment, groupComboConditions, maximumComboConditions } from './combo-conditions'
import { automaticComboValues, combinationEffects, formatCombination } from './effect-formula'
import { lifePathErosion } from './life-path'
import { withDx3rdSheetData } from './secondary-abilities'

type Source = Record<string, unknown>

const abilities = ['Body', 'Sense', 'Mind', 'Social'] as const
const fixedSkills = [
  ['Melee', '肉体', '白兵'], ['Dodge', '肉体', '回避'],
  ['Ranged', '感覚', '射撃'], ['Percept', '感覚', '知覚'],
  ['RC', '精神', 'ＲＣ'], ['Will', '精神', '意志'],
  ['Negotiate', '社会', '交渉'], ['Procure', '社会', '調達'],
] as const
const additionalSkills = [
  ['Ride', '肉体', '運転'], ['Art', '感覚', '芸術'], ['Know', '精神', '知識'], ['Info', '社会', '情報'],
] as const
const acquisition: Record<string, string> = { auto: '自動', dlois: '自動:Dロイス', easy: 'イージー' }
const abilityNames: Record<string, string> = { body: '肉体', sense: '感覚', mind: '精神', social: '社会' }

function text(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value !== 'string') return ''
  const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" }
  return value.replace(/<br\s*\/?>/gi, '\n').replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, key) => entities[key])
}

function number(value: unknown): number | null {
  const source = text(value).trim()
  if (!source) return null
  const parsed = Number(source)
  return Number.isFinite(parsed) && Math.abs(parsed) <= Number.MAX_SAFE_INTEGER ? parsed : null
}

function integer(value: unknown): number | null {
  const parsed = number(value)
  return parsed !== null && Number.isInteger(parsed) ? parsed : null
}

function count(value: unknown): number | null {
  const parsed = integer(value)
  return parsed !== null && parsed >= 0 ? parsed : null
}

function checked(value: unknown) {
  return value === true || value === 1 || value === '1' || value === 'on'
}

function indexed(source: Source, prefix: string) {
  const pattern = new RegExp('^' + prefix + '([1-9]\\d{0,3})(?:[A-Z]|$)')
  return [...new Set(Object.keys(source).flatMap(key => {
    const match = key.match(pattern)
    return match ? [Number(match[1])] : []
  }))].sort((a, b) => a - b).map(index => prefix + index)
}

function readRow(source: Source, prefix: string, fields: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(Object.entries(fields).map(([key, suffix]) => [key, text(source[prefix + suffix])]))
}

function readSkills(source: Source): TableRow[] {
  const read = (key: string, modifierKey: string, ability: string, name: string): TableRow => {
    const modifier = integer(source['skillAdd' + modifierKey]) ?? 0
    const total = count(source['skillTotal' + key])
    return { ability, name, level: count(source['skill' + key]) ?? (total === null ? 0 : Math.max(0, total - modifier)), modifier }
  }
  const fixed = fixedSkills.map(([key, ability, name]) => read(key, key, ability, name))
  return fixed.concat(additionalSkills.flatMap(([key, ability, category]) => indexed(source, 'skill' + key).map(prefix => {
    const name = text(source[prefix + 'Name']).trim()
    const suffix = prefix.slice(5)
    return read(suffix, suffix, ability,
      name && !name.normalize('NFKC').startsWith(category + ':') ? category + '：' + name : name)
  }).filter(row => row.name || row.level || row.modifier)))
}

function readEffects(source: Source): TableRow[] {
  return indexed(source, 'effect').flatMap(prefix => {
    const fields = readRow(source, prefix, {
      name: 'Name', timing: 'Timing', skill: 'Skill', difficulty: 'Dfclty', target: 'Target', range: 'Range',
      cost: 'Encroach', restriction: 'Restrict', detail: 'Note',
    })
    if (!fields.name.trim()) return []
    const type = text(source[prefix + 'Type'])
    return [{ ...fields, level: count(source[prefix + 'Lv']), experienceAdjustment: integer(source[prefix + 'Exp']) ?? 0,
      ...(Object.hasOwn(acquisition, type) ? { acquisition: acquisition[type] } : {}) }]
  })
}

function addTerm(base: unknown, adjustment: unknown) {
  const left = text(base).trim()
  const right = text(adjustment).trim()
  if (!left || left === '0') return right || left
  if (!right || right === '0') return left
  const a = number(left)
  const b = number(right)
  return a !== null && b !== null ? String(a + b) : left + (/^[+-]/.test(right) ? '' : '+') + right
}

function readCombos(source: Source, data: SheetData): TableRow[] {
  return indexed(source, 'combo').flatMap(prefix => {
    const fields = readRow(source, prefix, {
      name: 'Name', combination: 'Combo', timing: 'Timing', skill: 'Skill', difficulty: 'Dfclty', target: 'Target',
      range: 'Range', cost: 'Encroach', description: 'Note',
    })
    if (!fields.name.trim() && !fields.combination.trim()) return []

    const base = checked(source[prefix + 'Manual']) ? {} : comboConditionBase(data, fields.skill)
    const ability = text(source[prefix + 'Stt'])
    const dice = Object.hasOwn(abilityNames, ability) && !checked(source[prefix + 'Manual']) ? data[ability] : base.dice
    const conditions = Array.from({ length: 5 }, (_, index) => {
      const i = index + 1
      const read = (key: string) => text(source[prefix + key + i])
      const condition = read('Condition')
      const critical = read('Crit')
      const attack = read('Atk')
      const diceAdd = read('DiceAdd')
      const fixedAdd = read('FixedAdd')
      const diceTotal = read('Dice')
      const fixedTotal = read('Fixed')
      const changedTotals = (diceTotal && diceTotal !== (text(dice) || '0'))
        || (fixedTotal && fixedTotal !== (text(base.modifier) || '0'))
      if (![condition, critical, attack, diceAdd, fixedAdd, changedTotals].some(Boolean) &&
        (i > 1 || ![diceTotal, fixedTotal].some(Boolean))) return null

      const diceExpression = diceTotal || addTerm(dice, diceAdd)
      const bonus = fixedTotal || addTerm(base.modifier, fixedAdd)
      const dieTerm = diceExpression ? (/^-?\d+$/.test(diceExpression) ? diceExpression : '(' + diceExpression + ')') + 'DX' : ''
      const check = dieTerm && bonus ? dieTerm + (/^[+-]/.test(bonus) ? '' : '+') + bonus : dieTerm || bonus
      return { condition, critical, attack, check }
    }).filter(row => row !== null)
    const comboId = crypto.randomUUID()
    const rows = conditions.length ? conditions : [{ condition: '', critical: '', attack: '', check: '' }]
    return rows.map(row => ({ ...fields, ...row, comboId, dice: '', modifier: '', baseModifiers: 0 }))
  })
}

function readLois(source: Source): TableRow[] {
  return Array.from({ length: 7 }, (_, index) => {
    const prefix = 'lois' + (index + 1)
    const fields = readRow(source, prefix, { name: 'Name', positive: 'EmoPosi', negative: 'EmoNega', detail: 'Note' })
    const relation = text(source[prefix + 'Relation'])
    const sourceState = text(source[prefix + 'State'])
    const state = sourceState && sourceState !== 'ロイス' ? sourceState
      : checked(source[prefix + 'S']) ? 'Sロイス'
      : /^[DＤ](?:ロイス)?$/u.test(relation) ? 'Dロイス'
      : /^[EＥ](?:ロイス)?$/u.test(relation) ? 'Eロイス' : 'ロイス'
    const notes = [relation && !/^[DEＤＥ](?:ロイス)?$/u.test(relation) ? '関係：' + relation : '', fields.detail]
    return {
      ...fields, state, detail: notes.filter(Boolean).join('\n'),
      primaryEmotion: checked(source[prefix + 'EmoPosiCheck']) ? 'P' : checked(source[prefix + 'EmoNegaCheck']) ? 'N' : '',
    }
  })
}

function readItems(source: Source, prefix: string, fields: Readonly<Record<string, string>>): TableRow[] {
  return indexed(source, prefix).flatMap(key => {
    const row = readRow(source, key, { name: 'Name', kind: 'Type', detail: 'Note', ...fields })
    return row.name.trim() ? [{ ...row, stock: count(source[key + 'Stock']), experience: count(source[key + 'Exp']) }] : []
  })
}

export function convertYtSheetDx3rd(source: Source): SheetData | undefined {
  const name = (text(source.characterName) || text(source.name)).trim()
  const isDx3rd = ['syndrome1', 'sttTotalBody', 'lifepathAwaken', 'baseEncroach'].some(key => Object.hasOwn(source, key))
  if (!name || !isDx3rd) return

  const data: SheetData = {
    name, codeName: text(source.aka), nameReading: text(source.characterNameRuby), codeNameReading: text(source.akaRuby),
    spentExperience: count(source.expSpent) ?? count(source.history0Exp) ?? 0,
    creationRegulation: source.createType === 'C' ? 'コンストラクション' : 'フルスクラッチ',
    creationNotes: text(source.history0Note), stage: text(source.stage), works: text(source.works), cover: text(source.cover),
    age: count(source.age), gender: text(source.gender), zodiac: text(source.sign),
    height: number(source.height), weight: number(source.weight), bloodType: text(source.blood),
    syndromeOne: text(source.syndrome1), syndromeTwo: text(source.syndrome2), optionalSyndrome: text(source.syndrome3),
    syndromes: [text(source.syndrome1), text(source.syndrome2)].filter(Boolean).join(' / '),
    lifePathOrigin: text(source.lifepathOrigin), lifePathOriginNotes: text(source.lifepathOriginNote),
    lifePathExperience: text(source.lifepathExperience), lifePathExperienceNotes: text(source.lifepathExperienceNote),
    lifePathEncounter: text(source.lifepathEncounter), lifePathEncounterNotes: text(source.lifepathEncounterNote),
    awakening: text(source.lifepathAwaken), awakeningNotes: text(source.lifepathAwakenNote),
    impulse: text(source.lifepathImpulse), impulseNotes: text(source.lifepathImpulseNote),
    erosionAdjustment: integer(source.lifepathOtherEncroach) ?? 0,
    erosionAdjustmentNotes: text(source.lifepathOtherNote),
    erosionFixed: Number(checked(source.encroachFixed)), fixedErosion: count(source.encroachFixedValue),
    mutatedImpulse: Number(checked(source.lifepathUrgeCheck)), mutatedImpulseEffect: text(source.lifepathUrgeNote),
    maxHp: count(source.maxHpTotal), stock: integer(source.stockTotal), savings: integer(source.savingTotal),
    initiative: integer(source.initiativeTotal), combatMove: count(source.moveTotal), fullMove: count(source.dashTotal),
    personality: '', story: '', notes: '', equipment: [],
    skills: readSkills(source), effects: readEffects(source), lois: readLois(source),
    weapons: readItems(source, 'weapon', { skill: 'Skill', accuracy: 'Acc', attack: 'Atk', guard: 'Guard', range: 'Range' }),
    armor: readItems(source, 'armor', { initiative: 'Initiative', dodge: 'Dodge', armor: 'Armor' }),
    vehicles: readItems(source, 'vehicle', { skill: 'Skill', initiative: 'Initiative', attack: 'Atk', armor: 'Armor', dash: 'Dash' }),
    items: readItems(source, 'item', { skill: 'Skill' }),
    memories: Array.from({ length: 3 }, (_, index) => readRow(source, 'memory' + (index + 1), {
      relationship: 'Relation', name: 'Name', emotion: 'Emo', detail: 'Note',
    })).filter(row => Object.values(row).some(value => value.trim())),
    noteSections: [{ title: 'メモ', text: text(source.freeNote) }, { title: '履歴', text: text(source.freeHistory) }]
      .filter(row => row.text.trim()),
  }

  for (const ability of abilities) {
    const category = ability.toLowerCase()
    data['first' + ability] = count(source['sttSyn1' + ability])
    data['second' + ability] = count(source['sttSyn2' + ability])
    data['works' + ability] = Number(source.sttWorks === category)
    data['growth' + ability] = count(source['sttGrow' + ability]) ?? 0
    const total = count(source['sttTotal' + ability])
    data[category] = total
    if (total === null) data['adjust' + ability] = integer(source['sttAdd' + ability]) ?? 0
  }
  const normalized = withSyndromeAbilities(data)
  for (const ability of abilities) {
    data['adjust' + ability] = normalized['adjust' + ability]
    data[ability.toLowerCase()] = normalized[ability.toLowerCase()]
  }

  const sourceErosion = count(source.baseEncroach)
  if (data.erosionFixed === 1) data.fixedErosion ??= sourceErosion
  const erosion = lifePathErosion(data)
  if (data.erosionFixed !== 1 && sourceErosion !== null) {
    data.erosionAdjustment = (integer(data.erosionAdjustment) ?? 0) + sourceErosion - (integer(erosion.baseErosion) ?? 0)
  }
  Object.assign(data, lifePathErosion(data))
  data.combos = readCombos(source, data)
  return data
}

export function exportYtSheetDx3rd(sheet: Sheet) {
  const data = withDx3rdSheetData(sheet.data)
  if (typeof data.name !== 'string' || !data.name.trim()) throw new Error('キャラクター名を入力してください。')
  const result: Record<string, string | number> = {}
  function write(key: string, value: SheetData[string] | undefined) {
    if (typeof value === 'number') result[key] = value
    if (typeof value === 'string' && value !== '') {
      result[key] = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    }
  }
  function fields(prefix: string, row: SheetData, mapping: Record<string, string>) {
    for (const [key, suffix] of Object.entries(mapping)) write(prefix + suffix, row[key])
  }
  function rows(key: string): TableRow[] {
    const value = data[key]
    return Array.isArray(value) ? value : []
  }
  fields('', data, {
    name: 'characterName', nameReading: 'characterNameRuby', codeName: 'aka', codeNameReading: 'akaRuby',
    spentExperience: 'expSpent', creationNotes: 'history0Note', stage: 'stage', works: 'works', cover: 'cover',
    age: 'age', gender: 'gender', zodiac: 'sign', height: 'height', weight: 'weight', bloodType: 'blood',
    syndromeOne: 'syndrome1', syndromeTwo: 'syndrome2', optionalSyndrome: 'syndrome3',
    lifePathOrigin: 'lifepathOrigin', lifePathOriginNotes: 'lifepathOriginNote',
    lifePathExperience: 'lifepathExperience', lifePathExperienceNotes: 'lifepathExperienceNote',
    lifePathEncounter: 'lifepathEncounter', lifePathEncounterNotes: 'lifepathEncounterNote',
    awakening: 'lifepathAwaken', awakeningNotes: 'lifepathAwakenNote',
    impulse: 'lifepathUrge', impulseNotes: 'lifepathUrgeNote',
    erosionAdjustment: 'lifepathOtherEncroach', erosionAdjustmentNotes: 'lifepathOtherNote',
    erosionFixed: 'encroachFixed', fixedErosion: 'encroachFixedValue', baseErosion: 'baseEncroach',
    mutatedImpulse: 'lifepathUrgeCheck', mutatedImpulseEffect: 'lifepathUrgeNote',
    maxHp: 'maxHpTotal', stock: 'stockTotal', savings: 'savingTotal', initiative: 'initiativeTotal',
    combatMove: 'moveTotal', fullMove: 'dashTotal',
    maxHpAdjustment: 'maxHpAdd', stockAdjustment: 'stockAdd',
    initiativeAdjustment: 'initiativeAdd', combatMoveAdjustment: 'moveAdd',
  })
  write('playerName', sheet.profile?.playerName)
  write('createType', data.creationRegulation === 'コンストラクション' ? 'C' : 'F')
  for (const ability of abilities) {
    const category = ability.toLowerCase()
    write('sttSyn1' + ability, data['first' + ability])
    write('sttSyn2' + ability, data['second' + ability])
    write('sttGrow' + ability, data['growth' + ability])
    write('sttAdd' + ability, data['adjust' + ability])
    write('sttTotal' + ability, data[category])
    if (data['works' + ability] === 1) write('sttWorks', category)
  }
  const writeSkill = (suffix: string, row: TableRow) => {
    write('skill' + suffix, row.level)
    write('skillAdd' + suffix, row.modifier)
  }
  const skills = rows('skills')
  const skillName = (value: Cell) => String(value ?? '').normalize('NFKC').trim()
  for (const [suffix, , name] of fixedSkills) {
    const row = skills.find(row => skillName(row.name) === skillName(name))
    if (row) writeSkill(suffix, row)
  }
  for (const [suffix, , category] of additionalSkills) {
    const additional = skills.filter(row => skillName(row.name).startsWith(category + ':'))
    write('skill' + suffix + 'Num', additional.length)
    additional.forEach((row, i) => {
      const key = suffix + (i + 1)
      writeSkill(key, row)
      write('skill' + key + 'Name', String(row.name).replace(/^[^:：]+[:：]/, '').trim())
    })
  }
  const effects = rows('effects')
  const namedEffects = effects.filter(row => row.name)
  write('effectNum', namedEffects.length)
  namedEffects.forEach((row, i) => {
    const prefix = 'effect' + (i + 1)
    fields(prefix, row, { name: 'Name', timing: 'Timing', skill: 'Skill', difficulty: 'Dfclty', target: 'Target',
      range: 'Range', cost: 'Encroach', restriction: 'Restrict', detail: 'Note', level: 'Lv', experienceAdjustment: 'Exp' })
    write(prefix + 'Type', Object.keys(acquisition).find(key => acquisition[key] === row.acquisition))
  })
  const combos = groupComboConditions(rows('combos')).filter(group => group[0].name || group[0].combination || group[0].effectIds)
  write('comboNum', combos.length)
  combos.forEach((group, i) => {
    const row = group[0]
    const prefix = 'combo' + (i + 1)
    const ids = new Set(String(row.effectIds ?? '').split(' '))
    const combination = row.combination || formatCombination(effects.filter(effect => ids.has(String(effect.effectId))))
    const matched = combinationEffects(String(combination), effects)
    const common = automaticComboValues(matched)
    fields(prefix, Object.fromEntries(Object.entries({ ...common, ...row, combination }).map(([key, value]) =>
      [key, value === '' || value == null ? common[key] : value])), {
      name: 'Name', combination: 'Combo', timing: 'Timing', skill: 'Skill', difficulty: 'Dfclty', target: 'Target',
      range: 'Range', cost: 'Encroach', description: 'Note',
    })
    write(prefix + 'Manual', 1)
    const base = comboConditionBase(data, row.skill || common.skill)
    group.slice(0, maximumComboConditions).forEach((condition, j) => {
      const n = j + 1
      const auto = automaticComboValues(matched, comboLevelAdjustment(condition))
      const { ability, bonus } = comboCheckParts(condition, base, auto)
      const expression = String(bonus ?? '')
      const dx = expression.match(/^(?:\(([^)]*)\)|(-?\d+))DX(?:\+)?(.*)$/i)
      write(prefix + 'Condition' + n, condition.condition)
      write(prefix + 'Crit' + n, condition.critical || auto.critical)
      write(prefix + 'Atk' + n, condition.attack || auto.attack)
      const dice = addTerm(ability, dx?.[1] ?? dx?.[2])
      const fixed = dx?.[3] ?? expression
      write(prefix + 'Dice' + n, dice)
      write(prefix + 'DiceAdd' + n, dice)
      write(prefix + 'Fixed' + n, fixed)
      write(prefix + 'FixedAdd' + n, fixed)
    })
  })
  rows('lois').slice(0, 7).forEach((row, i) => {
    const prefix = 'lois' + (i + 1)
    fields(prefix, row, { name: 'Name', positive: 'EmoPosi', negative: 'EmoNega', detail: 'Note', state: 'State' })
    if (row.state === 'Dロイス' || row.state === 'Eロイス') write(prefix + 'Relation', row.state)
    if (row.state === 'Sロイス') write(prefix + 'S', 1)
    if (row.primaryEmotion === 'P') write(prefix + 'EmoPosiCheck', 1)
    if (row.primaryEmotion === 'N') write(prefix + 'EmoNegaCheck', 1)
  })
  function writeItems(items: TableRow[], prefix: string, mapping: Record<string, string>) {
    const namedItems = items.filter(row => row.name)
    write(prefix + 'Num', namedItems.length)
    namedItems.forEach((row, i) => fields(prefix + (i + 1), row, {
      name: 'Name', kind: 'Type', detail: 'Note', stock: 'Stock', experience: 'Exp', ...mapping,
    }))
  }
  writeItems(rows('weapons'), 'weapon', { skill: 'Skill', accuracy: 'Acc', attack: 'Atk', guard: 'Guard', range: 'Range' })
  writeItems(rows('armor'), 'armor', { initiative: 'Initiative', dodge: 'Dodge', armor: 'Armor' })
  writeItems(rows('vehicles'), 'vehicle', { skill: 'Skill', initiative: 'Initiative', attack: 'Atk', armor: 'Armor', dash: 'Dash' })
  writeItems([...rows('items'), ...rows('equipment')], 'item', { skill: 'Skill' })
  rows('memories').slice(0, 3).forEach((row, i) =>
    fields('memory' + (i + 1), row, { relationship: 'Relation', name: 'Name', emotion: 'Emo', detail: 'Note' }))
  const notes = rows('noteSections')
  write('freeHistory', notes.filter(row => row.title === '履歴').map(row => row.text).filter(Boolean).join('\n\n'))
  write('freeNote', notes.filter(row => row.title !== '履歴' && row.text)
    .map(row => row.title === 'メモ' ? row.text : `${row.title}\n${row.text}`).join('\n\n'))
  return result
}
