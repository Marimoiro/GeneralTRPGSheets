import type { SheetData } from '../../common/core/contracts'

const initialSlotCount = 7
const defaultState = 'ロイス'

export function initializeLoisSlots(data: SheetData, { fillSlots = true } = {}) {
  if (!Array.isArray(data.lois)) return
  data.lois = data.lois.map(row => row.state === '' ? { ...row, state: defaultState } : row)
  if (!fillSlots || data.loisSlotsInitialized === 1) return
  const emptySlots = Array.from({ length: Math.max(0, initialSlotCount - data.lois.length) }, () => ({
    name: '', primaryEmotion: '', positive: '', negative: '', state: defaultState, detail: '',
  }))
  data.lois = [...data.lois, ...emptySlots]
  data.loisSlotsInitialized = 1
}
