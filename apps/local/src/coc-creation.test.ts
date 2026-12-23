import { expect, it } from 'vitest'
import { createValidator } from '@general-trpg-sheets/sheet-kit'
import { createBlankSheet, systems } from '@general-trpg-sheets/sheet-kit/systems'
import { derivedStats, rollAbility, skillBase, skillBudgets, skillValue, thresholds } from '../../../sheet-kit/systems/cthulhu/rules'

it('saves independent CoC editions with their own starting skills', () => {
  const classic = systems.find(system => system.id === 'coc6')!
  const modern = systems.find(system => system.id === 'coc7')!
  const sixth = createBlankSheet(classic)
  const seventh = createBlankSheet(modern)
  expect(createValidator(classic)(sixth)).toEqual([])
  expect(createValidator(modern)(seventh)).toEqual([])
  expect(createValidator(classic)(seventh)).not.toEqual([])
  expect(sixth.data.skills).toContainEqual(expect.objectContaining({ id: 'fist' }))
  expect(seventh.data.skills).toContainEqual(expect.objectContaining({ id: 'brawl' }))
  expect(sixth.data).not.toHaveProperty('luck')
  expect(seventh.data.luck).toBeNull()
})

it('uses the edition scale for rolls and derived characteristics', () => {
  const die = () => 3
  expect(rollAbility(6, 'edu', die)).toBe(12)
  expect(rollAbility(7, 'edu', die)).toBe(60)
  expect(rollAbility(7, 'luck', die)).toBe(45)
  const six = Object.fromEntries(derivedStats(6, { con: 11, siz: 14, str: 9, pow: 10 }).map(row => [row.key, row.value]))
  const seven = Object.fromEntries(derivedStats(7, { con: 55, siz: 70, str: 45, dex: 50, pow: 48, age: 42 }).map(row => [row.key, row.value]))
  expect(six).toMatchObject({ hp: 13, mp: 10, san: 50, luck: 50, db: '0' })
  expect(seven).toMatchObject({ hp: 12, mp: 9, san: 48, build: 0, move: 6 })
  expect(thresholds(53)).toEqual([26, 10])
})

it('calculates both occupation formulas and keeps blank abilities distinct from zero', () => {
  expect(skillBudgets(6, { edu: 14, int: 12, dex: 16 })).toMatchObject({ occupation: 280, interest: 120 })
  expect(skillBudgets(6, { edu: 14, int: 12, dex: 16, occupationFormula: 'dex' })).toMatchObject({ occupation: 300, interest: 120 })
  expect(skillBudgets(7, { edu: 70, int: 60, dex: 80 })).toMatchObject({ occupation: 280, interest: 120 })
  expect(skillBudgets(7, { edu: 70, int: 60, dex: 80, occupationFormula: 'dex' })).toMatchObject({ occupation: 300, interest: 120 })
  expect(skillBudgets(7, { edu: 70, int: 0, occupationFormula: 'dex' })).toMatchObject({ occupation: null, interest: 0 })
  const dodge = { id: 'dodge', base: null, occupation: 10, interest: 3, growth: 2, adjustment: -4 }
  expect(skillBase(6, dodge, { dex: 11 })).toBe(22)
  expect(skillValue(7, dodge, { dex: 55 })).toBe(38)
  expect(skillValue(7, dodge, { dex: null })).toBeNull()
})
