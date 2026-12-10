---
status: accepted
---

# Render a Note Presentation from one foundation of Blocks

Every Note Presentation—resting Card, Ground, and Cover—renders from one
foundation (`PresentationBox`, `PresentationHostProvider`, `PresentationLayout`,
and `PresentationContent`,
[web ADR 0017](./0017-draw-every-presentation-from-one-foundation.md)) whose
Blocks read the Presentation's discrete form (`"card"` or `"sheet"`) and adapt
without continuous morph interpolation. Every edge of a resting Note is its own
real border, corner radius, and opaque paper surface: nothing drawn beside it
stands in for part of its box.

**Single-mount views.** Every Subject view mounts once inside its enclosing
`PresentationBox` via `<PresentationHostProvider>` and returns a single
`<PresentationLayout heading={...}>{body}</PresentationLayout>` across loading,
error, and loaded states. Views never mount twice for `"heading"` and `"body"`
parts and need no effect-ownership guards; `PresentationBox` wraps the view in
an error boundary so Cover `←` and `×` chrome never disappears if a view fails.

Within a Deck, a Card remains one continuous rendered element across rest, Deck
swipe, and Deck reorder: its box translates smoothly on the GPU between slots
without remounting or fading.

Across the modal Card ↔ Cover boundary, however, a Cover is a decoupled Rising
Sheet mounted in its own `<AnimatePresence>` layer keyed by `sheet.sheetId`,
while the Ground's underlying Deck stays intact inside its `<DeckFadeLayer>`.
Only the active top Cover (plus at most one actively exiting Cover) stays
mounted in the DOM at any instant; buried Covers remain in the Pane's stack
state without live DOM trees, queries, or GPU compositor tiles:

- **Expand (Card → Cover) and Push (Cover → Cover):** the underlying Deck
  recedes behind the Cover scrim (`120 ms` ease-out, `z = sheetZ(0)`), while
  the active Cover mounts at a fixed bounded stacking slot (`z = sheetZ(2)`,
  strictly above `CoverScrim` and strictly below `Z.deck`) directly in discrete
  Sheet form (`data-note-surface="sheet"`), pauses one animation frame so heavy
  Sheet layout never burns the opening curve, and rises smoothly on
  compositor-only `translateY (+24 px → 0)`, `scale (0.985 → 1)`, and
  `opacity (0 → 1)` (`240 ms` ease-out), snapping to identity on settle so the
  browser can release temporary animation backing surfaces. Pushing a Cover
  over an existing Cover unmounts the buried Cover synchronously (`0 ms`) while
  preserving its `scrollTop` in a lightweight ref map, and flushes any
  lingering exiting Cover synchronously (`0 ms`) so departing Covers never
  z-fight or obscure incoming Covers.
- **Collapse / Back (Cover → Cover or Cover → Card):** the departing Cover
  elevates above the Deck (`z = Z.deck + 10`, `pointer-events: none`, `inert`),
  immediately restoring focus and interaction on Frame 0, and glides downward
  faster (`180 ms` ease-out, `0 → +20 px`, `1 → 0.985`, `1 → 0`) while either
  the revealed Cover mounts calmly settled at rest with its saved `scrollTop`
  (no re-entry animation) or the intact Ground Deck surfaces underneath as one
  opaque composited unit (`160 ms` ease-out). Keyboard `Escape` dismisses
  synchronously (`0 ms`); `prefers-reduced-motion` uses a calm `100 ms` opacity
  crossfade with zero spatial motion.
- **Peer replace (`ReplaceTopCover`):** switching peer Subjects inside a Cover
  group (such as Guide sibling tabs) keeps the active Cover's `sheet.sheetId`
  mounted calmly in place with no modal exit or re-entry animation, resets its
  scroller to top, and swaps its Subject in place.
- **Compositor hygiene:** `PresentationBox` clips with `overflow: clip` rather
  than `overflow: hidden` and avoids `contain: paint` and resting transform
  wrappers on Grounds and Cover scrollers so full-viewport scrollable layers
  never trigger compositor tile eviction.

A Note is an ordered list of Blocks. The Heading Block is pinned first and the
Source Contexts Block is pinned; together they are the Anchor and are visible
in every form. As a Card, the Heading is the title row, placed at the lower
edge when the Card is a rear Card Tail below the front Card. As a Cover, the
Heading sits in the Cover's fixed top bar beside `←`, optional desktop `Dock`,
and `×`, folding cleanly on scroll. As a Ground, the Heading folds shut because
the Pane bar carries the Ground trail and `←`
([web ADR 0008](./0008-give-every-pane-a-ground-beneath-its-covers.md)).
Sheet-only Blocks and sub-blocks (`NoteSection visibility="sheet"`,
`NoteSurfaceOnly surface="sheet"`) skip rendering on Cards rather than mounting
hidden DOM subtrees. Source Contexts shows the primary context quote in Card
form and the full expandable list in Sheet form.

The Pane owns what Sheet chrome does: the trail, `←`, and `×`. Where it is
drawn follows whose edge it sits on. A Ground fills its Pane, so its chrome is
the Pane bar. A Cover is inset in its Pane, so its chrome is drawn in the
Cover's fixed Heading bar.

## Considered Options

- **Continuous `--note-morph` interpolation (`0..1`), `calc-size(auto, ...)`,
  `NoteMorphReveal`, and dual `part="heading" | "body"` mounts.** Once Covers
  became decoupled Rising Sheets, `--note-morph` only ever took discrete `0`
  (Card) and `1` (Sheet) values, while hiding Sheet-only hooks and DOM behind
  `grid-template-rows: 0fr` wasted work on every Card and mounting every view
  twice for `"heading"` and `"body"` doubled live queries and required
  `useOwnsNoteEffects` guards. Discrete `[data-note-surface="card" | "sheet"]`
  CSS, conditional `NoteSurfaceOnly` / `NoteSection` rendering, and context-fed
  `<PresentationLayout>` eliminate both layers structurally.
- **Single-element `clip-path` aperture morph.** Sharing one DOM element
  between a `416 px` Deck Card and an `896 px` Cover caused incompatible
  internal layout clipping, transparent settle frames, mount-burned springs,
  and sibling tail popping. Decoupling Covers as Rising Sheets with an intact
  `<DeckFadeLayer>` eliminates all four failure modes.
- **A Cover bar drawn beside the Note as separate Pane chrome.** Splitting the
  bar from the Cover forced two elements to agree on border colour, radius,
  scale, shadow, opacity, and exit choreography.
