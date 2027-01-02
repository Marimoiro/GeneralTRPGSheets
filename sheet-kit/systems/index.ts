import { parse } from 'yaml'
import type { Blueprint, Sheet, SheetData, ViewNode } from '../common/core/contracts'
import { cocEdition, cocRuntime, dx3rdRuntime, loadRuntime } from './runtime'
export { dx3rdRuntime, hasTokenBuilder } from './runtime'
export { createCcfoliaToken } from './ccfolia'
export { createBlankSheet, prepareSheet } from './sheet-data'

type Metadata = Pick<Blueprint, 'id' | 'name' | 'category' | 'version'> & {
  shortName?: string
  description?: string
}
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
const presetFiles = import.meta.glob<Sheet>('./*/presets/*.sheet.json', { import: 'default' })

function presetPaths(id: string) {
  const dir = `./${id}/presets/`
  return Object.keys(presetFiles).filter(path => path.startsWith(dir)).sort()
}

export function hasPresets(id: string) {
  return presetPaths(id).length > 0
}

export async function systemPresets(id: string) {
  return Promise.all(presetPaths(id).map(async path => {
    const { data, profile } = await presetFiles[path]()
    const key = path.slice(`./${id}/presets/`.length, -'.sheet.json'.length)
    const name = String(data.name ?? '').trim() || profile?.title?.trim() || '名称未設定'
    return { key, name }
  }))
}

export async function loadPreset(blueprint: Blueprint, key: string): Promise<Sheet> {
  const path = `./${blueprint.id}/presets/${key}.sheet.json`
  if (!Object.hasOwn(presetFiles, path)) throw new Error('サンプルがありません。')
  const { systemId, blueprintVersion, data, profile } = await presetFiles[path]()
  if (systemId !== blueprint.id || blueprintVersion !== blueprint.version) throw new Error('サンプルの版が一致しません。')
  return { systemId, blueprintVersion, data: structuredClone(data), profile: { title: profile?.title ?? String(data.name) } }
}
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
