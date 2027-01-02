import type { SheetData } from '../../common/core/contracts'
import { basic, calculate, combat } from './rules'

export default function token(data: SheetData) {
  const { stats, resources } = calculate(data)
  const labels = [...basic, ...combat]
  const statuses = resources.flatMap(({ name, total }) =>
    total === null ? [] : [{ label: name, value: total, max: total }])
  const params: { label: string; value: string }[] = []
  const commands: string[] = []
  let initiative: number | null = null
  stats.forEach(({ key, total }, index) => {
    if (total === null) return
    const label = labels[index]
    params.push({ label, value: String(total) })
    if (key === 'action') initiative = total
    else commands.push(`CF${total < 0 ? '' : '+'}${total} ${label}`)
  })
  return { statuses, params, commands, initiative }
}
