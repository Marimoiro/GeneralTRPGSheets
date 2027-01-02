import { Ajv } from 'ajv'
import schema from './ccfolia.schema.json'
import type { Sheet } from '../common/core/contracts'
import { cfscRuntime, cocEdition, cocRuntime, dx3rdRuntime, tokenBuilder } from './runtime'

function numberOf(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

type Status = { label: string; value: number; max: number }
type Parameter = { label: string; value: string }

const validate = new Ajv({ ownProperties: true, strictNumbers: true }).compile(schema)

export function assertCcfoliaToken(token: unknown) {
  if (validate(token)) return
  const error = validate.errors?.[0]
  const field = error?.params.missingProperty ?? error?.params.additionalProperty
  const path = (error?.instancePath ?? '') + (field ? '/' + field : '')
  throw new Error(`ココフォリア駒の出力形式に誤りがあります（${path || '/'}）。`)
}

function status(label: string, value: number | null, max: number | null): Status[] {
  return value === null && max === null ? [] : [{ label, value: value ?? max ?? 0, max: max ?? 0 }]
}

function parameter(label: string, value: number | null): Parameter[] {
  return value === null ? [] : [{ label, value: String(value) }]
}

function oneLine(value: unknown) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

export function createCcfoliaToken(sheet: Sheet) {
  const edition = cocEdition(sheet.systemId)
  const data = sheet.systemId === 'dx3rd' ? dx3rdRuntime().withDx3rdSheetData(sheet.data) : sheet.data
  const name = oneLine(data.name) || oneLine(sheet.profile?.title) || 'キャラクター'
  let statuses: Status[] = []
  let params: Parameter[] = []
  let commands: string[] = []
  let initiative: number | null = null

  const custom = tokenBuilder(sheet.systemId)
  if (custom) {
    const fields = custom(data)
    statuses = fields.statuses
    params = fields.params
    commands = fields.commands
    initiative = fields.initiative
  } else if (edition) {
    const { abilities, derivedStats, completeSkills, skillValue } = cocRuntime()
    const skills = completeSkills(edition, Array.isArray(data.skills) ? data.skills : [])
    const stats = new Map(derivedStats(edition, { ...data, skills }).map(stat => [stat.key, stat.value]))
    const roll = edition === 6 ? 'CCB' : 'CC'
    statuses = [
      ...status('HP', numberOf(data.currentHp), numberOf(stats.get('hp') ?? null)),
      ...status('MP', numberOf(data.currentMp), numberOf(stats.get('mp') ?? null)),
      ...status('SAN', numberOf(data.currentSan) ?? numberOf(stats.get('san') ?? null), numberOf(stats.get('maxSan') ?? null)),
    ]
    const abilityParams = abilities.flatMap(({ key }) => parameter(key.toUpperCase(), numberOf(data[key])))
    const skillParams = skills.flatMap(row => {
      const label = oneLine(row.name)
      return label ? parameter(label, skillValue(edition, row, data)) : []
    })
    const checks = edition === 6
      ? [['アイデア', 'idea'], ['幸運', 'luck'], ['知識', 'knowledge']].flatMap(([label, key]) => parameter(label, numberOf(stats.get(key) ?? null)))
      : parameter('幸運', numberOf(data.luck))
    params = [...abilityParams, ...checks, ...skillParams]
    commands = [
      `${roll}<={SAN} 正気度ロール`,
      ...(edition === 6 ? [] : abilityParams).map(({ label, value }) => `${roll}<=${value} ${label}`),
      ...[...checks, ...skillParams].map(({ label, value }) => `${roll}<=${value} ${label}`),
    ]
    if (!statuses.some(item => item.label === 'SAN')) commands.shift()
  } else if (sheet.systemId === 'cfsc') {
    const { basic, combat, calculate } = cfscRuntime()
    const { stats, resources } = calculate(data)
    const labels = [...basic, ...combat]
    statuses = resources.flatMap(resource => status(resource.name, resource.total, resource.total))
    stats.forEach(({ key, total }, index) => {
      if (total === null) return
      const label = labels[index]
      params.push(...parameter(label, total))
      if (key === 'action') initiative = total
      else commands.push(`CF${total < 0 ? '' : '+'}${total} ${label}`)
    })
  } else if (sheet.systemId === 'dx3rd') {
    initiative = numberOf(data.initiative)
    const hp = numberOf(data.maxHp)
    statuses = [...status('HP', hp, hp), ...status('侵蝕率', numberOf(data.baseErosion), null)]
    const attributes = { body: '肉体', sense: '感覚', mind: '精神', social: '社会' } as const
    const attributeValues = new Map<string, number>()
    for (const [key, label] of Object.entries(attributes)) {
      const value = numberOf(data[key])
      if (value !== null) attributeValues.set(label, value)
    }
    params = [...attributeValues].flatMap(([label, value]) => parameter(label, value))
    const skills = Array.isArray(data.skills) ? data.skills : []
    for (const row of skills) {
      const label = oneLine(row.name)
      const level = numberOf(row.level)
      if (!label || level === null) continue
      const modifier = level + (numberOf(row.modifier) ?? 0)
      params.push(...parameter(label, modifier))
      const dice = attributeValues.get(oneLine(row.ability))
      if (dice !== undefined && dice > 0) commands.push(`${dice}DX${modifier < 0 ? '' : '+'}${modifier} ${label}`)
    }
  }

  const token = { kind: 'character' as const, data: {
    name, status: statuses, params, commands: commands.join('\n'),
    ...(initiative === null ? {} : { initiative }),
  } }
  assertCcfoliaToken(token)
  return token
}
