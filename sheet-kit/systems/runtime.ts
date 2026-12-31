// loadSystem resolves these modules before the synchronous editor and file converters run.
let dx: typeof import('./dx3rd/runtime') | undefined
let coc: typeof import('./cthulhu/runtime') | undefined

export function cocEdition(id: string) {
  if (id === 'coc6') return 6
  if (id === 'coc7') return 7
}

export async function loadRuntime(id: string) {
  if (id === 'dx3rd') dx = await import('./dx3rd/runtime')
  if (cocEdition(id)) coc = await import('./cthulhu/runtime')
}

export function dx3rdRuntime() {
  if (!dx) throw new Error('DX3rd が読み込まれていません')
  return dx
}

export function cocRuntime() {
  if (!coc) throw new Error('CoC が読み込まれていません')
  return coc
}
