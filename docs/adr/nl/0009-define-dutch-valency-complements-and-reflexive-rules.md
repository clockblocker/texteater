---
status: accepted
---

# Define Dutch valency complements and reflexive rules

Dutch has no productive case government on complements or prepositions, so it
uses caseless grammatical-function valency complements and carries no ADP Case
Table
([ADR 0034](../0034-store-valency-as-e-valbu-frames-on-the-reading.md),
[ADR 0052](../0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md),
[ADR 0053](../0053-list-each-adpositions-cases-in-an-authored-adp-case-table.md),
[ADR 0057](../0057-name-a-valency-complement-by-its-case-never-its-referent.md)).

**Dutch valency complements.** Dutch Valency Patterns and Attestation
`valencyEvidence` use caseless complements:

- `Subject`, `DirectObject`, `IndirectObject` (*iemand iets geven*)
- `Preposition`: `{ kind: "Preposition", preposition: nl/Lexeme/ADP }` with **no
  `governedCase`** (*wachten op*, *trots op*, *angst voor*). A pronominal
  adverb (`erop`, `daarmee`, `waarover`, or split `er ... aan`) satisfies
  `Preposition` evidence on the governor (mapping `mee` ↔ `met`, `toe` ↔ `tot`).
- `Reflexive`: `{ kind: "Reflexive", preposition?: nl/Lexeme/ADP }` on verbal
  routes only, with **no `governedCase`** (*zich herinneren*, *zich schamen
  voor*, *buiten zichzelf zijn*, *het in zich hebben*).
- Reading Knowledge additionally admits `Adverbial`, `Predicative` (`None`,
  `Als`, `Voor`), and `Clause` (`TeInfinitive`, `BareInfinitive`, `Dat`, `Of`,
  `W`, with optional `preposition` for `er-`/`daar-` correlates such as
  *eraan, dat ...* or *erop, ... te doen*).

Allowed governor routes mirror German: `Lexeme` and `Locution` `VERB`, `ADJ`,
and `NOUN` (`NOUN` takes `Preposition` and `Clause`; `ADJ` omits `Reflexive`).

**Lexical reflexives (`zich`).** Fixed reflexive slots (*zich schamen*, *zich
vergissen*, *zich herinneren*, *zich zorgen maken*, modal-passive *zich laten*)
stay out of `canonicalForm` and `normalizedSurface`, mark Required Reflexive
Readings with 🪞, and record an owned `Reflexive` member in `valencyEvidence`
(`me`/`mij`, `je`/`jou`, `u`, `zich`, `ons`, `jullie`, or emphatic `*-zelf`
when selected by a fixed phrase). Presentation inserts `zich` (or `(zich)` for
Optional reflexives) with no case annotation: before the verb (`zich
herinneren`), after leading `het` (`het zich gemakkelijk maken`), or after its
preposition (`op zich nemen`).

## Considered Options

- Keeping Dutch valency minimal with only the five Attestation complement kinds
  (`Subject`, `DirectObject`, `IndirectObject`, `Preposition`, `Reflexive`).
  Rejected: Dutch verbs heavily govern `te`-infinitive, `dat`/`of`/`w-`
  clauses (often with `er-` correlates like *ervan uitgaan dat*) and `als`/`voor`
  predicatives (*beschouwen als*, *houden voor*), which learners need on Reading
  Notes just as in German.
