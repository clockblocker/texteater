---
status: accepted
---

# Make the workspace own navigation

The workspace owns navigation across the single Rooted Pane: its Ground line
runs Menu › Library › Section › … › Scroll (one rung per nesting level),
Settings is a Menu Item beside the Library, and Notes move between Card and
Sheet form
([web ADR 0008](./0008-give-every-pane-a-ground-beneath-its-covers.md)).
The URL spells that Pane's Sheet Stack
([web ADR 0015](./0015-spell-the-panes-sheet-stack-in-the-url.md)), and the
workspace renders a single Pane at every width
([web ADR 0013](./0013-park-splits-and-show-one-pane-at-every-width.md)).

There is no application sidebar; navigation lives inside the Pane's bar and
Sheet Stack.

Both the URL Address and Workspace Persistence survive a reload, with the URL
winning when present. The Library remains the initial destination, without
occupying a permanent central Pane.

## Considered Options

- A fixed central Pane as the Navigation Anchor. It gave navigation a stable
  destination, but it kept the workspace from expressing a uniform Sheet Stack
  from the Menu through Library, Sections, Scrolls, and Notes.
