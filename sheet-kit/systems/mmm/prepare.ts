import type { SheetData, TableRow } from '../../common/core/contracts'
import { classData, type ClassData } from './classes'
import { abilities, battle, calculate, defenses } from './rules'

function requiredPower(entry: ClassData): TableRow {
  return {
    autoClass: entry.name, source: entry.name, name: entry.requiredPower,
    level: 1, kind: '必', timing: '常時', check: '自動成功', difficulty: 'なし',
    target: '自身', range: 'なし', cost: 'なし', uses: 'なし', detail: '',
    ...entry.powerFields,
  }
}

const initialPowerSlots = 4

function isBlankPower(row: TableRow) {
  return Object.entries(row).every(([key, value]) =>
    value == null || value === '' || (key === 'level' && value === 1))
}

export function syncPowers(classes: TableRow[], current: SheetData[string]): TableRow[] {
  const rows = Array.isArray(current) ? current : []
  // 取得元や種別の手入力に影響されないよう、自動行だけを内部キーで照合する。
  const previous = new Map(rows.filter(row => row.autoClass).map(row => [row.autoClass, row]))
  const selected = new Set(classes.map(row => String(row.name ?? '').trim()))
  const powers: TableRow[] = []
  for (const name of selected) {
    const entry = classData.find(c => c.name === name)
    if (!entry) continue
    const row = previous.get(name) ?? requiredPower(entry)
    powers.push(String(row.page ?? '').trim() ? row : { ...row, page: '書架P' + entry.bookPage })
  }
  // 新しい必須特技は未入力の枠を使い、手入力済みの行は残す。
  const manual = rows.filter(row => !row.autoClass)
  let needed = powers.length - (rows.length - manual.length)
  for (let i = manual.length - 1; i >= 0 && needed > 0; i--) {
    if (isBlankPower(manual[i])) {
      manual.splice(i, 1)
      needed--
    }
  }
  const result = [...powers, ...manual]
  if (rows.length >= initialPowerSlots) {
    while (result.length < initialPowerSlots) result.push({ level: 1 })
  }
  return result
}

export default function prepare(data: SheetData, creating: boolean) {
  if (creating || data.startingLevel == null) data.startingLevel = 3
  if (creating) data.linkLevelXp = 1
  const legacy: TableRow = {}
  for (const key of Object.keys(battle)) {
    const value = data[key + 'Power']
    if (typeof value === 'number' && value !== 0) legacy[key] = value
    delete data[key + 'Power']
  }
  for (const key of [...Object.keys(battle), ...Object.keys(defenses)]) {
    const value = data[key + 'Mod']
    if (typeof value === 'number' && value !== 0) legacy[key] = Number(legacy[key] ?? 0) + value
    delete data[key + 'Mod']
  }
  if (Object.keys(legacy).length) {
    const modifiers = Array.isArray(data.powerModifiers) ? data.powerModifiers : []
    data.powerModifiers = [{ name: '旧シートの補正', ...legacy }, ...modifiers]
  }
  // 旧シートの単独の＋1はボーナスに、それ以外の配分は合計を保ってその他補正に移す。
  const keys = Object.keys(abilities)
  const allocated = keys.filter(key => data[key + 'Allocation'])
  for (const key of keys) {
    const value = data[key + 'Allocation']
    if (value === 1 && allocated.length === 1 && !data.creationBonus) data.creationBonus = key
    else if (typeof value === 'number' && value) data[key + 'Mod'] = Number(data[key + 'Mod'] ?? 0) + value
    delete data[key + 'Allocation']
  }
  // 旧形式では基本剥離値を合計で保存していた。初回読込時だけ差分に直す。
  if (typeof data.erosion === 'number' && data.erosionMod == null) {
    data.erosionMod = calculate(data).erosionMod
  }
  delete data.erosion
  // 旧形式で手入力された合計値は、各副能力値の現在の基準値との差分に変換する。
  const resources = ['hp', 'mp', 'movement', 'sprint', 'funds', 'wealth']
  if (resources.some(key => typeof data[key] === 'number')) {
    const { secondary } = calculate(data)
    for (const key of resources) {
      if (typeof data[key] === 'number') data[key + 'Mod'] = secondary[key + 'Mod']
      delete data[key]
    }
  }
  if (creating) {
    data.equipment = ['右手', '左手', '防具', 'アクセ', '特技/他'].map(slot => ({
      slot, equipped: 1, kind: slot === '防具' ? '防具' : slot === 'アクセ' ? 'ｱｸｾｻﾘ' : '',
    }))
    data.specials = Array.from({ length: 3 }, () => ({}))
    data.powers = Array.from({ length: initialPowerSlots }, () => ({ level: 1 }))
  }
  if (Array.isArray(data.classes)) data.powers = syncPowers(data.classes, data.powers)
  if (creating) data.connections = Array.from({ length: 3 }, () => ({
    name: '', fixed: '', lost: '', relation: '', detail: '',
  }))
}
