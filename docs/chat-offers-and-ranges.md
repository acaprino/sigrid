# Showing offers and choosing dates

## Acceptance criteria for phase 3

- A first load, a refresh, an incomplete result and a failed refresh have distinct presentations. Refreshing or failing leaves the last values and their original read time visible. One press starts at most one outstanding refresh.
- A comparison names each measure beside its values at narrow widths and uses column headings at wide widths. Missing values and differences make sense without colour. Two or three measures fit at 720, 360 and 240 px without horizontal scrolling, including RTL.
- On the timeline one press selects a single available day or night. Another extends it on the same row. An occupied day cannot be selected or crossed. A blocked crossing restarts on the new day and announces the reason. Mouse, touch and keyboard give the same result. Escape cancels the selection.
- Date fields exclude unavailable dates and impossible spans, including shortcuts. A stay lasts at least one night and its checkout may coincide with the next arrival. The timeline reports its last included date and the field reports departure.
- Existing apps keep their current behaviour unless they opt in. New words are available in English and Italian.

## Keep the time with the values

Store the validated response and its read time together. Set `loading` before the first result.
Return the fetch promise from `onRefresh`, or use `refreshing` for a read started elsewhere.
Keep rendering the previous children and `readAt` (epoch milliseconds) until the next successful read.
Use `missing` to name gaps in an otherwise usable result and `error` for a failed read.
A rejected refresh has a localised fallback. Omit `onRefresh` for a historical reading.

A comparison fits inside the reading or stands on its own. Supply two or three named measures,
one formatted string or `null` per measure in the same order, and describe each difference in words.
The container width determines whether the labels appear above or beside the values.

```tsx
import { defineChatCard } from '@acaprino/sigrid/assemblies'
import { ComparisonList, SnapshotCard, type ComparisonRow } from '@acaprino/sigrid/components'

type Rates = { at: number, rows: readonly ComparisonRow[] }
const cards = {
  rates: defineChatCard<Rates>({
    label: 'Room rates',
    component: ({ data }) => (
      <SnapshotCard title="Room rates" readAt={data.at}>
        <ComparisonList label="One night for two" sides={['Guest pays', 'Hotel receives']} rows={data.rows} />
      </SnapshotCard>
    ),
  }),
}
```

Pass the registry to `Chat.cards`. Put `{ type: 'card', id: 'rates-1', card: 'rates', data }` in
the turn's parts. Check the data in the app. When replacing the reading, keep its ID and replace
the message object. The [live examples](../showcase/demos/offers.tsx) include a failed read.

## Choose a stay

Use local calendar dates (`YYYY-MM-DD`). Share availability between the timeline and the fields.
In the timeline, `isUnavailable(date, row)` receives the row ID or `null` for the unassigned row.
Provide `onRangeSelect` to make the entire day selectable, including areas occupied by event bars.
The first press reports a valid one-day range. The second extends it in either direction on the same row.
Crossing an occupied date starts a new range at the pressed date and names the obstacle.
Use the arrows to move, Enter or Space to select and Escape to clear. For controlled selection, pass
`range` and clear it in `onRangeCancel`. The selection always includes `end`.

On a phone, offer a `DateRangeField` for the chosen row. With `rangeUnit="days"` both dates count.
With `rangeUnit="nights"`, add **one calendar day** to the timeline's last night for the field's
departure. Subtract one day to go back. A stay requires at least one night. The departure can be
the next guest's arrival. Pass `isUnavailable(date)` to the field to block arrivals and crossings.
The same rule applies to quick choices. A single `DateField` also accepts this predicate.
Recheck stock and availability on the server when saving.
