import type { SheetData, ViewNode } from '../../common/core/contracts'

const awakeningValues: Readonly<Record<string, number>> = Object.freeze({
  死: 18, 憤怒: 17, 素体: 16, 感染: 14, 渇望: 17, 無知: 15, 犠牲: 16, 命令: 15,
  忘却: 17, 探求: 14, 償い: 18, 生誕: 17, 恐怖: 17, 救済: 16, 狂気: 15, 神命: 15, 実験: 18,
})

const impulseValues: Readonly<Record<string, number>> = Object.freeze({
  解放: 18, 吸血: 17, 飢餓: 14, 殺戮: 18, 破壊: 16, 加虐: 15, 嫌悪: 15,
  闘争: 16, 妄想: 14, 自傷: 16, 恐怖: 17, 憎悪: 18, 改変: 30,
})

const choices = { awakening: Object.keys(awakeningValues), impulse: Object.keys(impulseValues) }

export function configureLifePathFields(nodes: readonly ViewNode[]): ViewNode[] {
  return nodes.map(node => {
    if ('children' in node) return { ...node, children: configureLifePathFields(node.children) }
    if (node.type !== 'fieldRow') return node
    return {
      ...node,
      fields: node.fields.map(field => field.key === 'awakening' || field.key === 'impulse'
        ? { ...field, selectOptions: choices[field.key] }
        : field),
    }
  })
}

function lookup(values: Readonly<Record<string, number>>, choice: SheetData[string]): number | null {
  return typeof choice === 'string' && Object.hasOwn(values, choice) ? values[choice] : null
}

export function lifePathErosion(data: SheetData) {
  const awakening = lookup(awakeningValues, data.awakening)
  const impulse = lookup(impulseValues, data.impulse)
  const adjustment = typeof data.erosionAdjustment === 'number' ? data.erosionAdjustment : 0
  const fixed = data.erosionFixed === 1 && typeof data.fixedErosion === 'number' ? data.fixedErosion : null
  return {
    awakeningErosion: awakening,
    impulseErosion: impulse,
    baseErosion: Math.max(0, fixed ?? ((awakening ?? 0) + (impulse ?? 0) + adjustment)),
  }
}

export function updateLifePathErosion(data: SheetData, changedKey: string) {
  if (changedKey === 'awakening' || changedKey === 'impulse' || changedKey === 'erosionAdjustment'
    || changedKey === 'erosionFixed' || changedKey === 'fixedErosion' || changedKey === 'erosionAdjustmentNotes') {
    Object.assign(data, lifePathErosion(data))
  }
}
