export const palettes = {
  '夜光': {
    light: ['#F1EEFF', '#E2DCF7', '#231E38', '#5944A5', '#AC2C60', '#E7E2F5', '#DBF1EB', '#E8E7EF'],
    dark: ['#161726', '#282942', '#F3F0FF', '#C0B5FF', '#FF86AC', '#0F101C', '#234640', '#333440'],
  },
  '警戒灯': {
    light: ['#F8F2E8', '#EBDDD0', '#302522', '#A12949', '#9A410D', '#EEE5D7', '#E2EECF', '#EBE6DF'],
    dark: ['#251C1A', '#422922', '#FFF1E3', '#FA8EAA', '#FFB479', '#1A1312', '#394729', '#3D3734'],
  },
  '残響': {
    light: ['#EFF2F9', '#E0E5F4', '#21283E', '#51439E', '#A22E66', '#E5E9F3', '#DDF4E7', '#E7E8ED'],
    dark: ['#181D2B', '#2D354B', '#F0F2FF', '#B8ADF9', '#F991BF', '#121622', '#20483B', '#343943'],
  },
  '青磁': {
    light: ['#EFF5F2', '#D9E9E2', '#19342E', '#20675C', '#A33149', '#E4EDE8', '#E8F0CD', '#E3E9E6'],
    dark: ['#132421', '#243C36', '#E7F9F2', '#8ADAC1', '#FF95A8', '#0D1A18', '#3A4B2C', '#34403C'],
  },
} as const
export type PaletteName = keyof typeof palettes
export type ColorMode = 'light' | 'dark'

export function paletteProperties(name: PaletteName, mode: ColorMode) {
  const [paper, heading, ink, accent, statusAccent, canvas, highlightSurface, inactiveSurface] = palettes[name][mode]
  return {
    '--canvas': canvas,
    '--paper': paper,
    '--heading': heading,
    '--ink': ink,
    '--accent': accent,
    '--status-accent': statusAccent,
    '--highlight-surface': highlightSurface,
    '--inactive-surface': inactiveSurface,
    '--accent-surface': 'color-mix(in srgb, var(--accent) 18%, var(--sheet-surface))',
  }
}
