import type { SheetData, ViewNode } from '../../common/core/contracts'

type AbilityValues = readonly [number, number, number, number]

const modifiers: Readonly<Record<string, AbilityValues>> = {
  エンジェルハィロゥ: [0, 3, 1, 0],
  バロール: [0, 1, 2, 1],
  ブラックドッグ: [2, 1, 1, 0],
  'ブラム＝ストーカー': [1, 2, 1, 0],
  キュマイラ: [3, 0, 0, 1],
  エグザイル: [2, 1, 0, 1],
  ハヌマーン: [1, 1, 1, 1],
  モルフェウス: [1, 2, 0, 1],
  ノイマン: [0, 0, 3, 1],
  オルクス: [0, 1, 1, 2],
  サラマンダー: [2, 0, 1, 1],
  ソラリス: [0, 0, 1, 3],
  ウロボロス: [1, 1, 2, 0],
  ミストルティン: [2, 2, 0, 0],
  グレイプニル: [1, 0, 2, 1],
  アザトース: [1, 0, 3, 0],
}
const syndromeNames = Object.keys(modifiers)
const abilities = ['Body', 'Sense', 'Mind', 'Social'] as const
const additions = ['works', 'growth', 'adjust'] as const
const worksKeys = abilities.map(ability => 'works' + ability)
const additionKeys = additions.flatMap(prefix => abilities.map(ability => prefix + ability))

export function configureSyndromeFields(nodes: readonly ViewNode[]): ViewNode[] {
  return nodes.map(node => {
    if ('children' in node) return { ...node, children: configureSyndromeFields(node.children) }
    if (node.type === 'fieldRow' && node.selection && !node.selection.readonly) {
      return { ...node, selection: { ...node.selection, suggestions: syndromeNames } }
    }
    return node
  })
}

function mainSyndromes(data: SheetData) {
  const previous = typeof data.syndromes === 'string' ? data.syndromes.split(/\s*[/／]\s*/, 2) : []
  const first = data.syndromeOne ?? previous[0] ?? ''
  return [
    first,
    data.syndromeTwo ?? previous[1] ?? '',
  ] as const
}

export function withSyndromeAbilities(data: SheetData): SheetData {
  const [syndromeOne, syndromeTwo] = mainSyndromes(data)
  const breed = !syndromeOne ? ''
    : !syndromeTwo ? 'ピュアブリード'
    : data.optionalSyndrome ? 'トライブリード'
    : syndromeOne === syndromeTwo ? 'ピュアブリード' : 'クロスブリード'
  const first = syndromeValues(syndromeOne)
  const second = syndromeTwo ? syndromeValues(syndromeTwo) : first
  const firstCustom = Boolean(syndromeOne && !first)
  const secondCustom = Boolean(syndromeTwo && !second)
  const values = abilities.flatMap((ability, index) => {
    const originalFirst = data['first' + ability]
    const originalSecond = data['second' + ability]
    const firstValue = first?.[index] ?? (firstCustom && typeof originalFirst === 'number' ? originalFirst : null)
    const secondValue = syndromeTwo
      ? second?.[index] ?? (secondCustom && typeof originalSecond === 'number' ? originalSecond : null)
      : firstValue
    const storedTotal = data[ability.toLowerCase()]
    const subtotal = (firstValue ?? 0) + (secondValue ?? 0)
      + numeric(data['works' + ability]) + numeric(data['growth' + ability])
    const savedAdjustment = data['adjust' + ability]
    const adjustment = typeof savedAdjustment === 'number'
      ? savedAdjustment + numeric(data['creation' + ability])
      : typeof storedTotal === 'number' ? storedTotal - subtotal : 0
    const hasTotal = typeof storedTotal === 'number' || firstValue !== null || secondValue !== null
      || subtotal !== 0 || adjustment !== 0
    return [
      ['first' + ability, firstValue],
      ['second' + ability, secondValue],
      ['works' + ability, data['works' + ability] ?? 0],
      ['growth' + ability, data['growth' + ability] ?? 0],
      ['adjust' + ability, adjustment],
      [ability.toLowerCase(), hasTotal ? subtotal + numeric(adjustment) : null],
    ]
  })
  return {
    ...data,
    breed,
    firstSyndromeCustom: Number(firstCustom),
    secondSyndromeCustom: Number(secondCustom),
    syndromeOne,
    syndromeTwo,
    ...Object.fromEntries(values),
  }
}

function syndromeValues(name: SheetData[string]): AbilityValues | undefined {
  return typeof name === 'string' && Object.hasOwn(modifiers, name) ? modifiers[name] : undefined
}

function numeric(value: SheetData[string]) {
  return typeof value === 'number' ? value : 0
}

export function affectsAbilityTotals(key: string) {
  return key === 'syndromeOne' || key === 'syndromeTwo' || key === 'optionalSyndrome' || additionKeys.includes(key)
    || /^(first|second)(Body|Sense|Mind|Social)$/.test(key)
}

export function updateSyndromeSelection(data: SheetData, key: string, value: SheetData[string]) {
  const updatesTotal = affectsAbilityTotals(key)
  if (updatesTotal) {
    const previous = withSyndromeAbilities(data)
    for (const ability of abilities) {
      data['adjust' + ability] = previous['adjust' + ability]
      delete data['creation' + ability]
    }
  }

  if (key === 'syndromeOne' || key === 'syndromeTwo') {
    const [first, second] = mainSyndromes(data)
    data.syndromeOne = key === 'syndromeOne' ? value : first
    data.syndromeTwo = key === 'syndromeTwo' ? value : second
    data.syndromes = [data.syndromeOne, data.syndromeTwo].filter(Boolean).join(' / ')
  } else if (worksKeys.includes(key)) {
    for (const worksKey of worksKeys) data[worksKey] = Number(worksKey === key)
  } else {
    data[key] = value
  }

  if (updatesTotal) {
    const next = withSyndromeAbilities(data)
    data.breed = next.breed
    for (const ability of abilities) data[ability.toLowerCase()] = next[ability.toLowerCase()]
  }
}
