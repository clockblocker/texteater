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
  containment, and a shadow that grows with the Card's lift.
- **The content.** `PresentationContent` places the Heading row and the
  Body with its scroller and clip for a form, from the Note's parts: the
  Heading Block's words as a Card's title row and as a Cover's title, and
  every other Block.
- **The Deck's resting geometry.** `deck-geometry` reads the Compass
  battery's placements in px. The app places a resting Note with those
  placements as CSS
  ([web ADR 0012](./0012-place-resting-notes-against-their-pane-in-css.md));
  any renderer that moves Cards on px values reads the same ones, so resting
  and animated piles agree.

The foundation holds no motion engine. A host draws the box as the element
its engine moves (`as`), and hands the content a `ContentDrawing`: one
function per part that changes with the form, the Heading row, its faces,
the scroller and the fade. The content says what each part is and where it
sits; the host draws it as an element its engine animates. Without a
drawing every part is a plain element and a change of form is drawn at
once. The Compass renderer's drawing is Motion's
(`workspace/compass/content-motion.tsx`).

`src/presentation` sits below `src/workspace`, which imports it, and beside
`src/notes`, which it does not import: a host passes a Note's parts in.

## Considered Options

- **Duplicating box, Heading row, and pile arithmetic per surface.** Rejected:
  copies drift whenever Card or Cover styling changes.
- **Small styled parts that each host composes.** Rejected: the order of the
  parts and which face a form shows would then be written once per host.
- **A foundation built on Motion.** Rejected: keeping the foundation free of a
  motion engine lets animation engines evolve independently (#1308).

## Consequences

- `src/presentation/one-foundation.test.ts` fails when the paper skin is
  written out elsewhere or another surface rebuilds a pile from the battery's
  sizes.
- Click Decks deal their Cards through `segmentSelectionDeckCards`
  ([web ADR 0011](./0011-tell-a-clicks-story-in-its-deck.md)).
