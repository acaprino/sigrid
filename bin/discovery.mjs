// Match a task, pattern or product name across words (including hyphenated names and Italian accents).
export function searchText(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export function searchMatcher(query) {
  const words = searchText(query).split(' ')
  return text => words.every(word => text.includes(word))
}

// Words that carry no need by themselves, in English and Italian.
const FILLER = new Set('the and for with from that this one some una uno per con che del della dei delle dal nel nella tra fra gli come'.split(' '))
const needWords = value => searchText(value).split(' ').filter(word => word.length > 2 && !FILLER.has(word))

/** How many words of a described need start a word of the text. Zero below two, or below half of them. */
export function needScore(query, text) {
  const words = needWords(query)
  const found = words.filter(word => (' ' + text).includes(' ' + word)).length
  return found >= 2 && found * 2 >= words.length ? found : 0
}
