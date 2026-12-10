---
status: accepted
---

# Give every Pane a Ground beneath its Covers

Each Pane holds one Sheet Stack. Its bottom Sheet is the Ground, which the Pane
keeps for as long as it exists; every Sheet above the Ground is a Cover.
Protection comes from position: nothing removes the Ground by covering it or by
going back. Locked Sheets are retired, and Library Sheet and Text Sheet with
them: the Library is a Menu Item, and a Scroll is a Ground's selection. The
terms were decided under Wayfinder map #473 (#474–#484).

**Ground line.** The Ground's content walks a line, bottom rung first. The
Rooted Pane's line starts at the Menu, then a Menu Item, then that item's
selection: Menu › Library › Section › … › Scroll, with one Section rung per
nesting level, where the Menu's items are the Library and Settings. A loose
Scroll sits at Menu › Library › Scroll, and a Section on the Ground shows its
Codex. Going back on the Ground steps one rung down the line and ends the
Deck of the rung it leaves. Once a Scroll is on the Ground, only going back,
or next changes it. Next, at the Scroll's end, puts the following
Scroll on the Ground, across Section boundaries too, with that Scroll's
Sections as the rungs below it (#1179). Multi-pane splits and Floating Panes
are removed ([web ADR 0013]); the app shows one Rooted Pane at every width.

**Covers.** Following a Link pushes a Cover in the Pane. Each push is a
fresh Presentation, even when that Note is already open, so the Sheet Stack is
the path taken, and going back retraces it one Sheet at a time. Peer controls
within a single Cover group (such as Guide sibling tabs and prev/next sibling
links) replace the top Cover in place (`ReplaceTopCover`), keeping its Cover
slot, returning any replaced Deck-backed Card to its live Deck, and letting a
single ← return directly to what opened the group. There is no
in-app Forward control (browser Forward follows the Address per
[web ADR 0015]). Go to source is a Link like any other: it pushes the source
Scroll as a Cover scrolled to the Sentence with the Segment lit. It closes no
Cover and never touches the Ground. Going back on a Cover collapses it when it
still has a Card in a live Deck and closes it otherwise. A Cover that arrived
by Link never had a Card, so going back closes it.

**Decks.** A click on a Segment, in a Scroll or in a Source Context inside a
Note, deals a Deck to the Sheet it was clicked in, Ground or Cover. A Sheet
holds at most one Deck, and a new selection in that Sheet replaces it. Covering
a Sheet hides its Deck and going back reveals it. A Deck whose Cards have all
been lifted away is empty but still live. A Deck ends in exactly two ways: its
Sheet leaves (a Cover closes, or the Ground steps down its line), or a Sweep on
its Sheet while that Sheet is on top. A Sweep is one action with three
triggers: a dismissive click on the Sheet away from any Link or Segment,
Escape, and a horizontal Deck swipe toward inline-start or flick either way
along the line ([web ADR 0016]). A
Deck is live while the Sheet that dealt it is in its stack and the Deck has
not been swept or replaced since. Individual Cards are no longer dismissed
from a Deck.

**Lifting.** Dragging a Segment or a Link lifts a fresh Held Card from the
pointer; dropping it inside the Pane makes a Cover there, and dropping it back
where the Card came from cancels.
[web ADR 0006] decides which element is the handle in each form.

**Direction.** Directions follow the text's inline direction, so German reads
left to right and Hebrew right to left. The back control points toward
inline-start: ← in left-to-right text, → in right-to-left text. The Sweep swipe
also runs toward inline-start, leftward in German and rightward in Hebrew
(#479), and a flick sweeps toward either end. Escape and a dismissive click
sweep in either direction.

The Ground line does not bring back the fixed Navigation Anchor that
[web ADR 0003] rejected.

## Considered Options

- An Obsidian-style leaf holding one Sheet with back and forward history, and
  a hybrid in which following replaces the top Sheet unless it is protected
  (#474).
- Menu Items as Locked Sheets with the Scroll as the first Cover. This
  contradicts the Ground being the Scroll (#475).
- Bringing an already open Cover to the top would close the Covers above it,
  which going back never reveals (#483).
- For Go to source: popping the Covers to the Ground and reselecting is a jump
  the stack makes nowhere else, and it needs a second rule for other Scrolls.
  Highlighting the Ground beneath the Covers is invisible (#484).
- Dropping the swipe and sweeping a Deck only by dismissive click, Escape or
  a new selection. Individual Card dismissal is gone either way (#479).
- A Link dealing a one-Card Deck was a detour, since a Link names one Note
  (#476).

## Consequences

- The Card Layer is retired. A Card's place is its rank in the Deck that dealt
  it. Opening it as a Cover does not move it, and collapsing returns it to the
  same slot.
- The workspace shows one Rooted Pane at every width ([web ADR 0013]). Decks,
  Covers, and going back work identically on phones, tablets, and desktops.
- The Library and the Sections and Scrolls it opens sit on the Rooted Pane's
  Ground line ([web ADR 0003]).

[web ADR 0003]: ./0003-make-the-workspace-own-navigation.md
[web ADR 0006]: ./0006-render-a-note-presentation-as-one-element-of-blocks.md
[web ADR 0013]: ./0013-park-splits-and-show-one-pane-at-every-width.md
[web ADR 0015]: ./0015-spell-the-panes-sheet-stack-in-the-url.md
[web ADR 0016]: ./0016-give-a-deck-card-three-drop-zones.md
