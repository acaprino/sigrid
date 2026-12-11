// The parts of a page of reading, on the Components chapter: the head of an article, the large `Prose` with what
// stands apart in its flow, the notes and the pages at its foot, and the frame that puts its index and facts beside it.
import { Avatar } from '../src/primitives'
import { ArticleHeader, FootnoteRef, Footnotes, Infobox, Note, OnThisPage, PageTurn, Prose, PullQuote, TextColumns } from '../src/components'
import { ReadingLayout } from '../src/layout'
import { Row, Section } from './parts'

const NOTES = [{ id: 'sample-measure', text: 'Sixty-five characters is a ceiling, not a target.' }] as const

export function ArticleSample() {
  return (
    <Section
      id="article"
      title="Article and wiki parts"
      note="A page that is read whole: an article, a page of a wiki, of help, of a handbook. ArticleHeader is its head (a kicker, the name on the reading scale, a lead, one line of facts); the text is a Prose size=&quot;lg&quot;, with a PullQuote, a Note and TextColumns standing apart in its flow; Footnotes and PageTurn are its foot. ReadingLayout (from the layout entry) puts the index and an Infobox beside the text where there is room, and in a narrow place folds the index above the text and moves the rest after it. Narrow the window to see it."
      unframed
    >
      <Row label="a page of reading, in its frame">
        <div data-sample="article" className="w-full rounded-lg bg-raised shadow-xs">
          <ReadingLayout
            asideLabel="About this page"
            header={
              <ArticleHeader
                headingLevel={2}
                kicker="Design"
                title="How we set a page of reading"
                lead="An interface is scanned; an article is read. A page of reading asks for larger steps, a narrower measure and more air between ideas."
                meta={<><Avatar name="Ada Moretti" size="xs" decorative /><span><strong>Ada Moretti</strong> · Updated 4 December · 3 min read</span></>}
              />
            }
            index={<OnThisPage items={[{ id: 'sample-sizes', title: 'Fewer sizes, larger jumps' }, { id: 'sample-columns', title: 'Columns, for text that is consulted' }]} />}
            aside={<Infobox title="Page info" items={[{ name: 'Owner', value: 'Design' }, { name: 'Status', value: 'Reviewed' }, { name: 'Links here', value: '12 pages' }]} />}
            footer={
              <>
                <Footnotes items={NOTES} />
                <PageTurn previous={{ title: 'Tools and accounts', onClick: () => {} }} next={{ title: 'One accent, used sparingly', onClick: () => {} }} />
              </>
            }
          >
            <Prose size="lg">
              <p>Most of what feels finished in a text is contrast, not decoration: a title that is clearly a title, a lead that is clearly a lead, and a body that stays out of the way.</p>
              <h2 id="sample-sizes">Fewer sizes, larger jumps</h2>
              <p>Each step of the scale is at least a fifth larger than the one before, so no two can be taken for each other<FootnoteRef id="sample-measure" number={1} />.</p>
              <PullQuote cite="From the layout guidelines">Space is the cheapest way to say that two things belong together, and that a third does not.</PullQuote>
              <Note title="Rule of thumb">Double the space each time you go one level out: 8, 16, 32, 64.</Note>
              <h2 id="sample-columns">Columns, for text that is consulted</h2>
              <TextColumns>
                <dl><dt>Measure</dt><dd>The length of a line, in characters.</dd></dl>
                <dl><dt>Leading</dt><dd>The distance from one line to the next.</dd></dl>
                <dl><dt>Lead</dt><dd>The first sentences, set larger, that say what the page is about.</dd></dl>
                <dl><dt>Kicker</dt><dd>The small word over a title.</dd></dl>
              </TextColumns>
            </Prose>
          </ReadingLayout>
        </div>
      </Row>
    </Section>
  )
}
