---
status: accepted
---

# Show one Pane at every width

Splits and Floating Panes are removed. `app/web` shows one Rooted Pane at every
width, and nothing a reader does spawns a second one. A Pane has no side edges
to drop on: a Held Card dropped anywhere in the Pane under its bar opens as a
Cover there, and the keyboard's Lift offers no side edges.

Width still decides placement. Below `md` a Cover fills its Pane and the Deck
takes its narrow place; above it, Covers and the Deck keep their wide
placement. Only the Pane count is the same at every width.

A legacy saved workspace with more than one Pane comes back as one Pane: the
Active Pane when it is Rooted, otherwise the first Rooted Pane, so the Menu
stays reachable. Extra Panes are dropped with their Covers and Decks. A saved
layout with no Rooted Pane is discarded.

See [web ADR 0008](./0008-give-every-pane-a-ground-beneath-its-covers.md) for
the Pane's Ground line, Covers, and Decks.
