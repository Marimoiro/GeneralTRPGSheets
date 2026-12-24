import { parse } from 'yaml'
import type { Blueprint, ViewNode } from '../common/core/contracts'
import { configureLifePathFields } from './dx3rd/life-path'
import { configureSyndromeFields } from './dx3rd/abilities'
import { cocEdition } from './cthulhu/rules'
import { defaultSkills } from './cthulhu/skills'
export { convertYtSheetDx3rd, exportYtSheetDx3rd } from './dx3rd/ytsheet-import'
export { createCcfoliaToken } from './ccfolia'
export { resolveDx3rdTable } from './dx3rd/table-renderer'
export { updateLifePathErosion } from './dx3rd/life-path'
export { initializeLoisSlots } from './dx3rd/lois'
export { updateSyndromeSelection, withSyndromeAbilities } from './dx3rd/abilities'
export { ensureEffectIds, initializeEffects } from './dx3rd/effects'
export { initializeInventory } from './dx3rd/inventory'
export { initializeSecondaryAbilities, updateDx3rdSheetData, withDx3rdSheetData } from './dx3rd/secondary-abilities'
export { createBlankSheet, prepareSheet } from './sheet-data'

const modules = import.meta.glob('./*/*.json', { eager: true, import: 'default' })
const definitions = import.meta.glob<string>(
  ['./*/schema.yml', './*/view.yml', './*/edit.view.yml', './*/display.view.yml'],
  { eager: true, query: '?raw', import: 'default' },
)
export const systems: Blueprint[] = Object.keys(modules)
  .filter(path => path.endsWith('/system.json'))
  .sort()
  .map(path => {
    const dir = path.slice(0, -'system.json'.length)
    const meta = modules[path] as Pick<Blueprint, 'id' | 'name' | 'category' | 'version' | 'initialData'>
    const yaml = definitions[dir + 'schema.yml']
    const schema = yaml === undefined ? modules[dir + 'schema.json'] : parse(yaml)
    const viewYaml = definitions[dir + 'view.yml']
    const sharedView = viewYaml === undefined ? undefined : parse(viewYaml)
    const editYaml = definitions[dir + 'edit.view.yml']
    const displayYaml = definitions[dir + 'display.view.yml']
    const editView = editYaml === undefined ? modules[dir + 'edit.view.json'] ?? sharedView : parse(editYaml)
    const displayView = displayYaml === undefined ? modules[dir + 'display.view.json'] ?? sharedView : parse(displayYaml)
    if (!schema || typeof schema !== 'object' || Array.isArray(schema) || !Array.isArray(editView) || !Array.isArray(displayView)) {
      throw new Error(`Blueprint が揃っていません: ${dir}`)
    }
    const editNodes = editView as ViewNode[]
    const edition = cocEdition(meta.id)
    return {
      ...meta,
      initialData: edition ? { ...meta.initialData, skills: defaultSkills(edition) } : meta.initialData,
      schema,
      editView: meta.id === 'dx3rd' ? configureSyndromeFields(configureLifePathFields(editNodes)) : editNodes,
      displayView: displayView as ViewNode[],
    }
  })
