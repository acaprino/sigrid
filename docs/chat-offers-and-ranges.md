# Showing offers and choosing dates

## Acceptance criteria for phase 3

- A first load, a refresh, an incomplete result and a failed refresh have distinct presentations. Refreshing or failing leaves the last values and their original read time visible. One press starts at most one outstanding refresh.
- A comparison names each measure beside its values at narrow widths and uses column headings at wide widths. Missing values and differences make sense without colour. Two or three measures fit at 720, 360 and 240 px without horizontal scrolling, including RTL.
- On the timeline one press selects a single available day or night. Another extends it on the same row. An occupied day cannot be selected or crossed. A blocked crossing restarts on the new day and announces the reason. Mouse, touch and keyboard give the same result. Escape cancels the selection.
- Date fields exclude unavailable dates and impossible spans, including shortcuts. A stay lasts at least one night and its checkout may coincide with the next arrival. The timeline reports its last included date and the field reports departure.
- Existing apps keep their current behaviour unless they opt in. New words are available in English and Italian.
