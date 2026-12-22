import { describe, expect, it } from 'vitest'
import { matchWords, newWords, passageStart, wordKey } from '../src/internal/spoken-words'

const words = (text: string) => text.split(' ')
const pairs = (title: string, heard: string) => matchWords(words(title), words(heard)).map((at) => (at < 0 ? null : words(heard)[at]))

describe('the words a title came from', () => {
  it('finds them whatever their case, accents, punctuation and ending', () => {
    expect(wordKey('Papà,')).toBe('papa')
    expect(pairs('Chiamare il dentista', 'allora domani chiamo il dentista, alle nove')).toEqual(['chiamo', 'il', 'dentista,'])
  })

  it('takes the newest passage when the same words were said before', () => {
    const heard = 'pagare la bolletta della luce poi domani pagare la bolletta del gas'
    expect(matchWords(words('Pagare la bolletta del gas'), words(heard))).toEqual([7, 8, 9, 10, 11])
  })

  it('gives each word once and leaves out what was never said', () => {
    expect(pairs('Comprare pane e pane integrale', 'devo comprare pane')).toEqual(['comprare', 'pane', null, null, null])
    expect(matchWords(words('Riunione'), words('devo comprare il pane'))).toEqual([-1])
  })

  it('does not lift the small words of another sentence', () => {
    const heard = `il ${'parola '.repeat(20)}dentista`
    expect(matchWords(['il', 'dentista'], words(heard))[0]).toBe(-1)
  })
})

describe('the newest passage', () => {
  it('starts where the text was before, and takes the whole of a text that was rewritten', () => {
    expect(passageStart('Domani', 'Domani chiamo')).toBe(6)
    expect(passageStart('Domani', 'Giovedì chiamo')).toBe(0)
  })
})

describe('what there is to announce', () => {
  it('is only what follows, or what comes from the first word that changed', () => {
    expect(newWords('', 'call the dentist')).toBe('call the dentist')
    expect(newWords('call the', 'call the dentist')).toBe('dentist')
    expect(newWords('call the dentists now', 'call the dentist tomorrow')).toBe('dentist tomorrow')
    expect(newWords('call the dentist', 'call the')).toBe('')
    expect(newWords('call the dentist', '')).toBe('')
  })
})
