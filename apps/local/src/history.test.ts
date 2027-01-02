import { expect, it } from 'vitest'
import { createValidator } from '@general-trpg-sheets/sheet-kit'
import { createBlankSheet, systems } from './testSystems'

it.each(['srs', 'mmm', 'dx3rd', 'cfsc', 'coc6', 'coc7'])('%s はメモの次に開閉できる履歴があり、旧データも読める', id => {
  const system = systems.find(s => s.id === id)!
  for (const view of [system.editView, system.displayView]) {
    const slots = view.filter(node => node.type === 'slot' && node.key === 'memoHistory')
    expect(slots).toHaveLength(1)
    const slot = view.at(-1)
    expect(slot).toBe(slots[0])
    if (slot?.type !== 'slot') throw new Error('履歴スロットがありません')
    expect((slot.columns ?? []).map(column => column.key)).toEqual(
      id === 'coc6' || id === 'coc7' ? [] : ['earned', 'spent'],
    )
  }
  const sheet = createBlankSheet(system)
  const validate = createValidator(system)
  expect(sheet.data.history).toEqual([])
  expect(sheet.data.historyNotes).toBe('')
  delete sheet.data.historyNotes
  delete sheet.data.history
  expect(validate(sheet)).toEqual([])
  sheet.data.history = [{ date: '2027-01-01', detail: '第一話', earned: 10, spent: 2 }]
  sheet.data.historyNotes = '過去の出来事'
  expect(validate(sheet)).toEqual([])
})
