// The words of `Dictation` without the page: where a passage starts, and which of the words heard became the title of
// a thing. Pure functions, so what the eye follows (the word that leaves the text is the word that lands in the title)
// is decided by rules a test can read.

/** A word as it is compared: no case, no accents, no punctuation, and only its first letters, so «chiamo» meets «chiamare». */
const KEY_LETTERS = 5
/** A word this long says what the thing is; a shorter one (an article, a preposition) is found only beside one of these. */
const CONTENT_LETTERS = 4
/** How far, in words, the rest of a title is looked for around its last content word. */
const NEAR_WORDS = 14

export function wordKey(word: string): string {
  return word.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()
}

function meets(a: string, b: string): boolean {
  if (a === b) return true
  return a.length >= KEY_LETTERS && b.length >= KEY_LETTERS && a.slice(0, KEY_LETTERS) === b.slice(0, KEY_LETTERS)
}

/**
 * For each word of `title`, the place among `heard` of the word it came from, or -1. The newest passage wins: a title is
 * read from the end of what was said, around the last of its content words, and each word heard is given once.
 */
export function matchWords(title: readonly string[], heard: readonly string[]): number[] {
  const wanted = title.map(wordKey)
  const said = heard.map(wordKey)
  const found = wanted.map(() => -1)
  let anchor = -1
  for (const key of wanted) {
    if (key.length < CONTENT_LETTERS) continue
    for (let at = said.length - 1; at > anchor; at -= 1) if (meets(key, said[at]!)) anchor = at
  }
  if (anchor < 0) return found
  const taken = new Set<number>()
  const claim = (content: boolean) => {
    wanted.forEach((key, index) => {
      if (key === '' || found[index] !== -1 || key.length >= CONTENT_LETTERS !== content) return
      for (let step = 0; step <= NEAR_WORDS; step += 1) {
        const at = [anchor - step, anchor + step].find((place) => said[place] !== undefined && !taken.has(place) && meets(key, said[place]!))
        if (at === undefined) continue
        found[index] = at
        taken.add(at)
        return
      }
    })
  }
  claim(true)
  claim(false)
  return found
}

/** What there is to announce when the text goes from `before` to `heard`: from the first word that is not the same. */
export function newWords(before: string, heard: string): string {
  if (heard.startsWith(before)) return heard.slice(before.length).trim()
  const known = before.trim().split(/\s+/)
  const words = heard.trim().split(/\s+/)
  const at = words.findIndex((word, index) => word !== known[index])
  return at < 0 ? '' : words.slice(at).join(' ')
}

/** Where the newest passage starts in `heard`: after what was there before, or at the start when the text was rewritten. */
export function passageStart(before: string, heard: string): number {
  return heard.startsWith(before) ? before.length : 0
}
