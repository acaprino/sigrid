// The parts of a page of reading: a note and its mark lead to each other, and a narrow frame keeps one column.
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ArticleHeader, FootnoteRef, Footnotes, OnThisPage, PageTurn, Prose, TextColumns } from '../src/components'
import { ReadingLayout } from '../src/layout'

test('a footnote and its mark are anchors to each other, named by their number', () => {
  render(
    <>
      <Prose size="lg"><p>Body<FootnoteRef id="measure" number={1} /></p></Prose>
      <TextColumns><p>Consulted once.</p></TextColumns>
      <Footnotes items={[{ id: 'measure', text: 'Sixty-five characters at most.' }]} />
      <ArticleHeader title="Under a page title" headingLevel={2} />
    </>,
  )
  expect(screen.getAllByText('Consulted once.')).toHaveLength(1)
  expect(screen.getByRole('heading', { level: 2, name: 'Under a page title' })).toBeTruthy()
  const mark = screen.getByRole('link', { name: 'Note 1' })
  const notes = screen.getByRole('region', { name: 'Notes' })
  const back = within(notes).getByRole('link', { name: 'Back to the text, note 1' })
  expect(document.querySelector(mark.getAttribute('href')!)).toBe(within(notes).getByRole('listitem'))
  expect(document.querySelector(back.getAttribute('href')!)).toBe(mark)
})

test('a narrow reading frame folds the index above the text and puts the side after it', () => {
  const opened: string[] = []
  render(
    <ReadingLayout
      asideLabel="About this page"
      header={<ArticleHeader kicker="Design" title="A page of reading" lead="What it is about." />}
      index={<OnThisPage items={[{ id: 'one', title: 'First section' }]} />}
      aside={<p>Page facts</p>}
      footer={<PageTurn next={{ title: 'Next page', onClick: () => opened.push('next') }} />}
    >
      <Prose size="lg"><h2 id="one">First section</h2><p>Text.</p></Prose>
    </ReadingLayout>,
  )
  const article = screen.getByRole('article')
  expect(within(article).getByRole('heading', { level: 1, name: 'A page of reading' })).toBeTruthy()
  const fold = within(article).getByRole('button', { name: 'On this page' })
  expect(fold.getAttribute('aria-expanded')).toBe('false')
  const side = screen.getByRole('complementary', { name: 'About this page' })
  expect(article.contains(side)).toBe(true)
  expect(fold.compareDocumentPosition(side) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  within(screen.getByRole('navigation', { name: 'More pages' })).getByRole('button', { name: /Next page/ }).click()
  expect(opened).toEqual(['next'])
})
