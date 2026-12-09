---
status: accepted
---

# Show one Pane at every width

Splits and Floating Panes are removed. `app/web` shows one Rooted Pane at every
width, and nothing a Learner does spawns a second Compass Pane. A Pane has no
side edges to drop on: a Held Card dropped anywhere in the Pane under its bar
opens as a Cover there, and the keyboard's Lift offers no side edges.

**Compass Panes vs. Workspace Rails.** A Compass Pane owns a Sheet Stack, Ground
line, Covers, and Decks, and its Sheet Stack is spelled in the Address
([web ADR 0015]). Flanking Workspace Rails — the collapsible Left Sidebar and
optional desktop Right Inspector ([web ADR 0003]) — sit outside the Compass
frame and are not Panes. Rails hold no Ground line, accept no Card drops, spawn
no Covers or Decks, and never alter the Address ([web ADR 0015]). When the Right
Inspector shows a Note, it renders that Note with the single-element Block
presenter ([web ADR 0006]) driven by local rail atoms ([web ADR 0014]), leaving
the Rooted Pane's Sheet Stack and browser history unchanged.

**Effective width decides placement.** Compact placement is computed from the
effective width available to the Compass frame (`min(viewport, frame)`). Below
`md` (`48rem`), a Cover fills its Pane, the Deck takes its narrow place, the
Left Sidebar becomes a slide-over drawer, and the Right Inspector stays hidden.
At or above `md`, Covers and Decks keep their wide placement and flanking rails
may dock beside the Pane. Only the Compass Pane count stays one at every width.

**Legacy saved layouts.** A legacy saved workspace with more than one Pane comes
back as one Pane: the Active Pane when it is Rooted, otherwise the first Rooted
Pane, so the Menu stays reachable. Extra Panes are dropped with their Covers and
Decks. A saved layout with no Rooted Pane is discarded.

See [web ADR 0008] for the Pane's Ground line, Covers, and Decks.

[web ADR 0003]: ./0003-make-the-workspace-own-navigation.md
[web ADR 0006]: ./0006-render-a-note-presentation-as-one-element-of-blocks.md
[web ADR 0008]: ./0008-give-every-pane-a-ground-beneath-its-covers.md
[web ADR 0014]: ./0014-keep-shared-ui-state-in-effect-atoms.md
[web ADR 0015]: ./0015-spell-the-panes-sheet-stack-in-the-url.md
