// The overview and the indexes for the live demo chapters — composed purely from Sigrid primitives and components.
import type { ReactNode } from 'react'
import { Column, Grid, Heading, Icon } from '../src/primitives'
import { ItemList, ItemRow, PreviewCard } from '../src/components'
import { BUILDING_BLOCKS, DEMO_GROUPS, REFERENCE, VIEWS, type DemoId, type ViewId } from './catalog'
import { Page, useShowcaseLinks } from './parts'
import { assemblyPreviews } from './previews/assemblies'
import { componentPreviews } from './previews/components'
import { foundationPreviews } from './previews/foundations'
import { layoutPreviews } from './previews/layouts'
import { primitivePreviews } from './previews/primitives'

const previews = {
  ...primitivePreviews,
  ...componentPreviews,
  ...assemblyPreviews,
  ...layoutPreviews,
  ...foundationPreviews,
} satisfies Record<DemoId, ReactNode>

type Chapter = (typeof BUILDING_BLOCKS)[number] | (typeof REFERENCE)[number]

function ChapterLinks({ chapters, label }: { chapters: readonly Chapter[]; label: string }) {
  const link = useShowcaseLinks()
  return (
    <ItemList aria-label={label}>
      {chapters.map(({ id, label: name, icon, description }) => (
        <ItemRow
          key={id}
          title={name}
          description={description}
          leading={<Icon name={icon} />}
          end={<Icon name="chevron" />}
          {...link(id)}
        />
      ))}
    </ItemList>
  )
}

export function Overview() {
  return (
    <Column width="page">
      <Page title="Build with Sigrid" lead="Explore the UI system from a single control to a complete app.">
        <Column gap="2xl">
          <Column as="section" aria-labelledby="building-blocks-title" gap="sm">
            <Heading level={2} size="section" id="building-blocks-title" icon={<Icon name="layers" />}>Building blocks</Heading>
            <ChapterLinks chapters={BUILDING_BLOCKS} label="Building blocks, in order of composition" />
          </Column>
          <Column as="section" aria-labelledby="reference-title">
            <Heading level={2} size="section" id="reference-title" icon={<Icon name="info" />}>Reference</Heading>
            <ChapterLinks chapters={REFERENCE} label="Reference" />
          </Column>
        </Column>
      </Page>
    </Column>
  )
}

export function CatalogGroups({ view }: { view: ViewId }) {
  const link = useShowcaseLinks()
  return (
    <Column gap="2xl">
      {DEMO_GROUPS[view]?.map(({ label, icon, items }) => (
        <Column as="section" key={label} aria-label={label} gap="md">
          <Heading level={view === 'layouts' ? 3 : 2} size="card" icon={<Icon name={icon} />}>{label}</Heading>
          <Grid as="ul" min="md" stretch={false} gap="lg" aria-label={label}>
            {items.map(({ id, title }) => (
              <PreviewCard
                as="li"
                key={id}
                title={title}
                preview={previews[id]}
                linkId={`catalog-link-${id}`}
                previewId={id}
                {...link(view, id)}
              />
            ))}
          </Grid>
        </Column>
      ))}
    </Column>
  )
}

export function ChapterIndex({ view }: { view: ViewId }) {
  const chapter = VIEWS.find((entry) => entry.id === view)
  if (!chapter || !('description' in chapter)) return null
  return (
    <Page title={chapter.label} lead={chapter.description}>
      <CatalogGroups view={view} />
    </Page>
  )
}
