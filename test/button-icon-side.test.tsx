// The optical padding of a button (primitives/button.tsx): which side it finds an icon on (`data-icon-side`). The
// measure is looked at in a browser; here is that the side is found, and that a button of words or of an icon alone has none.
import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Button, Icon, Kbd } from '../src/primitives'
import { Plus, isGlyph } from '../src/internal/sigrid-icons'

const side = (el: HTMLElement) => el.getAttribute('data-icon-side')

describe('Button: the side of an icon', () => {
  test('an icon before the words is found at the start, one after them at the end', () => {
    const { getByRole, rerender } = render(<Button variant="outline"><Plus /> New item</Button>)
    expect(side(getByRole('button'))).toBe('start')
    rerender(<Button variant="outline">Next <Icon name="forward" /></Button>)
    expect(side(getByRole('button'))).toBe('end')
  })

  test('words alone, an icon alone, a key hint or a link have no side', () => {
    const { getByRole, rerender } = render(<Button>Save</Button>)
    expect(side(getByRole('button'))).toBeNull()
    rerender(<Button size="icon" aria-label="Add"><Plus /></Button>)
    expect(side(getByRole('button'))).toBeNull()
    rerender(<Button>Skip <Kbd>S</Kbd></Button>)
    expect(side(getByRole('button'))).toBeNull()
    rerender(<Button variant="link"><Plus /> Read</Button>)
    expect(side(getByRole('button'))).toBeNull()
  })

  test('with asChild the icon is the child\'s own', () => {
    const { getByRole } = render(<Button variant="outline" asChild><a href="#next"><Plus /> New item</a></Button>)
    expect(side(getByRole('link'))).toBe('start')
  })

  test('isGlyph knows a drawing of the set from anything else', () => {
    expect(isGlyph(Plus)).toBe(true)
    expect(isGlyph(Icon)).toBe(false)
    expect(isGlyph('svg')).toBe(false)
    expect(isGlyph(null)).toBe(false)
  })
})
