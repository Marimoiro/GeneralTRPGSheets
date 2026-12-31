import { parse } from 'yaml'
import { palettes, type ColorMode, type PaletteName } from '../common/ui/sheet-palettes'

export interface SheetLayoutSettings {
  theme: { palette: PaletteName; mode: ColorMode }
  width: 'standard' | 'wide'
  initialView: 'edit' | 'display'
  heading: 'sheetName' | 'characterName'
}

const definitions = import.meta.glob<string>('./*/layout.yml', {
  query: '?raw', import: 'default',
})

export async function loadSheetLayout(systemId: string): Promise<SheetLayoutSettings | undefined> {
  const source = definitions[`./${systemId}/layout.yml`]
  if (source === undefined) return undefined

  const config = parse(await source()) as Partial<SheetLayoutSettings> | null
  const { palette, mode } = config?.theme ?? {}
  const width = config?.width ?? 'standard'
  const initialView = config?.initialView ?? 'edit'
  const heading = config?.heading ?? 'sheetName'
  if (typeof palette !== 'string' || !Object.hasOwn(palettes, palette) ||
      (mode !== 'light' && mode !== 'dark') || (width !== 'standard' && width !== 'wide') ||
      (initialView !== 'edit' && initialView !== 'display') ||
      (heading !== 'sheetName' && heading !== 'characterName')) {
    throw new Error(`レイアウトの設定が正しくありません: ${systemId}/layout.yml`)
  }
  return { theme: { palette, mode }, width, initialView, heading }
}

export { paletteProperties, palettes, type ColorMode, type PaletteName } from '../common/ui/sheet-palettes'
