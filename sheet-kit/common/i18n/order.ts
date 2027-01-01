// Japanese copy is inline, so an explicit Japanese selection terminates the chain.
export function languageOrder<L extends string>(
  preference: string, browser: string, supported: Record<L, string>,
): (L | 'ja')[] {
  const order = new Set<L | 'ja'>()
  for (const tag of [preference, browser]) {
    const base = tag.toLowerCase().split('-')[0]
    if (base === 'ja') break
    if (base && Object.hasOwn(supported, base)) order.add(base as L)
  }
  order.add('ja')
  return [...order]
}
