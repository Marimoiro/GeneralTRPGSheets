// loadSystem resolves these modules before the synchronous editor and file converters run.
import type { SheetData } from '../common/core/contracts'

type TokenFields = (data: SheetData) => {
  statuses: { label: string; value: number; max: number }[]
  params: { label: string; value: string }[]
  initiative: number | null
  commands: string[]
}
const tokenModules = import.meta.glob<TokenFields>('./*/token.ts', { import: 'default' })
type PrepareData = (data: SheetData, creating: boolean) => void
const prepareModules = import.meta.glob<PrepareData>('./*/prepare.ts', { import: 'default' })
const preparers = new Map<string, PrepareData>()
export const prepareSystemData = (id: string, data: SheetData, creating: boolean) => preparers.get(id)?.(data, creating)
const tokenBuilders = new Map<string, TokenFields>()
export const tokenBuilder = (id: string) => tokenBuilders.get(id)
export const hasTokenBuilder = (id: string) => Object.hasOwn(tokenModules, './' + id + '/token.ts')

let dx: typeof import('./dx3rd/runtime') | undefined
let coc: typeof import('./cthulhu/runtime') | undefined
let cfsc: typeof import('./cfsc/rules') | undefined

export function cocEdition(id: string) {
  if (id === 'coc6') return 6
  if (id === 'coc7') return 7
}

export async function loadRuntime(id: string) {
  const path = './' + id + '/prepare.ts'
  if (Object.hasOwn(prepareModules, path)) preparers.set(id, await prepareModules[path]())
  if (hasTokenBuilder(id)) tokenBuilders.set(id, await tokenModules['./' + id + '/token.ts']())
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
