# lego

Shared presentation kit for Texteater applications: one Tailwind stylesheet with
the design tokens, the theme machinery, shadcn-derived atoms, and the Note and
reader molecules that carry the reading experience.

Import `lego/styles.css` once from the application stylesheet. It brings in
Tailwind, the shadcn base, the Geist Variable and Newsreader Variable fonts,
four calibrated reading themes (`crisp`, `paper`, `slate`, `ink`), reader
typography custom properties (`--reader-*`), discrete Card/Sheet Note surface
styles (`note-surface.css`), and the `compact:` density variant. Applications
keep no `@theme` block of their own.

Import components from `lego`. Atoms are the shadcn primitives (`Button`,
`Badge`, `Dialog`, `Popover`, and so on). Molecules are the opinionated pieces
that give Notes, lists, and reading text their look: `NoteSurface`, `NoteFrame`,
`NoteSurfaceOnly`, `NoteSection`, `NoteTitle`, `Quote`, `ReaderSegment`,
`CircularProgress`, and their companions. `NoteSurface` (`form="card" | "sheet"`)
and its compatibility wrapper `DensityScope` (`density="compact" | "comfortable"`)
apply discrete Card and Sheet density tokens so the same molecules read well as
a Card or a Sheet.

`ThemeProvider` and `initializeTheme` own the persisted `"light" | "dark" |
"system"` mode together with the user's preferred light (`crisp` / `paper`) and
dark (`slate` / `ink`) presets, keeping `.light`/`.dark` and `data-theme` on
`<html>` in sync.

Terminology lives in [GLOSSARY.md](./GLOSSARY.md).
