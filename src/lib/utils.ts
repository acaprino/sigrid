import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'
import type { ReactNode } from 'react'

const merge = extendTailwindMerge<'sigrid-type'>({
  extend: {
    classGroups: {
      shadow: [{ shadow: ['float'] }],
      'sigrid-type': [
        {
          type: [
            'display',
            'title',
            'heading',
            'subheading',
            'headline',
            'card',
            'body',
            'small',
            'label',
            'caption',
            'button',
            'figure',
          ],
        },
      ],
    },
    conflictingClassGroups: {
      'sigrid-type': ['font-size', 'leading', 'font-weight', 'tracking'],
    },
  },
})

export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs))
}

/**
 * Whether a part a caller passed is empty: absent (`undefined`, `null`), a condition that came out false
 * (`{busy && …}`), or an empty text. An empty part gets no room, no gap and no name. (`true` is not empty: a caller
 * may pass it to say «yes» where there are no words, as `error` does.)
 */
export function isEmptyNode(node: ReactNode): boolean {
  return node === undefined || node === null || node === false || node === ''
}
