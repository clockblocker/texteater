---
status: accepted
---

# Give a Deck two calm actions

A Deck Card has two pointer gestures besides tapping, both upright (`0°` tilt),
axis-locked past slop (`8 px`) with smooth `24 px` slop take-up, and driven
from one signed `pull` MotionValue against a single commit threshold (`96 px`).
Every Card stays individually opaque (`opacity: 1`) throughout, and no Card's
`z-index` ever changes during a Deck swipe.

- **Close deck (inline-start horizontal swipe or downward pull)**: dragging
  toward inline-start (`pull < 0` on `"inline"`) or downward (`pull > 0` on
  `"block"`) folds every other Card on the Deck smoothly onto the swiped Card
  (`share: 0 → 1` linearly, reaching a whole folded stack right at `96 px`):
  Cards behind come down under it and Cards in front come up over it with
  aligned drawn top edges (`originY`-aware) and scale capped at the swiped
  Card's scale, so the folded stack shows the same front Card as before. The
  single composited `<DeckFadeLayer>` fades in lockstep (`1 → 0.5` at
  threshold) with zero inter-Card bleed-through, and reaching `96 px` lights
  every Card's border red. Releasing past `96 px` — or with a fresh onward
  flick in the pull's direction — carries the folded Deck smoothly at hand
  speed to a calm stop within `40 px` on a critically damped exponential decay
  (zero overshoot) while `<DeckFadeLayer>` fades evenly (`linear`) over
  `220 ms`. A slow drag toward inline-end folds nothing, resists on a `48 px`
  rubber band, and springs cleanly home.
- **Expand (upward pull or double-tap)**: dragging vertically upward
  (`pull < 0` on `"block"`) slides the Card cleanly upward (`share = 0`, Deck
  stays at `opacity: 1`). Past `96 px` (or on an upward flick) its border turns
  blue — with no translucent ghost Cover and no unmounting of rear Cards — and
  letting go dispatches atomic `ExpandCard` to open the decoupled Rising Sheet
  Cover ([web ADR 0006]). Reversing from upward pull back down past `0`
  seamlessly begins folding the Deck into Close deck on the same continuous
  `pull` axis. A double-click on a Card (two taps within `500 ms`) also Expands
  it; the first tap brings an occluded Card Tail to the front (`BringToFront`),
  as a single tap does.

Releasing short of commit springs `pull` back to `0` on a critically damped
velocity-preserving spring (`DRAG_SPRING`) with bounded handoff and zero
overshoot, unfolding every Card and restoring Deck opacity in lockstep.
Catching the swiped Card mid-return continues from its exact live `pull` with
zero jump and zero slop; pressing any other Card scatters the returning Deck
cleanly to its slots.

Directions follow the text's inline direction ([web ADR 0008]): in Hebrew,
inline-start is rightward and inline-end is leftward. Under reduced motion,
Deck Cards stay anchored in place during drags and every committed action still
fires (with a `100 ms` fade and zero drift on Close deck).

**Keyboard controls.** Each Deck Card exposes direct focus-visible `KeyHandles`
instead of a modal arrow-key lift loop: `Open` (`ExpandCard`), `Front` on rear
Card Tails (`BringToFront`), and `Close` (`Sweep`), alongside `Escape` to close
the Deck immediately.

## Considered Options

- **Three drop zones with 20° lean, mid-swipe tear-loose, 50% dimming, and a
  dashed Ghost Cover preview.** Rotating stacked Cards caused vertical and
  rotational shear across rear Tails, tearing a single Card sideways out of a
  swiping Deck fought horizontal dismissal, dimming individual Cards created
  translucent soup over prose and rear Cards, and mounting a dashed Ghost Cover
  hid and remounted the Deck on every threshold crossing.
- **Modal keyboard Lift mode (`use-keyboard-lift`) cycling drop destinations.**
  With drop zones and multi-pane splits gone ([web ADR 0013]), direct Card
  `KeyHandles` (`Open`, `Front`, `Close`) plus `Escape` reach every Deck action
  in one keypress without holding a virtual Card in reducer state.
- **Rigid side-by-side Deck swipe + 720 px fly-off.** Replaced by fold-to-close
  gather onto the swiped Card with a `≤ 40 px` exponential-decay drift and
  `220 ms` linear layer fade.
- **iOS Mail solid red/blue action slab behind the Card (`SwipePanel`).** Kept
  out of the live reader in favor of the quieter semantic-border aesthetic.
- **A slow carry toward inline-end Expands or spawns a Pane.** Multi-pane
  splits are removed ([web ADR 0013]), so inline-end stays a calm rubber-band
  dead end.

## Consequences

- Every Deck gesture stays upright (`0°`) with individual Cards opaque
  (`opacity: 1`); only cold deal (`110 ms`), Close deck gather (`1 → 0.5`),
  quiet click-away dismiss (`90 ms`), and committed swipe drift (`220 ms`
  linear) fade the Deck, always as a single composited `<DeckFadeLayer>`.
- A Sweep has three triggers: a dismissive click away from interactive targets,
  `Escape` (`0 ms`), and a Close deck fold-swipe (inline-start or pull-down
  past `96 px` or onward flick).
- Warm word-to-word Deck switches stay `0 ms` instant so rapid reading lookups
  never flash or slide.

[web ADR 0006]: ./0006-render-a-note-presentation-as-one-element-of-blocks.md
[web ADR 0008]: ./0008-give-every-pane-a-ground-beneath-its-covers.md
[web ADR 0013]: ./0013-park-splits-and-show-one-pane-at-every-width.md
