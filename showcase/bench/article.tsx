// Isolated bench for article & reading components (`ArticleHeader`, `PullQuote`, `Infobox`, `FootnoteRef`, `Footnotes`,
// `PageTurn`, `TextColumns`, `Prose`, `OnThisPage`, `ReadingLayout`) and `MarkdownBlocks` (fenced Lezer/diff/plain
// code, GFM tables, safe links, custom plugins, callouts, nested lists, image resolution and error fallback).
import * as React from 'react'
import { Column, Heading, Separator, Text } from '../../src/primitives'
import {
  ArticleHeader,
  FootnoteRef,
  Footnotes,
  Infobox,
  MarkdownBlocks,
  OnThisPage,
  PageTurn,
  Prose,
  PullQuote,
  TextColumns,
  type MarkdownPlugin,
  type OnThisPageItem,
} from '../../src/components'
import { ReadingLayout } from '../../src/layout'

const READING_INDEX: readonly OnThisPageItem[] = [
  { id: 'one', title: 'First section' },
  { id: 'columns', title: 'Quick reference' },
]

const INFOBOX_ITEMS = [
  { name: 'Measure', value: '65 characters' },
  { name: 'Scale', value: 'Reading' },
] as const

const FOOTNOTES = [{ id: 'measure', text: 'Sixty-five characters at most.' }] as const

const FENCED_MD = [
  '```ts',
  'export const answer = 42',
  '',
  '```',
  '',
  '```diff',
  '-before',
  '+after',
  '```',
  '',
  '```sh',
  'echo hi',
  '```',
].join('\n')

const TABLE_LINKS_MD = [
  '### Guide',
  '',
  '| **Key** | Does |',
  '| :-- | --: |',
  '| Ctrl F | Finds **text** |',
  '| a \\| b |',
  '',
  '## After | the table',
  '',
  'Not | a table',
  '',
  'See [the web](https://example.com), [a page](./page.md), [the top](#guide) and [bad](javascript:alert(1)) [away](/\\evil.com).',
].join('\n')

const PLUGIN_MD = '```Shout\nhello\n```\n\n```sh\necho hi\n```'

const SHOUT_PLUGINS: readonly MarkdownPlugin[] = [
  {
    languages: ['shout'],
    render: ({ code, lang, source }) => (
      <figure data-lang-seen={lang}>
        <b>{code.toUpperCase()}</b>
        {source}
      </figure>
    ),
  },
]

const PLAN_SVG =
  "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='120'%20height='48'%20viewBox='0%200%20120%2048'%3E%3Crect%20width='120'%20height='48'%20rx='6'%20fill='%230f766e'/%3E%3C/svg%3E"
const BADGE_SVG =
  "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='64'%20height='20'%20viewBox='0%200%2064%2020'%3E%3Crect%20width='64'%20height='20'%20rx='4'%20fill='%2315803d'/%3E%3C/svg%3E"

const resolveRichImage = (src: string): string | null => {
  if (src.startsWith('upload:')) return PLAN_SVG
  if (src === 'badge:build') return BADGE_SVG
  if (src === 'hidden.png') return null
  return src
}

const RICH_MD = [
  '> [!WARNING]',
  '> Back up **first**.',
  '> - one',
  '',
  '> [!tip] Faster',
  '',
  '> [!UNKNOWN]',
  '> stays a quote',
  '',
  '1. Install',
  '   - npm',
  '   - pnpm',
  '     1. lockfile',
  '2. Run',
  '   on a new line',
  '',
  '3. Ship',
  '',
  'Then:',
  '',
  '5. Later',
  '',
  '![Plan](upload:42 "The plan")',
  '',
  'Badge [![build](badge:build)](https://ci.test), ![x](javascript:alert(1)) and ![gone](hidden.png).',
].join('\n')

export default function ArticleBench() {
  const [beside, setBeside] = React.useState(false)
  const [openedPages, setOpenedPages] = React.useState<readonly string[]>([])
  const [followedLinks, setFollowedLinks] = React.useState<readonly string[]>([])

  const handleLink = React.useCallback((href: string) => {
    setFollowedLinks((prev) => [...prev, href])
  }, [])

  return (
    <Column gap="lg">
      <Text variant="muted" data-testid="article-telemetry">
        beside:{String(beside)} pages:{openedPages.length ? openedPages.join(',') : 'none'} followed:{followedLinks.length ? followedLinks.join(',') : 'none'}
      </Text>

      {/* Primary ReadingLayout owns the page's single h1 via ArticleHeader. */}
      <div data-testid="reading-section">
        <ReadingLayout
          asideLabel="About this guide"
          onBesideChange={setBeside}
          header={
            <ArticleHeader
              kicker="Design"
              title="A page of reading"
              lead="What it is about."
              meta={
                <span>
                  Updated by <strong>Editorial desk</strong> · 4 min read
                </span>
              }
            />
          }
          index={<OnThisPage items={READING_INDEX} />}
          aside={<Infobox title="Page facts" items={INFOBOX_ITEMS} />}
          footer={
            <>
              <Footnotes items={FOOTNOTES} />
              <PageTurn
                previous={{
                  title: 'Introduction',
                  onClick: () => setOpenedPages((prev) => [...prev, 'previous']),
                }}
                next={{
                  title: 'Next page',
                  onClick: () => setOpenedPages((prev) => [...prev, 'next']),
                }}
              />
            </>
          }
        >
          <Prose size="lg">
            <h2 id="one">First section</h2>
            <p>
              Body text kept to a clear measure for sustained reading.
              <FootnoteRef id="measure" number={1} />
            </p>
            <PullQuote cite="Typography handbook">
              Good typography stays out of the way until the reader needs a landmark.
            </PullQuote>
            <h2 id="columns">Quick reference</h2>
            <TextColumns>
              <p>Consulted once.</p>
              <p>Short reference entries split into two columns when wide and collapse to one column when narrow.</p>
            </TextColumns>
          </Prose>
        </ReadingLayout>
      </div>

      <Separator decorative />

      {/* Secondary ArticleHeader under a page title (`headingLevel={2}`). */}
      <Column gap="md" data-testid="sub-article-header">
        <ArticleHeader title="Under a page title" headingLevel={2} />
      </Column>

      <Separator decorative />

      {/* MarkdownBlocks: fenced ts (Lezer), diff (sync), and sh (plain). */}
      <Column gap="md" data-testid="md-fenced-section">
        <Heading level={2}>Markdown fenced code</Heading>
        <MarkdownBlocks text={FENCED_MD} />
      </Column>

      <Separator decorative />

      {/* MarkdownBlocks: GFM table alignment/escaping/padding, heading ending table, and safe links. */}
      <Column gap="md" data-testid="md-table-links-section">
        <Heading level={2}>Markdown table and links</Heading>
        <MarkdownBlocks variant="article" text={TABLE_LINKS_MD} onLink={handleLink} />
      </Column>

      <Separator decorative />

      {/* MarkdownBlocks: link shown without `onLink`. */}
      <Column gap="md" data-testid="md-nolink-section">
        <Heading level={2}>Markdown links without handler</Heading>
        <MarkdownBlocks text="[a page](./page.md)" />
      </Column>

      <Separator decorative />

      {/* MarkdownBlocks: custom fence plugin receiving `source` box alongside plain fence. */}
      <Column gap="md" data-testid="md-plugin-section">
        <Heading level={2}>Markdown plugins</Heading>
        <MarkdownBlocks text={PLUGIN_MD} plugins={SHOUT_PLUGINS} />
      </Column>

      <Separator decorative />

      {/* MarkdownBlocks: callouts, nested lists with start offset, resolved images and error fallback. */}
      <Column gap="md" data-testid="md-rich-section">
        <Heading level={2}>Markdown callouts, lists and images</Heading>
        <MarkdownBlocks variant="article" text={RICH_MD} resolveImage={resolveRichImage} />
      </Column>
    </Column>
  )
}
