# lego

lego owns the shared visual language of Texteater applications: the token
palette, the theme choice, and the reusable pieces that Notes and reading text
are assembled from. Applications own what a Note means; lego owns how its parts
look.

## Language

**Token**:
A named design value, such as an Ink step, a Surface, a Line or a linguistic
tone. Applications take their colours from Tokens.

**Ink**:
The text colour scale, from body text to the faintest legible mark.

**Surface**:
A background level that Panes, Sheets, Cards and popups sit on.

**Line**:
A hairline rule, such as a separator or a Card edge.

**Gender tone**:
The link colour variant for a noun or pronoun whose gender is a marked Core
Feature.

**Segment tone**:
The colour of a reader Segment by its resolution state.

**Atom**:
A primitive with no product opinion.

**Molecule**:
An opinionated composition of Atoms and Tokens that carries the reading
experience.

**Density**:
Whether a subtree has comfortable or compact room: a Sheet is comfortable, a
Card compact. Discrete `NoteSurface` forms (`"card"` and `"sheet"`) apply
Density tokens directly without continuous morphing.
_Avoid_: presentation mode, card mode

**Theme**:
The persisted appearance choice: dark, light or system.
