import type { SheetData } from '../../common/core/contracts'
import { calculate } from './rules'

export default function token(data: SheetData) {
  const { basic, combat, resources, erosion } = calculate(data)
  const statuses = [
    { label: 'HP', value: resources.hp, max: resources.hp },
    { label: 'MP', value: resources.mp, max: resources.mp },
  ]
  if (erosion !== null) statuses.push({ label: '剥離値', value: erosion, max: 0 })
  const params = [
    ...basic.map(stat => ({ label: stat.label, value: String(stat.bonus) })),
    ...combat.map(stat => ({ label: stat.label, value: String(stat.total) })),
  ]
  const checks = new Set(['hit', 'dodge', 'magic', 'resist'])
  const commands = params.filter(p => basic.some(s => s.label === p.label)
    || combat.some(s => s.label === p.label && checks.has(s.key)))
    .map(p => '2D6' + (Number(p.value) >= 0 ? '+' : '') + p.value + ' ' + p.label)
  for (const plan of Array.isArray(data.plans) ? data.plans : []) {
    const roll = String(plan.command ?? '').trim()
    if (roll) commands.push((roll + ' ' + (plan.name ?? '')).trim().replace(/\s+/g, ' '))
  }
  return { statuses, params, commands, initiative: combat.find(stat => stat.key === 'action')?.total ?? null }
}
