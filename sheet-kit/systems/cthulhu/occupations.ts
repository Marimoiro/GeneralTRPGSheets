const occupations = [
  { name: '医師', reading: 'いし', category: '医療・福祉' },
  { name: '看護師', reading: 'かんごし', category: '医療・福祉' },
  { name: '薬剤師', reading: 'やくざいし', category: '医療・福祉' },
  { name: '教授', reading: 'きょうじゅ', category: '研究・教育' },
  { name: '考古学者', reading: 'こうこがくしゃ', category: '研究・教育' },
  { name: '教師', reading: 'きょうし', category: '研究・教育' },
  { name: '刑事', reading: 'けいじ', category: '捜査・法律' },
  { name: '私立探偵', reading: 'しりつたんてい', category: '捜査・法律' },
  { name: '弁護士', reading: 'べんごし', category: '捜査・法律' },
  { name: '作家', reading: 'さっか', category: '芸術・報道' },
  { name: 'ジャーナリスト', reading: 'じゃーなりすと', category: '芸術・報道' },
  { name: '写真家', reading: 'しゃしんか', category: '芸術・報道' },
  { name: 'エンジニア', reading: 'えんじにあ', category: '技術・運輸' },
  { name: '運転手', reading: 'うんてんしゅ', category: '技術・運輸' },
  { name: '整備士', reading: 'せいびし', category: '技術・運輸' },
  { name: '学生', reading: 'がくせい', category: 'その他' },
  { name: 'ディレッタント', reading: 'でぃれったんと', category: 'その他' },
].sort((left, right) => left.reading.localeCompare(right.reading, 'ja'))

export const occupationNames = occupations.map(({ name }) => name)

export const occupationGroups = ['医療・福祉', '研究・教育', '捜査・法律', '芸術・報道', '技術・運輸', 'その他']
  .map(label => ({ label, names: occupations.filter(({ category }) => category === label).map(({ name }) => name) }))
