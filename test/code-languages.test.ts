// The languages of the code view (src/assemblies/code-languages.ts): found by the name of a file, loaded on first ask.
import { LanguageSupport } from '@codemirror/language'
import { describe, expect, test } from 'vitest'
import { codeLanguageById, loadCodeLanguage, type CodeLanguageId } from '../src/code'

describe('codeLanguageById', () => {
  test('is a language, or null for what is not one (also what an object inherits)', () => {
    expect(codeLanguageById('python')?.label).toBe('Python')
    expect(codeLanguageById('cobol')).toBeNull()
    expect(codeLanguageById('constructor')).toBeNull()
    expect(codeLanguageById('toString')).toBeNull()
  })
})

describe('loadCodeLanguage: loaded on the first ask, kept after it', () => {
  test('the tags of JSX are in jsx and tsx, and not in the plain languages: the grammars differ', async () => {
    const parse = async (id: CodeLanguageId, code: string) => ((await loadCodeLanguage(id)) as LanguageSupport).language.parser.parse(code).toString()
    const tagged = 'const a = <div/>'
    expect(await parse('jsx', tagged)).not.toContain('⚠')
    expect(await parse('tsx', tagged)).not.toContain('⚠')
    expect(await parse('javascript', tagged)).toContain('⚠')
    expect(await parse('typescript', tagged)).toContain('⚠')
    expect(await parse('typescript', 'const x: number = 1')).toContain('TypeAnnotation')
  })
})
