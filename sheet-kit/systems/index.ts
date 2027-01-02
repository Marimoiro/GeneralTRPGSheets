import { parse } from 'yaml'
import type { Blueprint, SheetData, ViewNode } from '../common/core/contracts'
import { cocEdition, cocRuntime, dx3rdRuntime, loadRuntime } from './runtime'
export { dx3rdRuntime, hasTokenBuilder } from './runtime'
export { createCcfoliaToken } from './ccfolia'
export { createBlankSheet, prepareSheet } from './sheet-data'

type Metadata = Pick<Blueprint, 'id' | 'name' | 'category' | 'version'> & { shortName?: string; description?: string }
export interface SystemAbout {
  description?: string
  edition?: string
  rights: string
  website?: string
  quote?: string
  source?: string
  credit?: string
}
const descriptions = import.meta.glob<SystemAbout>('./*/about.json', { import: 'default' })
export function systemAbout(id: string) {
  const path = `./${id}/about.json`
  return Object.hasOwn(descriptions, path) ? descriptions[path] : undefined
}

const headers = import.meta.glob<Metadata>('./*/system.json', { eager: true, import: 'default' })
export const systemCatalog = Object.keys(headers).sort().map(path => headers[path])
const json = import.meta.glob(['./*/initial.json', './*/schema.json', './*/*.view.json'], { import: 'default' })
const yaml = import.meta.glob<string>(['./*/schema.yml', './*/view.yml', './*/*.view.yml'], { query: '?raw', import: 'default' })

async function definition(path: string) {
  const source = yaml[path + '.yml']
  return source ? parse(await source()) : json[path + '.json']?.()
}

function characterView(nodes: ViewNode[]): ViewNode[] {
  if (nodes.some(node => node.type === 'slot' && node.key === 'memoHistory')) return nodes
  return [...nodes, { type: 'slot', key: 'memoHistory' }]
}

export async function loadSystem(id: string): Promise<Blueprint> {
  const meta = systemCatalog.find(system => system.id === id)
  if (!meta) throw new Error(`未登録のシステムです: ${id}`)
  const dir = `./${id}/`
  const [initial, schema, shared, edit, display] = await Promise.all([
    definition(dir + 'initial'), definition(dir + 'schema'), definition(dir + 'view'),
    definition(dir + 'edit.view'), definition(dir + 'display.view'), loadRuntime(id),
  ])
  const editView = edit ?? shared
  const displayView = display ?? shared
  if (!initial || !schema || typeof schema !== 'object' || Array.isArray(schema) || !Array.isArray(editView) || !Array.isArray(displayView)) {
    throw new Error(`Blueprint が揃っていません: ${dir}`)
  }
  const initialData = initial as SheetData
  const withDefaults = (nodes: ViewNode[]) => Array.isArray(initialData.history) ? characterView(nodes) : nodes
  const edition = cocEdition(id)
  const dx = id === 'dx3rd' ? dx3rdRuntime() : undefined
  return {
    ...meta,
    initialData: edition ? { ...initialData, skills: cocRuntime().defaultSkills(edition) } : initialData,
    schema,
    editView: withDefaults(dx ? dx.configureSyndromeFields(dx.configureLifePathFields(editView as ViewNode[])) : editView),
    displayView: withDefaults(displayView),
  }
}
