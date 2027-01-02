import type { Sheet } from '../core/contracts'
import { tokenData, type Palette, type TokenBuilder } from './token'

function xml(value: string) {
  return value.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

async function createUdonariumZip(sheet: Sheet, build: TokenBuilder, dicebot: string, palette: Palette) {
  const token = tokenData(sheet, build)
  const { name, statuses } = token
  const { groups, commands } = palette(sheet, token)
  const portrait = sheet.images?.[0]?.src
  const { strToU8, zipSync } = await import('fflate')
  const files: Record<string, Uint8Array> = {}
  let imageId = ''
  if (portrait) {
    const match = /^data:image\/(png|jpeg|webp);base64,/.exec(portrait)
    if (!match) throw new Error('駒の画像形式に対応していません。')
    const bytes = Uint8Array.from(atob(portrait.slice(match[0].length)), c => c.charCodeAt(0))
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    imageId = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
    files[imageId + '.' + (match[1] === 'jpeg' ? 'jpg' : match[1])] = bytes
  }
  const resources = statuses.map(s =>
    `<data name="${xml(s.label)}" type="numberResource" currentValue="${s.value}">${s.max}</data>`)
  const details = Object.entries(groups).filter(([, entries]) => entries.length).map(([title, entries]) => {
    const content = entries.map(p =>
      `<data name="${xml(p.label)}"${p.note ? ' type="note"' : ''}>${xml(p.value)}</data>`)
    return `<data name="${xml(title)}">${content.join('')}</data>`
  })
  files['data.xml'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<character location.name="table" location.x="0" location.y="0" posZ="0" rotate="0" roll="0">
  <data name="character">
    <data name="image"><data name="imageIdentifier" type="image">${imageId}</data></data>
    <data name="common"><data name="name">${xml(name)}</data><data name="size">1</data></data>
    <data name="detail">
      <data name="リソース">${resources.join('')}</data>
      ${details.join('\n      ')}
    </data>
  </data>
  <chat-palette dicebot="${xml(dicebot)}">${xml(commands.join('\n'))}</chat-palette>
</character>`)
  return new Blob([new Uint8Array(zipSync(files, { level: 0 }))], { type: 'application/zip' })
}

export function udonariumFormat(build: TokenBuilder, dicebot: string, palette: Palette) {
  return {
    id: 'udonarium', label: 'ユドナリウム駒', suffix: '.zip',
    exportNote: '基本情報・判定・特技などの戦闘データと先頭の画像を含みます。ZIPを解凍せずユドナリウムの盤面にドラッグ＆ドロップしてください。',
    archive: (sheet: Sheet) => createUdonariumZip(sheet, build, dicebot, palette),
  } as const
}
