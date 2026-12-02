// Optical margin alignment (internal/hang.ts): which lines hang their opening quotation mark, and that the parts that
// set text mark them (`data-hang`). What the mark looks like is the stylesheet's and is checked in a browser.
import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { hangOf } from '../src/internal/hang'
import { Heading } from '../src/primitives'
import { MarkdownBlocks, Prose } from '../src/components'
import { Plus } from '../src/internal/sigrid-icons'

describe('hangOf', () => {
  test('a text that opens with a double quotation mark hangs by a double one, with a single by a single one', () => {
    for (const text of ['"Plain"', '“Curly”', '„Low', '«Guillemets»', '  “after spaces']) expect(hangOf(text), text).toBe('double')
    for (const text of ["'Plain'", '‘Curly’', '‹Single guillemet']) expect(hangOf(text), text).toBe('single')
  })

  test('any other text does not hang, nor does a mark that is not the first character', () => {
    for (const text of ['Plain', 'He said “yes”', '(“in brackets”)', '', '   ', null, undefined]) expect(hangOf(text), String(text)).toBeUndefined()
  })
})

describe('the parts that set text mark the lines that hang', () => {
  test('Heading marks a title of plain words that opens with a quotation mark', () => {
    const { getByRole, rerender } = render(<Heading size="page">{'“Typography is what language looks like.”'}</Heading>)
    expect(getByRole('heading').getAttribute('data-hang')).toBe('double')
    rerender(<Heading size="page">Typography</Heading>)
    expect(getByRole('heading').hasAttribute('data-hang')).toBe(false)
  })

  test('Heading does not hang a title that starts with an icon, or one that is cut to a line', () => {
    const { getByRole, rerender } = render(<Heading icon={<Plus />}>{'“Quoted”'}</Heading>)
    expect(getByRole('heading').hasAttribute('data-hang')).toBe(false)
    rerender(<Heading truncate>{'“Quoted”'}</Heading>)
    expect(getByRole('heading').hasAttribute('data-hang')).toBe(false)
  })

  test('Prose marks its paragraphs and titles, never a list item, and takes the mark away when the text changes', () => {
    const page = (first: string) => (
      <Prose>
        <h2>{'“A title”'}</h2>
        <p data-testid="first">{first}</p>
        <p data-testid="plain">Plain words.</p>
        <ul>
          <li data-testid="item">{'“An item”'}</li>
        </ul>
      </Prose>
    )
    const { getByRole, getByTestId, rerender } = render(page('‘Single’ first'))
    expect(getByRole('heading').getAttribute('data-hang')).toBe('double')
    expect(getByTestId('first').getAttribute('data-hang')).toBe('single')
    expect(getByTestId('plain').hasAttribute('data-hang')).toBe(false)
    expect(getByTestId('item').hasAttribute('data-hang')).toBe(false)
    rerender(page('No mark now'))
    expect(getByTestId('first').hasAttribute('data-hang')).toBe(false)
  })

  test('MarkdownBlocks marks a paragraph that opens with a quotation mark, as a note and as an article', () => {
    for (const variant of ['note', 'article'] as const) {
      const { container, unmount } = render(<MarkdownBlocks variant={variant} text={'“Quoted” words.\n\nPlain words.'} />)
      const paragraphs = Array.from(container.querySelectorAll('p'))
      expect(paragraphs.map((p) => p.getAttribute('data-hang')), variant).toEqual(['double', null])
      unmount()
    }
  })
})
