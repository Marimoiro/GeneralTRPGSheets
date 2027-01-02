// loadSystem resolves these modules before the synchronous editor and file converters run.
import type { Blueprint, Sheet, SheetData } from '../common/core/contracts'

type PrepareData = (data: SheetData, creating: boolean) => void
const prepareModules = import.meta.glob<PrepareData>('./*/prepare.ts', { import: 'default' })
const preparers = new Map<string, PrepareData>()
export const prepareSystemData = (id: string, data: SheetData, creating: boolean) => preparers.get(id)?.(data, creating)
let dx: typeof import('./dx3rd/runtime') | undefined
let coc: typeof import('./cthulhu/runtime') | undefined
let cfsc: typeof import('./cfsc/rules') | undefined

export function cocEdition(id: string) {
  if (id === 'coc6') return 6
  if (id === 'coc7') return 7
}

type FormatModule = readonly ExternalFormat[]
export type ExternalFormat = {
  label: string
  suffix: string
  exportNote?: string
} & (
  | { id: string; archive: (sheet: Sheet) => Promise<Blob> }
  | { id: string; serialize: (sheet: Sheet) => string; exportAction?: string; parse?: (source: Record<string, unknown>) => SheetData | undefined }
)
const formatModules = import.meta.glob<FormatModule>('./*/formats.ts', { import: 'default' })
const formats = new Map<string, FormatModule>()
export const systemFormats = (id: string) => formats.get(id) ?? []

type Configure = (blueprint: Blueprint) => Blueprint
const configurations = import.meta.glob<Configure>('./*/configure.ts', { import: 'default' })
const configure = new Map<string, Configure>()
export function configureBlueprint(blueprint: Blueprint) {
  return configure.get(blueprint.id)?.(blueprint) ?? blueprint
}

export async function loadRuntime(id: string) {
  const loadFormats = formatModules['./' + id + '/formats.ts']
  const loadConfig = configurations['./' + id + '/configure.ts']
  if (loadFormats) formats.set(id, await loadFormats())
  if (loadConfig) configure.set(id, await loadConfig())
  const path = './' + id + '/prepare.ts'
  if (Object.hasOwn(prepareModules, path)) preparers.set(id, await prepareModules[path]())
  if (id === 'cfsc') cfsc = await import('./cfsc/rules')
  if (id === 'dx3rd') dx = await import('./dx3rd/runtime')
  if (cocEdition(id)) coc = await import('./cthulhu/runtime')
}

export function cfscRuntime() {
  if (!cfsc) throw new Error('カオスフレアが読み込まれていません')
  return cfsc
}

export function dx3rdRuntime() {
  if (!dx) throw new Error('DX3rd が読み込まれていません')
  return dx
}

export function cocRuntime() {
  if (!coc) throw new Error('CoC が読み込まれていません')
  return coc
}
