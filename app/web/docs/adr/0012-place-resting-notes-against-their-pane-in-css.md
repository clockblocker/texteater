---
status: accepted
---

# Place resting Notes against their frame in CSS

Every resting Note—a Ground, a Cover, or a Card in a Deck slot—is placed by
standard container-relative CSS inside the single `[data-deck-frame]`
containing block (`position: relative; width: 100%; height: 100%; overflow:
clip`). A Note's inset and size are pure `%`, `rem`, `calc()`, `min()`,
`max()`, and per-Deck CSS custom properties (`--deck-inline-<id>`,
`--deck-top-<id>`, `--deck-pile-<id>`) emitted by `placementStyle` in the
Compass battery. The browser resolves them in the same layout pass that sizes
the frame, so a browser zoom, a window resize, or a flanking rail toggle never
draws a Note in its frame's old box.

The battery writes each resting place once as a `Placement` AST over the root
font size (`rem`) and the frame's inline/block axes (`100%` in CSS). The
renderer prints it as CSS via `placementStyle(placement)`, and `placementBox`
evaluates the exact same AST in pixels against a measured frame size for
gesture math and `deck-geometry.ts`, so resting CSS and animated px positions
cannot drift apart.

Grounds and Covers use static CSS placement with zero FLIP measurement (Covers
enter and exit via GPU-only transforms in `useCoverPresence`,
[web ADR 0006](./0006-render-a-note-presentation-as-one-element-of-blocks.md)).
Measured pixel offsets apply only to Deck Cards during an active Deck swipe or
a `ReconcileDeck` slot shift, translating smoothly back to `0` so resting Cards
remain pure CSS with zero handoff jump.

## Considered Options

- **CSS Anchor Positioning (`anchor-name`, `anchor()`, `anchor-size()`).**
  Anchor positioning was introduced to pin Notes against arbitrarily nested
  multi-pane Split regions. Once the workspace collapsed to one Rooted Pane
  filling 100% of `[data-deck-frame]`
  ([web ADR 0013](./0013-park-splits-and-show-one-pane-at-every-width.md)),
  `anchor()` / `anchor-size()` added a Chrome 125 / Safari 26 / Firefox 147
  browser floor and fragile `display: contents` anchor plumbing with zero
  benefit over standard container-relative `%` and `calc()`.
- **Measuring Pane boxes with a ResizeObserver and placing Notes in px.** React
  commits measurements after paint, causing 1–3 frames of stale Note geometry
  on resize or rail toggles.
- **Rendering each Ground inside its Pane's element and lifting it into an
  overlay.** Reparenting remounts the Note and breaks scroll and motion state.

## Consequences

- Resting Notes work identically across all modern browsers and headless DOM
  environments with no CSS Anchor Positioning requirement.
- `placementStyle(placement)` takes no anchor name; axis mismatches (such as
  reading frame height on an inline property) fail fast at compile time inside
  `placement.ts`.
- A Note placed in CSS has no px box until measured; `NoteHandle.box()`
  measures Deck Card elements on demand during gestures.
