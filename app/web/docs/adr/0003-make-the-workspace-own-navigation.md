---
status: accepted
---

# Make the workspace own navigation

The workspace owns navigation across the single Rooted Pane: its Ground line
runs Menu › Library › Section › … › Scroll (one rung per nesting level),
Settings is a Menu Item beside the Library, and Notes move between Card and
Sheet form
([web ADR 0008](./0008-give-every-pane-a-ground-beneath-its-covers.md)).
The Address spells that Pane's Sheet Stack
([web ADR 0015](./0015-spell-the-panes-sheet-stack-in-the-url.md)), and the
workspace renders one Rooted Pane at every width
([web ADR 0013](./0013-park-splits-and-show-one-pane-at-every-width.md)).

Flanking Workspace Rails and Quick Find surround the Rooted Pane to keep the
Library, active Codex, and reading tools reachable without adding Panes or
routers:

- **Left Sidebar:** a collapsible rail (docked on wide viewports, slide-over
  drawer on narrow viewports) listing Menu Items, Library entries, and active
  Section navigation.
- **Desktop Right Inspector:** an optional rail on wide viewports showing active
  Scroll metadata (headings and encountered words) and docked Notes rendered
  through the single-element Block presenter
  ([web ADR 0006](./0006-render-a-note-presentation-as-one-element-of-blocks.md)).
- **Quick Find:** a keyboard command overlay (`Cmd/Ctrl+K`) for jumping to
  Sections, Scrolls, and Menu Items.

Every navigation surface — the Pane bar, Left Sidebar, Right Inspector, and
Quick Find — commits workspace navigation through Compass's `planNavigation`
against the single Rooted Pane. None introduces a parallel router or separate
history stack.

Both the Address and Workspace Persistence survive a reload, with the Address
winning when present. Rail visibility, Inspector state, and reader typography
live in local Effect atoms
([web ADR 0014](./0014-keep-shared-ui-state-in-effect-atoms.md)) and never
appear in the Address. The Library remains the initial destination, without
occupying a permanent central Pane.

## Considered Options

- **A fixed central Pane as the Navigation Anchor.** It gave navigation a stable
  destination, but kept the workspace from expressing a uniform Sheet Stack from
  the Menu through Library, Sections, Scrolls, and Notes.
- **Keeping all navigation inside the Pane bar and popover menus alone.** It
  avoided flanking chrome, but hid the Library, Codex hierarchy, and reading
  tools behind extra clicks on wide screens.
- **Giving the Left Sidebar or Quick Find its own router outside Compass.** That
  would split navigation ownership and desynchronize browser history from the
  Rooted Pane's Sheet Stack.
