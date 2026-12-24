import type { TableRow } from '../../common/core/contracts'
import type { CocEdition } from './rules'

const shared = [
  ['spot', '目星', 25], ['first-aid', '応急手当', 30],
  ['dodge', '回避', null], ['own-language', '母国語', null], ['mythos', 'クトゥルフ神話', 0],
  ['fast-talk', '言いくるめ', 5], ['drive', '運転（自動車）', 20], ['occult', 'オカルト', 5],
  ['locksmith', '鍵開け', 1], ['archaeology', '考古学', 1], ['heavy-machinery', '重機械操作', 1],
  ['ride', '乗馬', 5], ['anthropology', '人類学', 1], ['psychoanalysis', '精神分析', 1],
  ['pilot', '操縦', 1], ['track', '追跡', 10], ['electrical-repair', '電気修理', 10],
  ['navigate', 'ナビゲート', 10], ['law', '法律', 5], ['other-language', 'ほかの言語', 1],
] as const

const editionSkills = {
  6: [
    ['listen', '聞き耳', 25], ['library', '図書館', 25], ['psychology', '心理学', 5],
    ['fist', 'こぶし', 50], ['kick', 'キック', 25], ['grapple', '組みつき', 25], ['headbutt', '頭突き', 10],
    ['hide', '隠れる', 10], ['sneak', '忍び歩き', 10], ['credit', '信用', 15],
    ['medicine', '医学', 5], ['chemistry', '化学', 1], ['conceal', '隠す', 15], ['mechanical-repair', '機械修理', 20],
    ['art', '芸術', 5], ['accounting', '経理', 10], ['computer', 'コンピューター', 1], ['photography', '写真術', 10],
    ['swim', '水泳', 25], ['craft', '製作', 5], ['biology', '生物学', 1], ['persuade', '説得', 15],
    ['geology', '地質学', 1], ['jump', '跳躍', 25], ['electronics', '電子工学', 1], ['astronomy', '天文学', 1],
    ['throw', '投擲', 25], ['climb', '登攀', 40], ['bargain', '値切り', 5], ['natural-history', '博物学', 10],
    ['physics', '物理学', 1], ['disguise', '変装', 1], ['martial-arts', 'マーシャルアーツ', 1],
    ['pharmacy', '薬学', 1], ['history', '歴史', 20], ['handgun', '拳銃', 20],
    ['submachine-gun', 'サブマシンガン', 15], ['shotgun', 'ショットガン', 30],
    ['machine-gun', 'マシンガン', 15], ['rifle', 'ライフル', 25],
  ],
  7: [
    ['listen', '聞き耳', 20], ['library', '図書館', 20], ['psychology', '心理学', 10],
    ['brawl', '近接戦闘（格闘）', 25], ['stealth', '隠密', 20], ['charm', '魅惑', 15], ['credit', '信用', 0],
    ['intimidate', '威圧', 15], ['medicine', '医学', 1], ['science', '科学', 1], ['appraise', '鑑定', 5],
    ['mechanical-repair', '機械修理', 10], ['art-craft', '芸術／製作', 5], ['accounting', '経理', 5],
    ['computer', 'コンピューター', 5], ['survival', 'サバイバル', 10], ['natural-world', '自然', 10],
    ['handgun', '射撃（拳銃）', 20], ['rifle-shotgun', '射撃（ライフル／ショットガン）', 25],
    ['swim', '水泳', 20], ['persuade', '説得', 10], ['jump', '跳躍', 20], ['sleight-of-hand', '手さばき', 10],
    ['electronics', '電子工学', 1], ['throw', '投擲', 20], ['climb', '登攀', 20], ['disguise', '変装', 5],
    ['history', '歴史', 5],
  ],
} as const

export function defaultSkills(edition: CocEdition): TableRow[] {
  return [...shared, ...editionSkills[edition]].map(([id, name, base]) => ({ id, name, base }))
}

const skillCategories = [
  ['戦闘', { dodge: 'かいひ', fist: 'こぶし', kick: 'きっく', grapple: 'くみつき', headbutt: 'ずつき',
    'martial-arts': 'まーしゃるあーつ', brawl: 'きんせつせんとう', handgun: 'けんじゅう',
    'submachine-gun': 'さぶましんがん', shotgun: 'しょっとがん', 'machine-gun': 'ましんがん',
    rifle: 'らいふる', 'rifle-shotgun': 'しゃげき', throw: 'とうてき' }],
  ['探索・行動', { spot: 'めぼし', listen: 'ききみみ', library: 'としょかん', track: 'ついせき',
    navigate: 'なびげーと', hide: 'かくれる', sneak: 'しのびあるき', conceal: 'かくす',
    stealth: 'おんみつ', locksmith: 'かぎあけ', disguise: 'へんそう', 'sleight-of-hand': 'てさばき',
    climb: 'とうはん', jump: 'ちょうやく', swim: 'すいえい', survival: 'さばいばる' }],
  ['対人・言語', { 'fast-talk': 'いいくるめ', credit: 'しんよう', persuade: 'せっとく', bargain: 'ねぎり',
    charm: 'みわく', intimidate: 'いあつ', psychology: 'しんりがく',
    'own-language': 'ぼこくご', 'other-language': 'ほかのげんご' }],
  ['知識・医療', { mythos: 'くとぅるふしんわ', occult: 'おかると', archaeology: 'こうこがく',
    anthropology: 'じんるいがく', history: 'れきし', law: 'ほうりつ', appraise: 'かんてい',
    'natural-history': 'はくぶつがく', 'natural-world': 'しぜん', science: 'かがく', chemistry: 'かがく',
    biology: 'せいぶつがく', geology: 'ちしつがく', astronomy: 'てんもんがく', physics: 'ぶつりがく',
    medicine: 'いがく', pharmacy: 'やくがく', 'first-aid': 'おうきゅうてあて', psychoanalysis: 'せいしんぶんせき' }],
  ['技術・運輸', { drive: 'うんてん', ride: 'じょうば', pilot: 'そうじゅう', 'heavy-machinery': 'じゅうきかいそうさ',
    'electrical-repair': 'でんきしゅうり', 'mechanical-repair': 'きかいしゅうり', electronics: 'でんしこうがく',
    computer: 'こんぴゅーたー', accounting: 'けいり', art: 'げいじゅつ', craft: 'せいさく',
    'art-craft': 'げいじゅつせいさく', photography: 'しゃしんじゅつ' }],
] as const

const skillOrder = new Map(skillCategories.flatMap(([label, skills], category) =>
  Object.entries(skills).map(([id, reading]) => [id, { label, category, reading }] as const)))
const collator = new Intl.Collator('ja')

export function orderedSkills(edition: CocEdition, rows: TableRow[], ordering: 'category' | 'kana') {
  return rows.map(row => {
    const skill = skillOrder.get(String(row.id))
    const reading = edition === 7 && row.id === 'handgun' ? 'しゃげきけんじゅう' : skill?.reading
    return { row, category: skill?.category ?? skillCategories.length,
      label: skill?.label ?? '追加技能', reading: reading ?? (String(row.name ?? '').trim() || '\uffff') }
  }).sort((left, right) =>
    (ordering === 'category' ? left.category - right.category : 0) || collator.compare(left.reading, right.reading))
}

export function completeSkills(edition: CocEdition, existing: TableRow[]): TableRow[] {
  const defaults = defaultSkills(edition)
  const ids = new Set(existing.map(row => row.id))
  const names = new Set(existing.map(row => row.name))
  const bases = new Map(defaults.map(row => [row.id, row.base]))
  // Early 7e sheets used the 6e base for these three built-in skills.
  const legacyBases: Record<string, number> = { listen: 25, library: 25, psychology: 5 }
  const rows = existing.map(row => {
    const id = String(row.id)
    return edition === 7 && Object.hasOwn(legacyBases, id) && row.base === legacyBases[id]
      ? { ...row, base: bases.get(row.id) ?? null }
      : row
  })
  return [...rows, ...defaults.filter(row => !ids.has(row.id) && !names.has(row.name))]
}
