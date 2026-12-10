---
status: accepted
---

# Draw every Presentation from one foundation that holds no engine

Every surface in `app/web` that shows a Note Presentation draws it from one
engine-agnostic foundation in `src/presentation`. A change to the box, the
Heading row, the Body's clip, or the Deck's pile is made once.

The foundation is three things:

- **The box.** `PresentationBox` is the paper surface in one of the forms
  of [web ADR 0006](./0006-render-a-note-presentation-as-one-element-of-blocks.md):
  a Card in front, a Card Tail above or below it, a Cover, a Ground, or a
  Sheet with no bar. Its skin is written once: corners, border, fill,
  containment, and elevation shadow.
- **The content.** Hosts wrap a single Subject view mount in
  `PresentationHostProvider`, and each view returns one
  `<PresentationLayout heading={...}>{body}</PresentationLayout>` which
  delegates to `PresentationContent`. `PresentationContent` sets discrete
  `NoteSurface` form (`"card"` or `"sheet"`), places the Heading row (top for
  front Cards and Covers, foot for rear Card Tails below, inline for Right
  Inspector Sheets, folded shut for Grounds) and the Body scroller with its
  clip fade and `RestingControls`, all from a single React mount.
- **The Deck's resting geometry.** `deck-geometry` reads the Compass
  battery's container-relative placements in px. The app places a resting Note
  with those placements as CSS
  ([web ADR 0012](./0012-place-resting-notes-against-their-pane-in-css.md));
  any renderer that moves Cards on px values reads the same ones, so resting
  and animated piles agree.

The foundation holds no motion engine. A host draws the box as the element
its engine moves (`as`), and may hand the content a `ContentDrawing` for the
Heading row (`row`, used by Compass's `workspace/compass/content-motion.tsx`
solely to animate settled Cover scroll-fold `HEADING_RESIZE`). The Body
scroller is always a plain `<div>`, and without a drawing every part renders as
plain elements with discrete Card/Sheet styling.

`src/presentation` sits below `src/workspace`, which imports it, and beside
`src/notes`, which it does not import: a host passes a Subject's single-mounted
view through `PresentationHostProvider`.

## Considered Options

- **Duplicating box, Heading row, and pile arithmetic per surface.** Copies
  drift whenever Card or Cover styling changes.
- **Dual-mounting each Subject view for `"heading"` and `"body"` parts.**
  Calling `renderer.render(..., "heading")` and `renderer.render(..., "body")`
  mounted two full view trees per Card and Cover, doubling live queries and
  requiring effect-ownership guards (`useOwnsNoteEffects`). Context-fed
  `<PresentationLayout>` preserves the exact flex DOM structure from one
  mount.
- **Small styled parts that each host composes.** The order of the parts and
  which face a form shows would then be written once per host.
- **A foundation built on Motion.** Keeping the foundation free of a motion
  engine lets animation engines evolve independently (#1308).

## Consequences

- `src/presentation/one-foundation.test.ts` fails when the paper skin is
  written out elsewhere or a file under `src/presentation` imports Motion.
- Click Decks deal their Cards through `segmentSelectionDeckCards`
  ([web ADR 0011](./0011-tell-a-clicks-story-in-its-deck.md)).
