# Motion patterns

Sigrid uses motion to show direction, respond to a gesture, or explain a change in visible data. Apps opt in with
`MotionProvider` or a component's `animated` prop. Settings are available through `MotionChoice` and can be saved
with `useKeptMotion`. The operating system's reduced-motion preference takes priority over both.

## Transitions by component

| Component | Trigger and behavior | Registry movement |
|---|---|---|
| `Popover`, `Dialog`, `Sheet` | A surface can change direction when it is reopened or closed mid-transition. The surface retains its dismissal and focus behavior. | `popup`, `dialog`, `drawer` |
| `ContentSplit` | A change from list to detail moves toward the start in one-pane mode. Returning reverses the direction and keeps the list's scroll position. Direction follows the writing mode. | `nav-page` |
| `Wizard` | An explicit step change brings in the new step and adapts the height of its body. The new title takes focus. | `nav-page`, `reveal` |
| `ItemList` | Undo can restore the same keyed row while it is still leaving. The restored row starts from its current visible geometry. | `row-exit`, `row-close`, `row-restore` |
| `ReorderList` | The dragged row follows the pointer. The other rows settle where the drop will put them. Keyboard reordering and cancellation use the same order. | `reorder` |
| `Lightbox` | A visible source thumbnail can expand into the same image. The source must still be visible and match the current image for the reverse transition. | `media-expand` |
| `AgentSteering` | A queued note is matched to the receiving step by its ID after the step receives it. When the source is out of sight, the destination gets a local cue. | `note-transfer` |
| `ResponseStream` | Newly arriving words fade in across a bounded 48-word tail window without blur or loops, mid-stream steer/queued chips rise in after first paint, the 3×3 agent pixel mark steps diagonally strictly as live chunks arrive, and Dismiss fades the stopped answer out before unmounting. | `note`, `chip`, `live`, `row-exit` |
| `AttachmentsSection` | The first visible additions from a batch selected together can arrive in sequence. | `row-enter`, stagger |
| `AttachmentViewer` | Ready content replaces a displayed waiting state inside the same viewer. | `result-arrival` |
| `Count` | A discrete numeric change moves in the direction of the change. The latest value is available immediately. | `live` |
| `Waveform`, `Dictation` | A live wave draws the newest levels at its end, and the halo behind the microphone takes the size of the newest level. Both rest with motion off; the words and the time say what is going on. | `live` |
| `OnThisPage` | Optional reading progress reflects the position of the article's scroll container as the user scrolls. | Direct value |
| `GraphCanvas` | A layout change moves the nodes to their new places. When a path changes, newly active edges light in sequence. | `graph` |

## Wiring examples

- `Lightbox` accepts `origin={{ imageId, element }}`. Pass the original thumbnail image and its ID when opening the viewer.
- In `AttachmentsSection`, call the second argument of `onAttach(payload, confirm)` with the IDs assigned to the newly selected files. Call `confirm(ids)` before or alongside the update that adds the rows.
- Add `progress` to `OnThisPage` in a reading view. It reads the shared scroll container of the article headings.
- Set `MotionChoice`'s `text.advanced.duration` formatter to show the current per-movement time beside its switch and speed control.

## Implementing a movement

- Start from the component and the action or data change that triggers it. Keep the first render still.
- Reuse a named movement when it conveys the same thing. Add new timing or distance to the [registry](../src/internal/motion-registry.ts).
- Apply the new UI state as the action happens. When a gesture or state change interrupts the animation, continue from the current geometry and discard obsolete completion work.
- Keep semantic state, focus and announcements tied to the action. The transition may finish later. Temporary visual copies stay out of the accessibility tree and pointer handling.
- Test with repeated input, with motion disabled, and with system reduced motion. Check wide and 390 px layouts, touch cancellation, focus return and logical direction in RTL.

`MotionChoice` groups movements by what they do. Pass `movements` to show a group of selected movements next to a demo.
The showcase provides a Motion settings panel on every component page. Shared choices take effect on the demo as you
change them and stay available on other component pages.

A preset provides the starting times and behaviors. Global pace and
individual speed can adjust those times. The Calm preset keeps its base durations at or below 200 ms, including its
settling springs.
