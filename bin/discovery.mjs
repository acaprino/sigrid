// Match a task, pattern or product name across words (including hyphenated names and Italian accents).
export function searchText(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export function searchMatcher(query) {
  const words = searchText(query).split(' ')
  return text => words.every(word => text.includes(word))
}
