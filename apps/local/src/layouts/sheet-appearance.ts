import { reactive, watch, type InjectionKey } from 'vue'
import { palettes, type ColorMode, type PaletteName } from './sheet-palettes'

const key = 'GeneralTRPGSheets.appearance'
export const sheetThemeDefaults: InjectionKey<{ palette: PaletteName; mode: ColorMode }> = Symbol('sheetThemeDefaults')
const saved = readAppearance()

function readAppearance() {
  try { return JSON.parse(localStorage.getItem(key) ?? '{}') ?? {} }
  catch { return {} }
}

export const appearance = reactive<{ palette: PaletteName | ''; mode: ColorMode | '' }>({
  palette: Object.hasOwn(palettes, saved.palette) ? saved.palette : '',
  mode: saved.mode === 'light' || saved.mode === 'dark' ? saved.mode : '',
})

watch(appearance, value => {
  try { localStorage.setItem(key, JSON.stringify(value)) }
  catch { /* The preferences remain available for this session. */ }
})
