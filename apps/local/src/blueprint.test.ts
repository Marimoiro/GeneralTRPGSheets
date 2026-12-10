import { describe, expect, it } from 'vitest'
import { createValidator, type ViewNode } from '@general-trpg-sheets/sheet-kit'
import { systems } from '@general-trpg-sheets/sheet-kit/systems'

function boundKeys(nodes: readonly ViewNode[]): string[] {
  return nodes.flatMap(node => {
    if ('children' in node) return boundKeys(node.children)
    if (node.type === 'parameters') return node.fields.map(field => field.key)
    return [node.key]
  })
}

describe('付属の Blueprint', () => {
  it('別々のデータ構造を同じ入口から読み込む', () => {
    expect(systems.map(system => system.id)).toEqual(['adventurer', 'dx3rd', 'investigator'])
    expect(systems.find(system => system.id === 'adventurer')?.initialData).toHaveProperty('skills')
    expect(systems.find(system => system.id === 'dx3rd')?.initialData).toHaveProperty('effects')
    expect(systems.find(system => system.id === 'investigator')?.initialData).toHaveProperty('clues')
  })

  for (const system of systems) {
    const validate = createValidator(system)
    const sheet = { systemId: system.id, blueprintVersion: system.version, data: system.initialData }
    it(`${system.id}: 初期データと両ビューの参照が一致する`, () => {
      expect(validate(sheet)).toEqual([])
      for (const key of boundKeys([...system.editView, ...system.displayView])) {
        expect(Object.hasOwn(sheet.data, key)).toBe(true)
      }
    })
    it(`${system.id}: 不正なデータと互換性のない版を拒否する`, () => {
      expect(validate({ ...sheet, data: { ...sheet.data, name: 123 } })).not.toEqual([])
      expect(validate({ ...sheet, blueprintVersion: system.version + 1 })).not.toEqual([])
    })
  }
})
