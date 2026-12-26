// Isolated bench for `DateField`, `DateTimeField`, `DateRangeField` and inline `Calendar`
// (controlled single/time/range fields, «today» in another time zone, quiet compact card portal escape, inline calendar in a padded card,
// Italian WordsProvider localization, short-window scrolling, mobile focus reveal, and bottom Sheet Escape layering).
import * as React from 'react'
import { DatePicker } from '@ark-ui/react/date-picker'
import { parseDate } from '@internationalized/date'
import { LOCALE_BY_LANGUAGE, WORDS_BY_LANGUAGE, WordsProvider, useLocale, useWords } from '../../src/index'
import {
  Button, Card, Cluster, Column, Heading, Separator, Sheet, SheetContent, SheetDescription, SheetHeader,
  SheetTitle, Text,
} from '../../src/primitives'
import {
  Calendar, DateField, DateRangeField, DateTimeField, FormField, calendarWords,
  type DatePick, type DateRange,
} from '../../src/components'

const DUE_PICKS: readonly DatePick[] = [
  { label: 'Nov 18', value: '2026-11-18' },
  { label: 'Nov 20', value: '2026-11-20' },
]

const INLINE_FOCUS = parseDate('2026-11-24')

// Twenty-six hours apart: the two never share a day, so the device's own is wrong for at least one of them.
const EARLIEST_ZONE = 'Pacific/Kiritimati'
const LATEST_ZONE = 'Etc/GMT+12'

export default function DateFieldBench() {
  const words = useWords()
  const locale = useLocale() ?? 'en-US'
  const calendarTranslations = React.useMemo(() => calendarWords(words), [words])

  const [due, setDue] = React.useState<string | null>('2026-11-20')
  const [quietDue, setQuietDue] = React.useState<string | null>('2026-12-03')
  const [reminder, setReminder] = React.useState<string | null>('2026-11-21T09:30')
  const [range, setRange] = React.useState<DateRange | null>({ start: '2026-11-20', end: '2026-11-24' })
  const [inlineDay, setInlineDay] = React.useState<string | null>('2026-11-24')
  const [itDay, setItDay] = React.useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [sheetDue, setSheetDue] = React.useState<string | null>(null)

  const inlineValue = React.useMemo(() => (inlineDay ? [parseDate(inlineDay)] : []), [inlineDay])

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Date field bench</Heading>
        <Text variant="muted" data-testid="date-field-telemetry">
          due:{due ?? 'null'} quiet:{quietDue ?? 'null'} reminder:{reminder ?? 'null'} range:{range ? `${range.start}..${range.end}` : 'null'} inline:{inlineDay ?? 'null'} it:{itDay ?? 'null'} sheet:{sheetDue ?? 'null'}
        </Text>
      </Column>

      {/* Controlled DateField, DateTimeField and DateRangeField */}
      <Column gap="sm">
        <Heading level={2}>Date, date-time and range fields</Heading>
        <FormField label="Due date" help="The day the client expects it" required>
          <DateField value={due} onChange={setDue} picks={DUE_PICKS} />
        </FormField>
        <FormField label="Reminder">
          <DateTimeField value={reminder} onChange={setReminder} />
        </FormField>
        <FormField label="Stay dates">
          <DateRangeField value={range} onChange={setRange} months={2} />
        </FormField>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setDue(null)}>
            Clear due
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Empty fields whose «today» is another time zone's */}
      <Column gap="sm">
        <Heading level={2}>Today in another time zone</Heading>
        <FormField label="Earliest day">
          <DateField value={null} onChange={() => {}} timeZone={EARLIEST_ZONE} />
        </FormField>
        <FormField label="Latest day">
          <DateTimeField value={null} onChange={() => {}} timeZone={LATEST_ZONE} />
        </FormField>
        <FormField label="Latest stay">
          <DateRangeField value={null} onChange={() => {}} timeZone={LATEST_ZONE} />
        </FormField>
      </Column>

      <Separator decorative />

      {/* Compact sm + quiet variant inside a Card proving portal renders outside the card */}
      <Column gap="sm">
        <Heading level={2}>Compact quiet field in a card</Heading>
        <Card data-testid="quiet-date-card" pad="lg">
          <DateField
            aria-label="Due"
            size="sm"
            variant="quiet"
            value={quietDue}
            onChange={setQuietDue}
          />
          <Text id="review-day">Review day</Text>
          <DateField aria-labelledby="review-day" size="sm" value="2026-12-10" onChange={() => {}} />
        </Card>
      </Column>

      <Separator decorative />

      {/* Inline Calendar inside a padded Card */}
      <Column gap="sm">
        <Heading level={2}>Inline calendar in a card</Heading>
        <Card data-testid="inline-calendar-card" pad="lg">
          <DatePicker.Root
            inline
            locale={locale}
            startOfWeek={1}
            fixedWeeks
            value={inlineValue}
            onValueChange={(details) => {
              setInlineDay(details.value[0]?.toString().slice(0, 10) ?? null)
            }}
            defaultFocusedValue={INLINE_FOCUS}
            translations={calendarTranslations}
            className="w-fit max-w-full"
          >
            <Calendar />
          </DatePicker.Root>
        </Card>
      </Column>

      <Separator decorative />

      {/* Italian WordsProvider localization */}
      <Column gap="sm">
        <Heading level={2}>Italian locale and words</Heading>
        <div data-testid="italian-date-section" className="min-w-0">
          <WordsProvider words={WORDS_BY_LANGUAGE.it} locale={LOCALE_BY_LANGUAGE.it}>
            <DateField value={itDay} onChange={setItDay} />
          </WordsProvider>
        </div>
      </Column>

      <Separator decorative />

      {/* DateField inside a bottom Sheet */}
      <Column gap="sm">
        <Heading level={2}>Date field in a bottom sheet</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" onClick={() => setSheetOpen(true)}>
            Open bottom sheet
          </Button>
        </Cluster>
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>Schedule sheet</SheetTitle>
              <SheetDescription>Pick a due date inside a bottom sheet.</SheetDescription>
            </SheetHeader>
            <Column pad="lg">
              <FormField label="Sheet due date">
                <DateField value={sheetDue} onChange={setSheetDue} />
              </FormField>
            </Column>
          </SheetContent>
        </Sheet>
      </Column>
    </Column>
  )
}
