# Compass

This battery owns workspace presentation terminology. It manages placement and
form for opaque Subjects; an application owns what a Subject means and how it
renders. [web ADR 0008] holds the precise rules for the Pane, Ground, Covers,
and Decks.

## Language

**Subject**:
A value presented in a workspace. The battery treats it as opaque.

**Presentation**:
One stable workspace instance of a Subject, which keeps its identity as it
changes form. Every Open makes a fresh one.

**Card**:
The compact form of a Presentation resting in a Deck.

**Sheet**:
The expanded form of a Presentation in the Pane: the Pane's Ground or one of its
Covers.
_Avoid_: Layer, View

**Pane**:
The single rooted workspace region holding one Sheet Stack and the Decks its
Sheets dealt.
_Avoid_: panel, docking region

**Sheet Stack**:
The Sheets in the Pane, from the Ground up through its Covers: the path the
reader took.

**Ground**:
The bottom Sheet of the Pane, which the Pane keeps for as long as it exists.
Short for Ground Sheet.
_Avoid_: Locked Sheet, base layer

**Cover**:
Any Sheet above the Ground in the same Pane. Short for Cover Sheet.

**Ground line**:
The rungs a Ground's content walks, bottom first, starting at the Menu.

**Menu**:
The first rung of the Pane's Ground line, listing the application's Menu Items.

**Menu Item**:
A rung after the Menu whose selection becomes the Ground's content.

**Deck**:
The ordered Cards dealt from one Sheet, Ground or Cover. A Sheet holds at most
one Deck. A Deck is live until its Sheet leaves, a Sweep ends it, or a new deal
replaces it.
_Avoid_: Card Layer, Card Stack, pile, modal overlay

**Card Tail**:
The exposed edge of an occluded Card, which identifies it, brings it to the
front on tap, and carries the Deck's gestures.

**Open**:
Create a Presentation from an interaction with a Subject: deal it into a Deck or
push it as a Cover.

**Expand**:
Open a resting Deck Card as a Cover Sheet while keeping its slot in its live
Deck.
_Avoid_: Move

**Collapse**:
Return a Cover Sheet to Card form in its slot in a live Deck.

**Close**:
Explicitly dismiss a Presentation.

**Sweep**:
End the Deck of the top Sheet. See [web ADR 0016].
_Avoid_: dismiss a Card

**Back**:
The control that goes back one step: it collapses or closes a Cover, or steps
the Ground line down.

[web ADR 0008]: ../../app/web/docs/adr/0008-give-every-pane-a-ground-beneath-its-covers.md
[web ADR 0016]: ../../app/web/docs/adr/0016-give-a-deck-card-three-drop-zones.md
