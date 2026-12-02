---
status: accepted
---

# Make adjectival Dutch participles ADJ linked to their verb

Every Dutch *tegenwoordig deelwoord* (`-end(e)`, *het lachende kind*,
*spannend*) and *voltooid deelwoord* (`ge-...-d/-t/-en`, *de gekookte
aardappelen*, *verliefd*, *gesloten*) used attributively or predicatively as an
adjective is a `Lexeme/ADJ` Lemma whose Canonical Form is the bare uninflected
participle (*lachend*, *gekookt*, *gesloten*). Its Reading records a
`Participle` `source` link (`kind: "Verbal"` or `"Drifted"`) pointing to its
source `Lexeme/VERB` Lemma
([ADR 0050](../0050-break-a-reading-down-into-its-constituents.md)).

Word-class authority follows Van Dale, ANW (*Algemeen Nederlands Woordenboek*),
and the *Woordenlijst Nederlandse Taal* (*Groene Boekje*), falling back to
`nl.wiktionary`/`en.wiktionary` and UD `nl_alpino`/`nl_lassysmall`. Bare
adverbial uses of adjectives (*hij loopt snel*, *zij zingt mooi*) follow
dictionary POS (`ADJ`, not `ADV`).

Because Dutch forms the perfect passive with `zijn` alone (dropping *geworden*),
the `zijn` + *voltooid deelwoord* boundary is resolved contextually:

- Eventive/action clauses (especially with agent `door`, time adverbials, or
  action focus: *De brief is gisteren door Anna verstuurd*) are one verbal
  target (`nl/Lexeme/VERB`, `perfect: "Yes"`, `voice: "Pass"`,
  `passive: "Process"`).
- Stative/resultant property clauses (*De deur is gesloten*, *Hij is getrouwd*,
  *Ik ben vermoeid*) split into copula `zijn` (`VERB`) plus `ADJ` linked to its
  verb.
- When an isolated bare clause without agent or temporal cue is genuinely
  ambiguous between action and state, prefer the stative copula + `ADJ` split
  for lexicalized state participles (*gesloten*, *geopend*, *getrouwd*,
  *verbaasd*) and perfect passive `VERB` for dynamic transitive verbs.

## Considered Options

- Keeping adjectival participles as `VERB` Surfaces (`verbForm: "Part"`).
  Rejected: attributive participles take adjectival `-e` inflection, degree,
  and independent Reading senses (*spannend*, *verliefd*), matching the
  universal `Participle` link model.
