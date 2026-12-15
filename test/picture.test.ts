// Pure URL-safety contract for `safePicture` (UI `Card`, `Picture`, `DescriptionList` migrated to `test/browser/components/card.spec.ts`).
import { expect, test } from 'vitest'
import { safePicture } from '../src/primitives'

const SVG_DATA = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E'

test('safePicture accepts safe image URLs and rejects unsafe schemes or blanks', () => {
  for (const good of [
    'https://example.com/a.jpg',
    '/a.jpg',
    './a.jpg',
    'pictures/a.webp',
    'blob:https://example.com/1',
    SVG_DATA,
    'data:image/png;base64,AAAA',
  ]) {
    expect(safePicture(good)).toBe(good)
  }

  for (const bad of [
    'javascript:alert(1)',
    'data:text/html,<p>',
    '//example.com/a.jpg',
    'file:///a.jpg',
    '',
    null,
    undefined,
  ]) {
    expect(safePicture(bad)).toBeNull()
  }
})
