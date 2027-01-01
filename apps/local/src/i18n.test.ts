import { expect, it } from 'vitest'
import { languageOrder } from '../../../sheet-kit/common/i18n/order'
import { createBlankSheet, systems } from './testSystems'

const supported = { ja: '日本語', en: 'English', fr: 'Français' }

it('sets the initial title and name only for the new sheet', () => {
  const blueprint = systems.find(system => system.id === 'session')!
  const english = createBlankSheet(blueprint, 'New sheet')
  const japanese = createBlankSheet(blueprint)
  expect(english.profile?.title).toBe('New sheet')
  expect(english.data.name).toBe('New sheet')
  expect(japanese.profile?.title).toBe('新規シート')
  expect(japanese.data.name).toBe('新規シート')
})

it.each([
  ['fr', 'en-US', ['fr', 'en', 'ja']],
  ['auto', 'en-GB', ['en', 'ja']],
  ['en', 'en-US', ['en', 'ja']],
  ['ja', 'en-US', ['ja']],
  ['en', 'ja-JP', ['en', 'ja']],
  ['auto', 'de-DE', ['ja']],
  ['unknown', 'fr-CA', ['fr', 'ja']],
] as const)('language preference %s with browser %s', (preference, browser, expected) => {
  expect(languageOrder(preference, browser, supported)).toEqual(expected)
})
