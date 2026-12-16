import { describe, expect, it } from 'vitest'
import { comboCheckParts, comboConditionBase, comboLevelAdjustment, groupComboConditions } from '../../../sheet-kit/systems/dx3rd/combo-conditions'
import { automaticComboValues, combinationEffects, effectTotals, formatCombination, parseEffectFormula } from '../../../sheet-kit/systems/dx3rd/effect-formula'

describe('DX3rd effect formulas', () => {
  it('evaluates Lv, dice suffixes, parentheses and arithmetic', () => {
    expect(parseEffectFormula('+Lv*2+2dx +2D', 3)).toEqual({ fixed: 6, d: 2, dx: 2 })
    expect(parseEffectFormula('-lv + (Lv + 1)x2 / 2 + .5', 3)).toEqual({ fixed: 1.5, d: 0, dx: 0 })
    expect(parseEffectFormula('(lv+1)dx - 2d', 3)).toEqual({ fixed: 0, d: -2, dx: 4 })
  })

  it('adds computable contributions in DX, D and fixed order', () => {
    expect(effectTotals([
      { level: 2, critical: -1, attackEffect: 'lv*3 + 2D', checkEffect: '2dx-lv' },
      { level: 3, critical: '-Lv+1', attackEffect: 'lv+', checkEffect: 'lv*2 + 1DX' },
    ])).toEqual({ critical: -3, attack: '2D+6', check: '3DX+4', incomplete: true })
    expect(parseEffectFormula('1/0', 1)).toBeNull()
    expect(effectTotals([{ level: 3, critical: '2DX' }])).toMatchObject({ critical: 0, incomplete: true })
  })

  it('maps the effect totals to the automatic combo fields', () => {
    expect(automaticComboValues([
      { level: 2, critical: '-lv', attackEffect: 'lv*3 + 2D+1DX', checkEffect: '2dx-lv' },
    ])).toMatchObject({ critical: 8, attack: '1DX+2D+6', dice: 2, modifier: -2 })
  })

  it('shows the final critical value at each effect level', () => {
    const effects = [{ level: 1, critical: '-1' }, { level: 1, critical: '-Lv' }]
    expect(automaticComboValues(effects, 0).critical).toBe(8)
    expect(automaticComboValues(effects, 1).critical).toBe(7)
  })
})

describe('DX3rd combo text', () => {
  it('excludes easy effects from generated combinations and manual references', () => {
    const normal = { name: '残響', level: 1, checkEffect: '2DX' }
    const easy = { name: '微弱信号', level: 2, acquisition: 'イージー', checkEffect: '3DX' }
    expect(formatCombination([normal, easy])).toBe('《残響》')
    expect(combinationEffects('《微弱信号》 + 《残響》', [normal, easy])).toEqual([normal])
    expect(automaticComboValues([normal, easy]).dice).toBe(2)
    expect(automaticComboValues([easy])).toEqual({})
  })

  it('formats selected names and recognizes bracketed names within free text', () => {
    const effects = [{ name: '残響', level: 1 }, { name: '微弱信号', level: 2 }]
    expect(formatCombination(effects)).toBe('《残響》 + 《微弱信号》')
    expect(combinationEffects('攻撃で《微弱信号》《残響》を使用', effects)).toEqual([effects[1], effects[0]])
    expect(combinationEffects('残響 + 《未登録》 + 《残響》 + 《残響》', effects)).toEqual([effects[0]])
  })
})

describe('DX3rd combo properties', () => {
  it('uses the common timing and skill and the narrower comparable values', () => {
    expect(automaticComboValues([
      { timing: 'メジャーアクション', skill: '〈白兵〉〈射撃〉', difficulty: '対決', target: '範囲（選択）', range: '視界' },
      { timing: 'メジャー', skill: '<白兵>', difficulty: '対決', target: '範囲', range: '20m' },
      { skill: 'シンドローム', target: '3体', range: '10m' },
    ])).toMatchObject({ timing: 'メジャーアクション', skill: '<白兵>', difficulty: '対決', target: '範囲', range: '10m' })
  })

  it('prioritizes marked values and leaves conflicting timing and skills unsupplied', () => {
    expect(automaticComboValues([
      { timing: 'メジャー', skill: '白兵', target: '単体', range: '至近' },
      { timing: 'リアクション', skill: '射撃', target: '範囲（選択）*', range: '視界＊' },
    ])).toMatchObject({ timing: null, skill: null, target: '範囲（選択）', range: '視界' })
  })
})

describe('DX3rd combo conditions', () => {
  it('groups compatible legacy conditions and keeps distinct combos separate', () => {
    const below = { name: '残響', condition: '100%未満', attack: 14, cost: '5' }
    const above = { name: '残響', condition: '100%以上', attack: 16, cost: '5' }
    const different = { ...above, cost: '6' }
    expect(groupComboConditions([below, above, different])).toEqual([[below, above], [different]])
    expect(groupComboConditions([{ ...below, comboId: 'one' }, { ...above, comboId: 'two' }])).toHaveLength(2)
  })

  it('uses the current ability and skill bonuses for the optional base', () => {
    expect(comboConditionBase({
      body: 6,
      skills: [{ name: '白兵', level: 2, modifier: 1 }],
    }, '〈白兵〉')).toEqual({ dice: 6, modifier: 3 })
  })
})

describe('DX3rd combo check expressions', () => {
  const base = { dice: 6, modifier: 2 }
  const previous = { dice: 9, modifier: 2 }
  const effects = [{ level: 1, checkEffect: '2D+Lvdx' }]

  it.each([
    ['Lvd', 3, { fixed: 0, d: 3, dx: 0 }],
    ['Lvdx', 3, { fixed: 0, d: 0, dx: 3 }],
    ['２Ｄ ＋ ＬｖＤＸ', 3, { fixed: 0, d: 2, dx: 3 }],
    ['Lv×2d+Lvx2dx-1', 3, { fixed: -1, d: 6, dx: 6 }],
  ] as const)('parses %s at Lv %i', (formula, level, expected) => {
    expect(parseEffectFormula(formula, level)).toEqual(expected)
  })

  it.each([
    ['100%未満', null, '1DX+2D+2'],
    ['100%以上', null, '2DX+2D+2'],
    ['100%以上', 0, '1DX+2D+2'],
    ['160%以上', 2, '3DX+2D+2'],
  ] as const)('keeps the ability separate for %s with Lv adjustment %s', (condition, levelAdjustment, bonus) => {
    const row = { ...previous, condition, levelAdjustment }
    const auto = automaticComboValues(effects, comboLevelAdjustment(row))
    expect(comboCheckParts(row, base, auto)).toEqual({ ability: 6, bonus })
  })

  it('puts negative fixed modifiers after the DX and D terms', () => {
    const auto = automaticComboValues([...effects, { level: 2, checkEffect: 'Lvd-3' }])
    expect(comboCheckParts({}, base, auto)).toEqual({ ability: 6, bonus: '1DX+4D-1' })
  })

  it('uses manually edited parts and preserves legacy checks', () => {
    const auto = automaticComboValues(effects)
    expect(comboCheckParts({ checkBonus: '3+1D', abilityOverride: 10 }, base, auto)).toEqual({ ability: 10, bonus: '3+1D' })
    expect(comboCheckParts({ check: '10dx+3' }, base, auto)).toEqual({ ability: 10, bonus: '3' })
    expect(comboCheckParts(previous, {}, {})).toEqual({ ability: undefined, bonus: '9DX+2' })
  })
})
