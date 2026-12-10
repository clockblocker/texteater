---
status: accepted
---

# Render a Note Presentation from one foundation of Blocks

Every Note Presentation—resting Card, Held Card, Ground, and Cover—renders from
one foundation (`PresentationBox` and `PresentationContent`,
[web ADR 0017](./0017-draw-every-presentation-from-one-foundation.md))
whose Blocks read the Presentation's form and adapt. A drop preview, the
translucent Cover a release would make, is a separate element showing the
destination; the Note in hand stays its own element. Every edge of a resting
Note is its own real border, corner radius, and opaque paper surface: nothing
drawn beside it stands in for part of its box.

Within a Deck, a Card remains one continuous rendered element across rest,
drag (Held Card), and Deck reorder: its box translates smoothly on the GPU
between slots without remounting or fading.

Across the modal Card ↔ Cover boundary, however, a Cover is a decoupled Rising
Sheet mounted in its own `<AnimatePresence>` layer keyed by `sheet.sheetId`,
while the Ground's underlying Deck stays intact inside its `<DeckFadeLayer>`.
Only the active top Cover (plus at most one actively exiting Cover) stays
mounted in the DOM at any instant; buried Covers remain in the Pane's stack
state without live DOM trees, queries, or GPU compositor tiles:

- **Expand (Card → Cover) and Push (Cover → Cover):** the underlying Deck
  recedes behind the Cover scrim (`120 ms` ease-out, `z = sheetZ(0)`), while
  the active Cover mounts at a fixed bounded stacking slot (`z = sheetZ(2)`,
  strictly above `CoverScrim` and strictly below `Z.deck`) at its final Sheet
  geometry (`--note-morph: 1`), pauses one animation frame so heavy Sheet
  layout never burns the opening curve, and rises smoothly on compositor-only
  `translateY (+24 px → 0)`, `scale (0.985 → 1)`, and `opacity (0 → 1)`
  (`240 ms` ease-out), snapping to identity on settle so the browser can
  release temporary animation backing surfaces. Pushing a Cover over an
  existing Cover unmounts the buried Cover synchronously (`0 ms`) while
  preserving its `scrollTop` in a lightweight ref map, and flushes any
  lingering exiting Cover synchronously (`0 ms`) so departing Covers never
  z-fight or obscure incoming Covers.
- **Collapse / Back (Cover → Cover or Cover → Card):** the departing Cover
  elevates above the Deck (`z = Z.deck + 10`, `pointer-events: none`, `inert`),
  immediately restoring focus and interaction on Frame 0, and glides downward
  faster (`180 ms` ease-out, `0 → +20 px`, `1 → 0.985`, `1 → 0`) while either
  the revealed Cover mounts calmly settled at rest with its saved `scrollTop`
  (no re-entry animation) or the intact Ground Deck surfaces underneath as one
  opaque composited unit (`160 ms` ease-out). Keyboard `Escape` and `LiftSheet`
  dismiss synchronously (`0 ms`); `prefers-reduced-motion` uses a calm `100 ms`
  opacity crossfade with zero spatial motion.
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
in every form. The Heading is the lift handle in Card and Cover form. As a Card
it is the title row, at the lower edge when the Card is a Card Tail. As a Cover
it is the Cover's bar: its ←, ×, and label. As a Ground it folds shut, because
the Pane bar carries the label and is the Ground's lift handle: a plain drag
lifts a Floating Ground, and a press of about one second lifts a Rooted Ground
([web ADR 0008](./0008-give-every-pane-a-ground-beneath-its-covers.md)).
Every other Block renders at full size in Card form and is clipped by the
Card's box; a Block may opt into a compact Card form instead. Source Contexts
shows two in Card form and an expandable list in Sheet form.

The Pane owns what Sheet chrome does: the trail, ←, and X. Where it is drawn
follows whose edge it sits on. A Ground fills its Pane, so its chrome is the
Pane bar. A Cover is inset in its Pane, so its chrome is the Note's Heading,
and the Pane hands it the ← to draw.

## Considered Options

- **Single-element `clip-path` aperture morph (retired 2026-12-09):** sharing
  one DOM element between a `416 px` Deck Card and an `896 px` Cover forced
  either layout-thrashing width/height springs or a 9-slice `ApertureFrame`
  overlay with `clip-path: inset(...)` and `stageHold`. In practice that
  combined four structural failure modes: (1) Card and Cover have incompatible
  internal layout geometries (heading height, gutter, Sheet-only blocks), so
  Cover-measured clip insets sliced off the Card heading and left gutter during
  collapse; (2) toggling `data-aperture-morph` swapped surface backgrounds
  between `<PresentationBox>` and `[data-note-surface]` on settle, exposing
  transparent frames where prose and tail Cards bled straight through the
  header; (3) heavy Sheet mount burned ~100–130 ms of the synchronous spring
  before Frame 1 painted; and (4) unmounting sibling Deck tail cards on Cover
  open popped them back at full opacity mid-collapse. Decoupling Covers as
  Rising Sheets with an intact `<DeckFadeLayer>` eliminates all four failure
  modes structurally while keeping real browser borders, corners, and opaque
  paper on every frame.
- A Cover bar drawn beside the Note as Pane chrome (the 2026-09-19 build) was
  itself a two-face crossfade. It sat at the Cover's final box and faded in
  while the Note was still morphing toward it: complete about 200 ms before
  the body landed, showing the Ground through itself while it faded, joined to
  the body by the body's own top border, and gone in one frame on Collapse.
- Keeping the bar beside the Note but driving it from the Note's motion
  values would fix the timing, but two elements would then have to agree on
  border colour, radius, scale, shadow, opacity, and exit for as long as
  either changed.
