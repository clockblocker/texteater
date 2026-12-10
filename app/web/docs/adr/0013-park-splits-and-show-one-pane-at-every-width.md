---
status: accepted
---

# Show one Pane at every width

Splits, Floating Panes, freehand Lift gestures, Held Cards, and drop zones are
removed from both the `battery/compass` algebra and `app/web`. The workspace is
a single Rooted Pane (`Workspace<S> = { line, covers, nextId }`) at every
width, and nothing a Learner does spawns a second Compass Pane or lifts a Sheet
into a floating hand.

**Compass Pane vs. Workspace Rails.** The Compass Pane owns a Sheet Stack,
Ground line, Covers, and Decks, and its Sheet Stack is spelled in the Address
([web ADR 0015]). Flanking Workspace Rails — the collapsible Left Sidebar and
optional desktop Right Inspector ([web ADR 0003]) — sit outside the Compass
frame and are not Panes. Rails hold no Ground line, spawn no Covers or Decks,
and never alter the Address ([web ADR 0015]). When the Right Inspector shows a
Note, it renders that Note through the single-mount Presentation foundation
([web ADR 0006]) driven by local rail atoms ([web ADR 0014]), leaving the
Pane's Sheet Stack and browser history unchanged.

**Effective width decides placement.** Compact placement is computed from the
effective width available to the Compass frame (`min(viewport, frame)`). Below
`md` (`48rem`), a Cover fills the frame, the Deck takes its narrow place, the
Left Sidebar becomes a slide-over drawer, and the Right Inspector stays hidden.
At or above `md`, Covers and Decks keep their wide placement and flanking rails
may dock beside the Pane. Only the Compass Pane count stays one at every width.

**Legacy saved layouts.** `decodeWorkspace` in `battery/compass` decodes both
the flat v2 format (`{ version: 2, line, covers, nextId }`) and legacy saved v1
multi-pane trees (`layout` + `activePaneId`, ignoring any stored `held` field).
A legacy multi-pane workspace collapses to one Pane: the Active Pane when it is
Rooted, otherwise the first Rooted Pane in tree order, so the Menu stays
reachable. Extra Panes are dropped with their Covers and Decks. A saved layout
with no Rooted Pane is discarded.

See [web ADR 0008] for the Pane's Ground line, Covers, and Decks.

[web ADR 0003]: ./0003-make-the-workspace-own-navigation.md
[web ADR 0006]: ./0006-render-a-note-presentation-as-one-element-of-blocks.md
[web ADR 0008]: ./0008-give-every-pane-a-ground-beneath-its-covers.md
[web ADR 0014]: ./0014-keep-shared-ui-state-in-effect-atoms.md
[web ADR 0015]: ./0015-spell-the-panes-sheet-stack-in-the-url.md
