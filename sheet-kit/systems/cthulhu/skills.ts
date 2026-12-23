import type { TableRow } from '../../common/core/contracts'
import type { CocEdition } from './rules'

const shared = [
  ['spot', '目星', 25], ['listen', '聞き耳', 25], ['library', '図書館', 25],
  ['first-aid', '応急手当', 30], ['psychology', '心理学', 5],
  ['dodge', '回避', null], ['own-language', '母国語', null], ['mythos', 'クトゥルフ神話', 0],
] as const

const editionSkills = {
  6: [['fist', 'こぶし', 50], ['kick', 'キック', 25], ['hide', '隠れる', 10], ['sneak', '忍び歩き', 10], ['credit', '信用', 15]],
  7: [['brawl', '近接戦闘（格闘）', 25], ['stealth', '隠密', 20], ['charm', '魅惑', 15], ['credit', '信用', 0]],
} as const

export function defaultSkills(edition: CocEdition): TableRow[] {
  return [...shared, ...editionSkills[edition]].map(([id, name, base]) => ({ id, name, base }))
}
