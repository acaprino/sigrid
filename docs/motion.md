# Motion patterns

Sigrid uses motion to show direction, respond to a gesture, or explain a change in visible data. Apps opt in with
`MotionProvider` or a component's `animated` prop. Settings are available through `MotionChoice` and can be saved
with `useKeptMotion`. The operating system's reduced-motion preference takes priority over both.

Motion starts off. A preset describes what can play once enabled. A colour tone or a theme's
pace never enables playback. In an app, inherit the saved choice. A local `animated` prop can
override the provider switch where supported, so avoid forcing it on over a person's opt-out.
The registry checks `off` first. Minimal keeps only essential movements, even with an explicit
`on`. Keyboard movements need a named opt-in in every preset. Rich-only effects can be opted
into by name in Calm. Recheck the still state after changing the theme.

## Choosing motion

1. Keep the first view steady. Use movement to follow a gesture, retain the identity of a selected item or show what changed in a visible value. Keep the target, focus, accessible name and new value available throughout. One part has [an exception](#the-one-first-view-that-moves).
2. Prefer the component's built-in response. A drag tracks the pointer, a release settles from the current position and Escape cancels a preview. Repeated input takes effect immediately.
3. Use a single motion setting for the app. A theme chooses the default pace, easing and figure treatment. The app enables motion, and the person's settings refine it. An explicit `animated={false}` disables the part's optional animation where that prop is offered.
4. Keep a static cue. With system reduced motion or motion switched off, show the result immediately. Use repeating effects only for an explicitly chosen preview, a decorative surface or an active process. Keep skeletons and idle task controls still.

| Choice | Stored preset | Default behaviour at pace 1 |
|---|---|---|
| Rich | `premium` | Menus open in 190 ms, dialogs in 280 ms and drawers and pages in 340 ms. Springs, stagger and follow-through are enabled. The choices of a menu arrive 16 ms apart. Continuous motion plays. |
| Calm | `calm` | Menus and dialogs open in 140 ms, larger surfaces in 190 ms. Bounce, stagger, follow-through and continuous motion start off. |
| Minimal | `quiet` | Keeps essential feedback such as a press. Skips the fan spring, panel travel and rolling figures. |
| Off or system reduction | No preset change | A direct drag still works. Changes settle immediately and the saved preference is preserved. |

These times describe surface transitions. A movement can have its own timing, spring or speed. Theme pace and each movement’s speed setting multiply the base duration. A saved opt-out remains in force when the theme changes. Keyboard-intensive changes such as a tab panel switch start without travel.
See the [technical reference](reference.md#motion) for persistence and the [screen rules](screen-rules.md) for interaction defaults.

## ADHD-first motion

Motion in Sigrid answers a decision of the person: a press, a choice, a drag. It never competes for attention with
the task. These rules hold for every part and every app. The registry, the stylesheet and the audits check them,
so a new movement that breaks one fails a test.

### The rules

1. **Everything is optional.** Motion is off until the app turns it on (`MotionProvider animated`, or a part's
   `animated`). The person then chooses a preset, each movement and its speed. The system's reduced-motion
   preference wins over all of them. With motion off or reduced, no part keeps a transition or animation time.
2. **The action comes first.** The new state, the focus and the announcement happen on the gesture. The movement
   follows and can be interrupted. Nobody waits for an animation to finish before the next press.
3. **A movement has a budget.** At base pace and speed, a registered gesture response takes at most 340 ms in Rich or 190 ms in Calm. A
   movement met many times a day stays at 280 ms or less. What leaves is quicker than what arrives. Two movements last
   longer because they answer no gesture, and both play once: `attention`, and `figure-fill` ([its scope](#the-one-first-view-that-moves)).
4. **The keyboard is still.** A change swept from the keyboard many times a day (the command palette, a tab panel)
   starts without travel in every preset, until the person turns that movement on.
5. **One thing moves, where the eye already is.** At base pace and speed a surface grows from its trigger. Rows that arrive together come
   one after the other, the first six, and are all there within 350 ms (a menu's choices within 250 ms).
6. **Keep idle controls and skeletons still.** A shimmer, a marquee, a trail or a living background is *continuous motion*, the
   `loop` movement: it plays in Rich, starts off in Calm and never plays in Minimal. A part that waits (the ring of
   a busy button) and a measure of the person's own gesture (the fill of a held press) are not decoration and stay.
7. **A signal from elsewhere passes once.** A count pulses once and a light passes once (`Attention`), never in a
   loop. A still `Dot`, `Count` or `Badge` stays beside it: the movement is never the only sign.
8. **The pointer passing is not a decision.** A control that leans, lights or opens its label under the pointer is
   a movement the person can hold, apart from the colour of the state under the pointer, which is essential.
9. **The first view is steady.** Nothing animates on first paint. A part that opens later, by a press, may.
   `BodyProgress` has [the one exception](#the-one-first-view-that-moves).
10. **Finishing feels different from saving.** A completed path has its own movement (`peak`, `pop`, `stamp`),
    flat in Calm and absent in Minimal, with its still result in the content.

### The one first view that moves

`BodyProgress` fills its figure while it turns twice, in about 1.9 s, with the movement `figure-fill`. The owner chose it
on 2026-12-22 among three animated prototypes. It is the one exception to rule 9 and, with `attention`, to the budget of
rule 3. Its scope:

- **Once.** It plays the first time a part is mounted with a figure (who it is and how it stands) not yet seen on the page, when it
  comes in sight, and not again until the page is loaded again. Whoever comes back to the screen finds the figure at its
  value, and a change of `figure` or `stance` in place is immediate.
- **Rich only.** It starts off in Calm, where a person can opt in, and never plays in Minimal. With motion off or
  reduced the figure and the number are at their value from the start. Where it does play, both start from zero, and the number appears with the first slice: it never reads a zero that is
  not true. A figure that takes more than 1.5 s to arrive in sight does not fill, and the number is written at once. A tap, or a
  scroll of the page that starts on the figure, does not end it.
- **Held by a switch.** **Moves by itself** (`itself`) holds it together with the loops, and **Figure filling** holds it
  alone. Theme pace and its own speed change its time, as for any movement.
- **It gives way.** A finger that turns the figure or a press of its arrows ends it at once, at the full value. The rest of the
  page never waits for it. A screen reader hears the real value from the start.
- **Drawn, not styled.** The figure is pixels on a canvas, so its own scene asks for the frames, and only while something
  changes. Times, presets and switches are still the registry's.
- **Only there.** A later change of the value is an ordinary change (`count-up`, within the budget). No other part, and no
  app, takes this as leave to animate a first view: a new exception is the owner's decision.

### What a person can hold still

`MotionChoice` offers the presets, the four behaviours, and three switches for **movement the person did not
start**. Each switch holds every movement of one cause and leaves the rest of the choice as it is:

| Switch | Cause | Movements it holds | Rich | Calm |
|---|---|---|---|---|
| Moves by itself | `itself` | `loop`, `figure-fill` | on | off, opt-in |
| Follows the pointer | `pointer` | `hover-follow`, `magnetic`, `spotlight`, `button-expand` | on | glide and label on, lean and light opt-in |
| Signals from elsewhere | `elsewhere` | `cue`, `attention`, `note-transfer`, `word-handoff` | on | count and note on, light opt-in |

Turning a switch off turns its movements off. Turning it on returns them to what the preset says, and opts them
in where the preset plays none. In Minimal the switches are disabled, because only the press, the colour of
state, waiting and the hold play there. The same movements keep their own switches under **Each movement**.

```tsx
import { MOTION_CAUSES, withCause } from '@acaprino/sigrid'

// A «Focus» command of the app: hold everything the person did not start, keep the rest of their choice.
const focused = MOTION_CAUSES.reduce((next, cause) => withCause(cause, false, next), kept.settings)
change({ settings: focused })
```

`kept` and `change` come from `useKeptMotion`. `causePlays(cause, settings)` says whether a cause moves now, and
`MOVEMENTS_BY_CAUSE` lists the movements of each.

### What checks the rules

- `test/motion-rules.test.ts` holds the budget, the keyboard's stillness, what Minimal keeps, the length of a
  sequence and the causes as contracts of the registry.
- `test/browser/systems/motion-stillness.spec.ts` opens every bench part with motion off and again with reduced
  motion, and reads the computed style of every element: none may keep a transition or animation time.
- In an app, `sigrid-look` and `auditPage` report `reduced-motion` for a part that still animates or eases where
  the view asks for reduced motion. See [the checks](checks.md).
- A third-party part follows the same switch. `Dock` and `Terminal` set the times of Dockview and xterm to zero
  until motion is on, then to the registry's. The caret of the code editor is the library's own and keeps blinking.

## Protocol: Motion Primitives + Sigrid shell

Every new animated component or new animation in Sigrid starts from **Motion Primitives** (`ibelick/motion-primitives`,
MIT) wrapped inside Sigrid's configurability shell:

1. **Engine:** adapt or compose from the Motion Primitives pattern — in `src/components/motion/*` (`@acaprino/sigrid/motion`)
   for standalone primitives, or inside the lazy `motion-impl` chunk (`src/internal/motion-primitives.tsx`) when wiring
   motion into core primitives/components. Never hand-roll custom CSS keyframes, raw rAF loops, or bare `motion` calls
   that bypass Sigrid settings.
2. **Configurability shell:** route every spring, duration, blur, stagger and effect through `useMotionBridge` /
   `MotionEngineRoot` (subpath) or `resolveMotionSpring` / `allowsMotionBlur` / `MOTION_PHYSICS` + `useMotion` (core)
   so `MotionProvider`, `MotionChoice` presets (`Rich` / `Calm` / `Minimal`), `pace`, per-movement toggles/speeds,
   `effects` and `prefers-reduced-motion` stay authoritative.
3. **Lightness & craft:** keep zero static `motion` imports in `index`, `primitives`, `components`, `layout` and
   `assemblies` (`test/layers.test.ts`), add zero new npm dependencies (use native `ResizeObserver` / `useElementSize`
   and Sigrid `<Icon>`), scope pointer listeners with `AbortController` + touch gating, keep visual effects in theme
   tokens (`src/styles/theme/motion.css`, `forced-colors` in `accessibility.css`), and preserve clean `textContent` and
   instant static markup when motion is off or reduced.

Reuse a surface, disclosure, press or value pattern before adding a renderer. For example, anchored pickers use
`useMotionAllowed` and the existing `data-surface-motion` rules. They need no second entrance callback. When a
renderer also needs the loaded engine, `useMotionState` provides both checks through one subscription.

A part whose elements become Motion's with the chunk (the rows of `ItemList`, `AttachmentsSection` and `FilterPopover`,
the cells of `MediaGrid`, the article of `ResponseStream`) is drawn afresh when it takes the chunk. Drawn before the
chunk arrived, it takes it with `useSteadyMotion`: as the chunk arrives, or at a later drawing while the focus is not
inside it, so a focused row keeps its focus. What a row holds only in its own state (an open disclosure) starts again
at that moment. An app with motion on calls `preloadMotion()` at startup, before its first render, so its first screen
mounts with the chunk and nothing is drawn afresh.

## Media, state changes and feedback

`MediaGrid` moves the same keyed targets when its filter, order, layout or columns change. A filtered-out
cell leaves immediately. Each [remaining cover](patterns.md#browsing-media) glides from its old
place to its new one by position only, its size changing at once, in the time of `reorder` (Motion's layout
projection, `glide` in the lazy chunk). A resize does not move them. Until the chunk has loaded, a change is
immediate; a grid drawn before it takes it as described above. `FlipCard` keeps a separate switch
and makes the hidden face inert. `MotionText` accepts `word`, `character`, `flap` or shared-layout `morph` (with
optional `effect` presets such as `fade-in-blur`, `blur`, `slide`, `scale`, `fade`) driven by real Motion springs
inside the lazy `motion-impl` chunk, keeping the full phrase available to assistive technology and staying still on
first paint. `Milestone` emits one burst when its trigger changes (`burst` in the lazy chunk; until the chunk has
loaded, a change stays still).
Keep the completed state in its children. The animation alone cannot convey completion.

`DotMatrix` reads rows of intensities between zero and one. Give it a label that describes the data.
`VoiceOrb` displays a host-supplied level and status. Neither reads a microphone.
`SilkStage` is the ground of a whole screen about one thing: two folds of silk in the accent's soft tints, tied to its
top and bottom edges, that rise with `level` and are fuller while `lit`. It is drawn once, with no canvas and no loop,
and is still without motion. Use it once on a screen, never behind a list people work in all day. Behind one wide card it
takes `form="card"`, which falls from the end side alone. `FocusCard silk` is that card: the thing to do now, at the top
of its screen.
`MaterialSurface` from `@acaprino/sigrid/primitives` offers six textures. Paper and mesh are static.
Set `shader` to request WebGL 2 for the four textures below. Each keeps a static fallback when
WebGL is disabled, unavailable or loses its context.

| Texture | Behaviour |
|---|---|
| `silk` | `level` moves the sheen from 0 to 1. It redraws on input or resize. |
| `ember-glow` | A warm light rises from the lower edge. Keep light text in the dark upper area. |
| `fibra` | A wave of dots uses the local accent with a clear centre for a reading. Give it a wide area. |
| `node-pulse` | A gold pulse follows a fixed route over dark contours. Each node lights up on arrival and fades. Use it behind a site header or an app welcome panel. |

```tsx
import { Button, Cluster, MaterialSurface } from '@acaprino/sigrid/primitives'

export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <MaterialSurface texture="node-pulse" shader>
      <Cluster pad="md">
        <Button variant="outline" glass="dark" onAction={onStart}>Get started</Button>
      </Cluster>
    </MaterialSurface>
  )
}
```

Ember glow, Fibra and Node pulse are continuous motion. They hold a single frame unless motion and the `loop` movement play (Rich, or turned on in Calm) and the system allows them.
Their animation pauses offscreen and in hidden tabs. In the showcase, use **Primitives → MaterialSurface**
for the toolkit versions and **Shaders** for editable WebGPU studies with photo controls.

### Using a Sigrid study in an app

Install the optional peer with `npm install shaders@5.0.1`. The 44 studies in **Shaders → Studies** are
named exports from `@acaprino/sigrid/shaders`. **Copy React code** imports the selected preset and
includes your edits. For a procedural background, **Save preset WebP** downloads its original still.
Serve it at the copied path, or supply your own poster to match a custom crop or colour treatment.

```tsx
import type { ReactNode } from 'react'
import { ShaderArtwork, irisFold } from '@acaprino/sigrid/shaders'

export function SignInPage({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-svh">
      <ShaderArtwork preset={irisFold} poster="/shader-iris-fold.webp" maxFps={30}>
        <div className="grid min-h-svh items-center p-6">
          <div className="w-full max-w-sm rounded-lg bg-paper p-6 text-ink">{children}</div>
        </div>
      </ShaderArtwork>
    </main>
  )
}
```

Place the sign-in form inside `SignInPage`. For a card or a section, use the same `ShaderArtwork`
inside the clipped surface. The content can set its height. An empty background needs a sized parent.
The backdrop sits behind the content and ignores pointer events. Leave off `aria-label` for decoration.
For a meaningful image,
set it to a description of the result. For a photo treatment, pass `photo` with an image URL the app
can load. Red grasp, Frosted figure and Aftertouch require a photo. Other studies can light one.
The gallery's stock photographs stay in the showcase. Use only trusted preset definitions.

The renderer loads on first visibility. The app's motion preference, system reduced motion,
**Live values** and **Continuous motion** govern playback. An unedited procedural study with a
poster needs no renderer when motion is off. Edited studies and photos can still draw a single frame.
The poster or original photo stays behind the canvas if WebGPU is unavailable. Use `paused` to hold
the current frame. The **Motion** tab offers a 30 or 60 fps cap. A lower cap reduces the number of
frames drawn per second while preserving the animation speed, colour and resolution.

### Meduse and pointer tracking

In **Shaders → Studies → Meduse → Effect**, choose a subject and optionally enable **Follow pointer**.
The 40 subjects include networks, computers, data, sea life, hands, people, sports, space and nature.
**Hands → Creation of Adam** fills the scene with two reaching hands. Their fingertips approach and
withdraw as the wrists turn. The pointer steers the gap between them. Keep the centre clear of text.
Mixed reef, Mixed subjects and Digital mix combine five silhouettes on wide screens and three in portrait.
The same choice sets the poster download and the copied React example.
Change the subject to begin a new scene.

```tsx
import { meduse, ShaderArtwork } from '@acaprino/sigrid/shaders'

export function StarField() {
  const stars = meduse.subjects!.findIndex(subject => subject.label === 'Stars')
  return (
    <ShaderArtwork preset={meduse} poster="./shader-meduse.webp" maxFps={30}
      tuning={{ followPointer: true, values: { fxSubject: stars } }} />
  )
}
```

Save the WebP for the selected subject. `fxSubject` indexes `meduse.subjects` from zero (jellyfish).
The optional `fxWriting` input runs from 0 to 100 and controls the light around a prompt.
Tracking starts off. While playing, a mouse or pen pulls the subjects towards it. Leaving the surface
releases them. Touch keeps its scrolling gestures. Motion, Live values, Continuous motion, Magnetic pull
and follow-through must all be enabled. Pausing freezes the last position. Supply a normalised `spot`
to drive the pointer yourself instead. System reduced motion always stops automatic tracking.

### Choosing a shader for a screen

In **Shaders → Studies**, choose **Web apps** in the preset strip to jump to six original backgrounds.
Try `irisFold` beside a sign-in form, `porcelain` behind a light card, `silkCurrent` across a section,
`daybreak` on a welcome screen, `lunarGrid` behind a dark dashboard and `meduse` around a centred prompt. Porcelain and Daybreak suit
dark text. The other four leave room for light text. Check the contrast again after editing.

Switch from **Artwork** to **Screen** and choose **Journal cover**, **Card**, **Section**, **Login**
or **Onboarding**. Use **Full screen** to check the crop. These layouts illustrate the available space.
The canvas fits the selected surface. The exported PNG contains just the artwork at that size.

- **Backgrounds** uses stock React components from `shaders@5.0.1`. Fluted glass and Light leaks
  suit a wide cover. Nebula and Blue plasma reinterpret the original studies with different geometry.
- **Studies → Use preset frame** starts from the original WebP. Choose **Save source WebP** and
  serve it beside the page that uses the copied code. Raise **Wave strength** to add library motion.
  The still preserves the composition. The original timing and photo edits stay in **Studies**.
- **Photo effects** applies Pixel art, ASCII, Dither or Halftone to a sample or a file in this tab.
  Choose **Original** to compare. Dither starts with a 2 × 2 Bayer matrix and offers 4 × 4 and 8 × 8.
  In the copied code, replace `./photo.jpg` with the URL of the image the app will serve.

For **Backgrounds** and **Photo effects**, **Copy React code** imports only from `shaders/react`.
Install that package in the consuming app, give the parent a height and provide a still behind the canvas
for browsers without WebGPU. The gallery freezes motion when the system requests it. Follow the
[app’s motion settings](#choosing-motion) when setting speed in production. Without WebGPU the gallery
shows a preset still or the original upload and updates the copied settings. **Save preset WebP**
downloads the unmodified preset in that case. Live processing and PNG export require WebGPU.

In **Shaders → Studies → Node pulse**, adjust node size, link width, glow, trail length and pulse speed.
The `MaterialSurface` texture uses a fixed design and inherits the app’s motion preference.
Use the static SVG by omitting `shader`. Children appear directly on the network. Give text a solid
surface and check controls against the brightest part of the animation.
For actual relationships, import `GraphCanvas` from `@acaprino/sigrid/graph` and include
`@acaprino/sigrid/graph.css`. Pass `model="graph"`, an `aria-label`, `nodes` and `edges`.

## Full Motion Primitives kit (`@acaprino/sigrid/motion`)

Apps that want any of the 33 Motion Primitives (`ibelick/motion-primitives`, MIT) inside Sigrid's configurability
shell (`MotionProvider`, `MotionChoice` presets, `pace`, `effects`, `prefers-reduced-motion`, theme tokens and
icon packs) can import them from the tree-shakeable `@acaprino/sigrid/motion` entry. Core entries keep the Motion engine in a lazy chunk.

- **Text (8):** `TextEffect`, `TextMorph`, `TextLoop`, `TextRoll`, `TextScramble`, `TextShimmer`, `TextShimmerWave`, `SpinningText`
- **Numbers (2):** `AnimatedNumber`, `SlidingNumber`
- **Surfaces & pointer (7):** `Magnetic`, `Spotlight`, `Tilt`, `BorderTrail`, `GlowEffect`, `Cursor`, `ProgressiveBlur`
- **Layout & scroll (6):** `AnimatedBackground`, `AnimatedGroup`, `InView`, `TransitionPanel`, `InfiniteSlider`, `ScrollProgress`
- **Containers & widgets (7):** `MotionAccordion`, `MotionDisclosure`, `MotionDock`, `MotionCarousel`, `ImageComparison`, `ToolbarDynamic`, `ToolbarExpandable`
- **Overlays (3):** `MotionDialog`, `MorphingDialog`, `MorphingPopover`

Each primitive inherits `MotionProvider`. A local `animated` enables the component only when its named movement
is allowed. The ones that keep moving by themselves (`TextShimmer`, `TextShimmerWave`, `TextLoop`, `SpinningText`,
`BorderTrail`, `GlowEffect`, `InfiniteSlider`) are the `loop` movement and rest on their still form without it. The preset, individual switches and system reduced motion still apply. The global `pace` and the
movement's speed multiply together, including for a button's press and release.

In the showcase, open **Motion settings** and switch from **List** to **Board**. Follow the same three files,
save the view and compare the change under Rich, Calm and Minimal. Change **Review score** with the pointer or arrow
keys to see a rating and percentage update together. Follow **Colour fan** to try a direct drag. **Loop effects**
starts the continuous examples.
Press **+13** twice quickly to try an interrupted count. Both `Count` and `SlidingNumber` keep the latest value
as real text throughout the change. Only the outgoing digit is drawn separately.

## Numeric updates by theme

Apply the preset once with `applyThemePreset(document.documentElement, preset)` and enable movement with
`<MotionProvider animated>`. The preset supplies easing, pace and `motion.figures`. You can also pass
`<MotionProvider animated {...preset.motion}>` at the app root. A partial override such as
`extendTheme('kinetic', { motion: { pace: 1.2 } })` keeps the choice for figures.

| Theme | Figures | Default duration | Example |
|---|---|---|---|
| Kinetic | normal | 190 ms | Calories remaining when logging a meal or undoing it |
| Brera | normal | 181 ms | Decisions awaiting approval |
| Dreamdiver | fast | 126 ms | Numeric metrics in a workspace |
| Andante | fast | 126 ms | Remaining tasks after completion or Undo |
| Neo-Tokyo | fast | 105 ms | Open gates |
| Ashfall | faster | 95 ms | Unread mail |
| Meridian | faster | 77 ms | Businesses found during a scan |
| Margin | still | 0 ms | Prices during a burst of market updates |
| Velina | still | 0 ms | The outstanding balance after recording a payment |
| Lume | still | 0 ms | The brightness percentage while dragging the slider |

Use `<Metric label="Revenue" value={revenue} format={money.format} />` or
`<Count figure value={remaining} showZero format={integer.format} />`. Pass numbers so Sigrid knows the direction.
The value rolls up on an increase and down on a decrease. Units can stay outside the moving span.
The first paint and a preformatted main value stay steady. A numeric change in a metric’s separate delta can roll with the figure. Small queue counts use the shorter `live` timing.
Use `rolling={false}` to keep a particular value steady, `rolling` to request a roll explicitly, or `interpolate`
to count through intermediate values. The user’s motion settings and reduced motion take priority.

## Transitions by component

| Component | Trigger and behavior | Registry movement |
|---|---|---|
| `Button` | Press compresses to 96% (max 2 px per edge) and returns on the lively spring in `Rich` (flat in `Calm`). Optional `magnetic` gently pulls toward a desktop pointer (up to 10 px); optional `expandLabel` reveals the label on hover or keyboard focus (always shown on touch); optional `morph` collapses the inner capsule into a busy ring and confirms in success green with a drawn checkmark (0 px outer shift, R14); optional `hold` + `holdText` sweeps a progress fill across the button; optional `pop` fires a radial burst and icon bounce when pressed flips on; optional `disabledReason` pops an anchored info pill on press; optional `glass` adds a frosted translucent surface over media with opaque fallbacks. | `press`, `magnetic`, `button-expand`, `button-morph`, `hold`, `pop-burst`, `reject` |
| `Switch` | Thumb settles smoothly across the track. Optional `bouncy` uses the elastic `bouncy` spring with press squash-and-stretch when both `switch-bounce` and `effects.bounce` are enabled. Calm starts with both off. | `colour`, `pop`, `switch-bounce` |
| `SlideToConfirm` | The thumb follows the pointer and signals the confirmation threshold. Releasing early, pressing Escape, Home or the backward arrow, or adding a second finger cancels the drag. The forward arrow advances in steps. Enter, Space and End confirm when no drag is active. A refused confirmation shows a status and keeps keyboard focus available for retry. Recoil follows the motion preference. | `press`, `detent`, `rubber`, `reject`, `stamp` |
| `NumberField` | Each step changes the number at once. The buttons have the press of `Button`. Holding one repeats the step. | `press`, `detent` |
| `PinInput`, `FormField` | Segmented OTP/PIN code entry and labelled fields trigger horizontal recoil on every failed attempt (`errorKey` re-triggers even identical messages). | `reject`, `colour`, `stamp` |
| `SpeedDial` | Round plus button morphs 45° into a close icon and fans 2–5 labelled action pills out with staggered spring motion. Closing, the pills and the scrim fade together in 90 ms, with no stagger, and the menu is inert meanwhile. The fan and the exit are the chunk's `fan` (Motion's `AnimatePresence` and variants with `delayChildren: stagger`); until the chunk has loaded the dial opens and closes at once. | `speed-dial`, `icon-morph`, `press` |
| `ColorFan` | Drag the folded deck or tap the pin. With stagger enabled, the outer cards lead through the middle of the arc. Selection raises the chosen family with bounce enabled and marks the exact shade. Cancelling restores the previous choice. | `color-fan`, `press`, `detent` |
| `CopyButton` | Optional `confirmFill` smoothly shifts the button fill to success green with a stamped checkmark and self-resetting confirmation label. | `colour`, `stamp` |
| `MorphIcon`, `DrawerButton` | Three horizontal menu lines morph into an X (outer lines rotate ±45°) or a plus turns 45° into an X when toggled. | `icon-morph` |
| `Card` | Optional `expandable` opens its detail region in place from the card's position with follow-through; optional `spotlight` moves a subtle neutral `ink`-token light under a desktop pointer in `Rich`. | `card-expand`, `spotlight` |
| `Attention` | One pass of light crosses a part when its `trigger` changes to a new value: an update is ready behind a toolbar button, a row was added, a figure changed. It plays once and never loops, toward the `start` edge by default (`toward="end"` reverses it; it mirrors in RTL). Wrap one control, or draw it with no children inside a `Toolbar`, row or `Card` to light that part edge to edge. The form is the theme's (`ThemeDef.attention`): a soft `sheen` (1360 ms), or a thin `laser` line with a tight glow and no tail (1020 ms, Neo-Tokyo). Enabled by default in Rich, available by explicit override in Calm. Keep a still `Dot`, `Count` or `Badge` beside it, which is the only sign without motion. | `attention` |
| `Popover`, `DropdownMenu`, `Select`, `Dialog`, `Sheet`, `NavPages` | A surface reverses cleanly from its current mid-flight position when reopened or closed mid-transition. Pass optional `origin` to `Dialog`, `DialogContent`, `SheetContent` or `NavPages` to expand via FLIP geometry from the tapped control or card: Motion's `animate` in the lazy chunk (`expandFrom`), on the calm spring. Until the chunk has loaded, the surface plays its own entrance. | `popup`, `dialog`, `drawer`, `screen-expand` |
| `Select`, `DropdownMenu`, `SearchableSelect` | As the list opens, its first six choices arrive 16 ms apart, each fading in and coming down 4 px over 140 ms. Later choices arrive with the sixth, so the whole list is there within about 240 ms. It closes all at once and faster, with the surface. Rich only by default: it needs both the `popup-items` movement and `effects.stagger`. A choice that mounts later (a filtered list while typing), a submenu, a `Menubar` menu (`staggerItems={false}` on `DropdownMenuContent`) and a phone picker that becomes a sheet stay still. | `popup-items`, `popup`, stagger |
| `Combobox`, `ChipsInput`, `SearchableSelect`, `EmojiPicker`, `ColorPicker`, date fields | The popup follows the resolved anchor. A phone picker that becomes a sheet enters from the bottom without scaling. | `popup` |
| `Calendar`, `SaveStatus` | The date range or status label changes inside its existing control or live region. | `note` |
| [Optional details](patterns.md#summaries-and-secondary-actions) | User presses use the built-in disclosure. Crossing `collapseBelow` or revealing a field error updates the panel immediately. Contextual actions reserve their space even when motion is off. | `reveal` |
| `Slider`, `RulerSlider`, `Rating`, `ImageCompare`, `ColorPicker` | The grip or preview mark grows while the pointer is active. The value follows the pointer directly. On `Slider` the optional `valueBubble` follows a drag even when the grip stays still. | `detent` |
| `MultiPane` | A tucked column uses the sheet's own entrance and exit. A [bottom pane](patterns.md#a-pane-over-the-workspace) follows the handle directly. Changing height keeps the same content and title available without a second entrance. | `drawer` |
| `ScrollArea onRefresh` | The list follows the pull. The icon shows progress to the threshold when enabled. The list returns on release or cancellation. With motion off or reduced the list returns immediately and the status still reports the outcome of a failed request. | `detent`, `rubber` |
| `RotaryDial`, `WheelPicker`, `DayStrip`, `Swatches` | A press compresses the readout or choice. The selected day or colour settles into place. | `press`, `colour`, `pop`, `detent` |
| `ToolbarTabs`, `BottomTabs` | The line under the chosen view slides from the old view to the new one on the calm spring (the chunk's `Highlight`, as the tint of `Tabs` does). The arrows only move the focus, so the line stays still until Enter or Space chooses a view. Before the chunk has loaded, with motion off or reduced, the line is under the new view at once. It is one element in every state, so a theme that hides it (`BottomTabs` `pill`) hides it moving or still. | `tab-pill` |
| [`FullscreenMenu`](patterns.md#full-screen-navigation) | The default `circle-reveal` starts at the opener. `pill-expand` starts at its rounded bounds. `curtain` descends from the top, `blinds` opens five strips together and `liquid` follows a curved edge. `push-back` enters from the start as the app body recedes. Outside `AppShell`, pass `pageRef` for the receding page. Without it only the panel moves. The opener's icon stays still under the panel, which has its own Close button. The menu closes immediately. Minimal, reduced motion, a disabled movement and a still-loading engine show the whole menu at once. | `screen-expand` |
| `Sidebar`, `Rail`, `Drawer`, `NavList` | [Navigation rows](#navigation-rows) paint hover, press and selection at once, with nothing gliding or sliding between rows. The sidebar panel and drawer slide, and folder or group arrows follow expansion. | `sidebar`, `drawer`, `reveal` |
| `SidebarGroup rail="menu"`, `Sidebar search="adaptive"`, `WorkspaceSwitcher` | Rail collections and search use `Popover`. The workspace choice uses a radio `DropdownMenu`. The closed heading keeps a static indication of the active place. | `popup` |
| `NavDock`, `NavStrip`, `ToolbarButton` | Each navigation has its own moving selection mark. Toolbar commands respond to the press. | `tab-pill`, `press` |
| `Disclosure`, `FieldGroup collapsible`, `SaveStatus.details`, `Reasoning`, `ChainOfThought`, `Tree`, `ItemGroup`, `AgentTrail`, `AgentHandoff`, `TraceWaterfall` | Opening a group reveals its contents in place; `Reasoning` and `ChainOfThought` auto-open while `busy` and fold when settled unless toggled by the reader, stamping completed `Steps` marks once. | `reveal`, `stamp` |
| `ItemGroup settle`, `AppShell` under a `PillBar` | A touch scroll at rest within 24px of the start of a group settles on it with the browser's own smooth scroll, and jumps there with motion off or reduced. The content of a frame fades out before a floating bar by its own scroll position, never by a timer. | The glide: the provider's enable switch and reduced motion, with no named movement and no switch of its own (as the frame's scroll to the top). The fade: the system's reduced motion only |
| `PermissionRequest`, `Inquiry` | Inline human-in-the-loop cards added after first paint arrive on the surface spring (`animateChatArrival`); answering, skipping or re-opening via «Change» morphs the card's height between the form and settled status receipt while sliding/unblurring the stage and stamping + drawing the check or minus mark once (`morphDecisionStage` in the lazy chunk). | `note`, `stamp`, `busy`, `popup` |
| `ChangeSummary` | Rows there at first paint are still. A row added after it fades in on the enter curve (the chunk's `arrive`); before the chunk has loaded, at once. A removed row goes at once. | `row-enter` |
| `DecisionInbox`, `AgentTrail` | A folded decision opened with a pointer press, or the next one after an answer, reveals its detail and answers in place, and so do the answers of a waiting step. From the keyboard both open at once. Decisions open at first paint are still. | `reveal`, `row-exit`, `row-close` |
| `Dock`, `Terminal` | Tabs and groups making room, the place a dragged tab will land and the scrollbars take the toolkit's times with motion on. With motion off or reduced they change at once. | `reorder`, `colour` |
| `CodeBox`, `FileChangesReview`, `ToolCallCard`, `ToolCallGroup` | A pointer press reveals details or changes the height limit. Keyboard toggles are immediate. A height limit changes immediately when intrinsic size interpolation is unavailable. | `reveal` |
| `Progress`, `ProgressRing`, `ProgressSegments`, compact `Steps` | Built-in numeric labels roll as the value changes. Custom text, countdowns and status words remain literal. Screen readers receive the new value immediately. | `progress` |
| `ContentSplit` | A change from list to detail moves toward the start in one-pane mode. Returning reverses the direction and keeps the list's scroll position. Direction follows the writing mode. | `nav-page` |
| `Wizard` | An explicit step change brings in the new step and adapts the height of its body on the calm spring (the chunk's `resize`; until the chunk has loaded, the height changes at once). The new title takes focus. | `nav-page`, `reveal` |
| `CommandPalette` | A page opened or left with the pointer slides 16 px in from its side and fades in, and the body eases to its new height (the chunk's `enterPage` and `resize`). The keyboard's page changes, and those before the chunk has loaded, are immediate. Direction follows the writing mode. | `nav-page` |
| `ThemeShell` places on a phone (`BottomTabs`) | A place chosen on the tabs or by a sideways swipe comes 56 px in from its side and fades in (the chunk's `enterPage`; before the chunk has loaded, at once); a finger that takes it meanwhile has it at once. What the finger lets go of settles back on the calm spring (the chunk's `settle`; before the chunk has loaded, at once). | `swipe-page`, `nav-page` |
| `ItemList` | Rows added after the first paint fade and come down 4 px, one after the other. A removed keyed row fades toward the side it was swiped to (or 12 px to the left), holds its empty room for `exitHoldMs`, then closes up. Undo can restore the same keyed row while it is still leaving. The restored row starts from its current visible geometry. Each row is a `ListRow` in Motion's `AnimatePresence` (the lazy chunk); until the list has taken the chunk (`useSteadyMotion`), changes are immediate. Rows of a list with a missing key come in together. | `row-enter`, `row-exit`, `row-close`, `row-restore` |
| `ReorderList` | The dragged row follows the pointer. The other rows settle where the drop will put them. Keyboard reordering and cancellation use the same order. | `reorder` |
| `Board` | A card taken with the pointer follows it on every frame, with no animation. Let go in a lane, it is in its place in that frame: the cards around it slide to theirs, and in the lane it left its room closes up. A card moved from its menu comes down 8 px into its place. A card taken away fades and its room closes up. | `reorder`, `row-close`, `card-land`, `row-exit` |
| `WidgetGrid` | A lifted cell rises along Z as its shadow fades in, leans toward the drag (at most 7°) and follows the pointer directly. On release it springs home carrying the throw. Neighbours that make room spring from where they were drawn, nearer ones first, and a resized cell's surface settles to its new size while its content cross-fades. Each cell's transform channels are Motion values on the registry's `grid`, `lift` and `tilt` springs: the `reorder` switch, its speed, the pace, the bounce switch, Calm and Minimal govern them. Calm settles without overshoot or stagger. With Minimal, motion off or reduced, cells are in place at once. | `reorder`, stagger |
| `DataTable` | A [range preview](reference.md#selecting-a-range-of-rows) changes the checks directly, with no cascade. A single check keeps its own feedback. With motion enabled, sorting non-virtual rows glides them from their prior positions using interruptible FLIP geometry. | `stamp`, `table-sort` |
| `LineChart` | Filtering replaces values immediately. Keep categories, units and the comparison scale clear. The chart and tooltip keep Recharts animation disabled in every preset. | None |
| `Lightbox` | A visible source thumbnail can expand into the same image. The source must still be visible and match the current image for the reverse transition. | `media-expand` |
| `AgentSteering` | A queued note is matched to the receiving step by its ID after the step receives it. When the source is out of sight, the destination gets a local cue. | `note-transfer` |
| `LiveCapture` | When a thing lands, copies of the words it came from travel from the text to the same words of its title, on a shallow arc and at most 32 ms apart. The things already there slide to make room, also when they were still moving, the facts show themselves with the last word and one pass of light crosses the row. A correction changes the fact where it is. The distance is not capped as for `note-transfer`: the person is looking at those words, and the list is beside them. A word that is out of sight or was never said does not travel. The title, the list and the announcement are final at once, and stopping leaves them there. | `word-handoff`, `note`, `row-enter`, `row-exit`, `row-close`, `attention`, stagger |
| `LiveCaptureBar` | The halo behind the round button takes the size of the voice and rests in silence. | `live` |
| `ResponseStream`, `Chat`, `Conversation` | In `ResponseStream`, newly arriving words fade in across a bounded 48-word tail window without blur or loops, the 3×3 agent pixel mark steps diagonally strictly as live chunks arrive, and Dismiss fades the stopped answer out through Motion's `AnimatePresence` (the chunk's `leaveUp`), calling `onDismiss` when the exit completes; until the answer has taken the chunk (not while the focus is inside it), Dismiss calls it at once. In `Chat` and `Conversation`, turns added after first paint spring in (`row-enter` via `animateChatArrival` in the lazy chunk, with subtle focus blur in `Rich`), mid-turn tool calls, steer bend dividers, newly streamed Markdown blocks and settled footer actions glide in (`note`), post-pause `Suggestions` chips cascade in with staggered `AnimatedGroup` timing (`chip` + stagger), and settled tool/step/inquiry marks stamp once (`stamp`). Both `ResponseStream` and `Chat` elevate mid-turn steer and queued chips (`ResponseStreamChips`) in after first paint. | `row-enter`, `note`, `chip`, stagger, `stamp`, `live`, `row-exit` |
| `AttachmentsSection`, `FilterPopover` | The first six additions from a batch of files selected together arrive in sequence: each fades in and rises 8 px. A removed attachment or filter rule fades 12 px to the left, holds its empty room for a short pause, then closes up. Each row is a `ListRow` in Motion's `AnimatePresence` (the lazy chunk); until the list has taken the chunk (`useSteadyMotion`), changes are immediate. A thumbnail is asked for once per listed attachment. | `row-enter`, stagger, `row-exit`, `row-close` |
| `HtmlFileViewer` | Switching between preview and source uses the existing `Tabs` selection and panel transitions. Loading keeps the panel still. | `tab-pill`, `tab-panel` |
| `AttachmentViewer` | Ready content replaces a displayed waiting state inside the same viewer and fades in (`fadeIn` in the lazy chunk). | `result-arrival` |
| `Count`, `Metric` | A discrete numeric change rolls in the direction of the change (`rolling`), or smoothly counts through intermediate values (`interpolate` with optional `format`) while keeping tabular digits (`tabular-nums`): Motion's `animate` in the lazy chunk (`tween`), on an ease-out cubic curve, continuing from the drawn value when interrupted. Until the chunk has loaded, the number changes at once. | `live`, `count-up` |
| `Waveform`, `Dictation` | A live wave draws the newest levels at its end, and the halo behind the microphone takes the size of the newest level. Both rest with motion off; the words and the time say what is going on. | `live` |
| `OnThisPage` | Optional reading progress reflects the position of the article's scroll container as the user scrolls. | Direct value |
| `GraphCanvas` | A layout change moves the nodes to their new places. When a path changes, newly active edges light in sequence. | `graph` |
| `GeoMap` | A change of the view the app asks for (`center`, `zoom`), a zoom button or key, or a pin moved out of sight by the keys glides the camera for the time of the movement. With the movement off, motion off or reduced, the view jumps, the names drawn on the map appear without fading, and a pan stops where the pointer leaves it (no inertia). The person's own pan and pinch follow the pointer in every mode. | `graph` |
| `BodyProgress` | The first time the figure is in sight it fills from the feet up while it turns twice, once for each figure on a page ([scope](#the-one-first-view-that-moves)). A later change of `value` moves the level, the number and its line together, from where they are. The figure follows a finger directly and an arrow turns it 15° at once; let go in a flick, it goes on turning and slows down within about a second (where `figure-fill` plays, so in Rich). In Calm and Minimal, and with motion off or reduced, a figure let go stops. It draws a frame only when something changed. | `figure-fill`, `count-up` |
| `GraphCanvas` (`flow` on a line) | A fixed dot marks a running line. When loops play, beads travel behind the label at the chosen pace. Dimmed lines keep only the fixed dot. | `loop` |

### Navigation rows

Set `current` on the chosen `NavItem`. Navigation rows (`Sidebar`, `Rail`, `Drawer`, `NavList`) are swept
and clicked all day, so hover, press and selection all change in one frame with no colour easing and nothing
travelling between rows (the owner's choices of 2026-12-18 and 2026-12-21: a sliding selection lagged behind
the click, and a gliding hover trailed behind the pointer). Do not add `HoverFollow`, `AnimatedBackground` or
`Highlight` to navigation rows.

1. **Hover.** Only unselected rows take the hover tint, on and off in one frame. A row and its trailing
   controls share one surface (`nav-item-surface`).
2. **Press.** Give the pressed unselected row a slightly stronger stationary tint below the chosen fill,
   and leave the current row as it is. Keep the row's size and hit area steady.
3. **Selection.** On activation, update the current page immediately. The chosen row shows its whole tint
   and its bar in the next frame, and the row left loses them in that frame, however far apart the two are
   and whatever the list does around them. Motion off or reduced shows the same.

In the showcase, try sweeping across distant rows, pressing a row with controls and checking both base and
quiet chrome (`ashfall`). The **Sidebar** and **Drawer** movements control the panel itself, and **Open in
place** (`reveal`) turns collapsible group and branch arrows. **Hover glide** (`hover-follow`, `HoverFollow`)
remains available for `ItemList` and custom app lists.

## Wiring examples

- `Lightbox` accepts `origin={{ imageId, element }}`. Pass the original thumbnail image and its ID when opening the viewer.
- In `AttachmentsSection`, call the second argument of `onAttach(payload, confirm)` with the IDs assigned to the newly selected files. Call `confirm(ids)` before or alongside the update that adds the rows.
- Give `Attention` the thing that is new as its `trigger`, such as the version of an update or the ID of the latest row. The first render is still unless `initial` is set. Do not use it to decorate a control that has no news.
- Add `progress` to `OnThisPage` in a reading view. It reads the shared scroll container of the article headings.
- Set `MotionChoice`'s `text.advanced.duration` formatter to show the current per-movement time beside its switch and speed control.

## Implementing a movement

- Start from the component and the action or data change that triggers it. Keep the first render still ([one part is excepted](#the-one-first-view-that-moves)).
- Reuse a named movement when it conveys the same thing. Add new timing or distance to the [registry](../src/internal/motion-registry.ts). Keep shared selection and hover markers that cross arbitrary layout distances critically damped (zero overshoot) — `calm` for `Highlight` / `tab-pill`, `AnimatedBackground` and `Turn`; the faster 90 ms `follow` spring for `HoverFollow` / `hover-follow` and hover `AnimatedBackground` — proportional overshoot scales with travel and rebounds across tall lists — and keep `:active` press tints lighter than the committed selection fill when a shared marker slides in on release.
- Give each animated property a single owner and a steady `transform-origin`: never pair CSS `:active { scale }` with JS `pressable()` or a release `@keyframes` starting at `0% { scale: 1 }`, never flip `transform-origin` only on `:active` / `:hover` / `:focus`, never scale items hosting a shared FLIP `layoutId` (use surface tint or `data-no-press-scale`), and isolate the shared group container (`isolate`) with `-z-10` for background pills or `z-10` for transparent border rings and edge bars.
- Apply the new UI state as the action happens. When a gesture or state change interrupts the animation, continue from the current geometry and discard obsolete completion work. Never call parent `on*` callbacks inside a React `setState((prev) => ...)` updater.
- Keep semantic state, focus and announcements tied to the action. The transition may finish later. Temporary visual copies stay out of the accessibility tree and pointer handling.
- Test with realistic ~80 ms held presses (so press and release transitions overlap as in real pointer input), repeated input, motion disabled, and system reduced motion. Check wide and 390 px layouts, touch cancellation, focus return and logical direction in RTL.

`MotionChoice` groups movements by what they do. Pass `movements` to show a group of selected movements next to a demo.
The showcase provides a Motion settings panel on every component page. Shared choices take effect on the demo as you
change them and stay available on other component pages.

For a toolkit change, update the movement mapping in `showcase/motion-gallery.tsx` and the
[provenance register](component-provenance.md). Check the [preset matrix](#choosing-motion) in a real browser.
A static audit under reduced motion verifies only the fallback. See the [browser checks](checks.md).
