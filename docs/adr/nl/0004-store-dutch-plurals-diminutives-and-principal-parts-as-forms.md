---
status: accepted
---

# Store Dutch plurals, diminutives, and principal parts as forms

Dutch Lemma Paradigms store concrete forms rather than inflection-class codes,
and productive diminutives live as their own neuter `NOUN` Lemmas rather than
noun inflection cells
([ADR 0048](../0048-keep-paradigm-variants-on-the-lemma-and-license-them-per-reading.md),
[ADR 0049](../0049-tabulate-a-lemmas-forms-as-projections.md)).

**Noun plurals.** `nl/Lexeme/NOUN` Paradigms store `plural` forms directly
(`-en`, `-s`, `-'s`, `-eren`, vowel/stem alternations like `stad` → `steden`,
`schip` → `schepen`, `kind` → `kinderen`, and loan plurals like `museum` →
`musea`/`museums`), or `NoPlural` / `PluralOnly` markers. Meaning-split plural
variants of one Lemma (*de bal* → `ballen` / `bals`; *de portier* → `portiers`
/ `portieren`) stay on the Lemma Paradigm and are licensed per Reading.

**Diminutives (`-je`, `-tje`, `-etje`, `-pje`, `-kje`).** Every Dutch
diminutive is a separate `nl/Lexeme/NOUN` Lemma with Core `gender: "Neut"` —
never an inflectional Surface (`degree: "Dim"`) of its base noun. Every
diminutive switches grammatical gender to neuter (*de hond* → *het hondje*),
takes its own regular `-s` plural (*hondjes*), and routinely lexicalizes
(*meisje*, *broodje*, *kopje*, *koekje*, *kaartje*, *biertje*). Transparent
diminutives link one step back in Constituents to their base noun plus `-je`
(`Morpheme/Suffix`, with allomorph Surfaces `-tje`, `-etje`, `-pje`, `-kje`).

**Verb principal parts.** `nl/Lexeme/VERB` Paradigms store concrete `preterite`
(1sg/3sg past, plus `preteritePlur` where singular/plural vowel length shifts
such as `nam`/`namen`, `was`/`waren`, `zag`/`zagen`) and `pastParticiple`
(accepting `-d`, `-t`, or `-n`: `geleefd`, `gewerkt`, `gelopen`, `opgestaan`).
Conjugation class (`Strong`, `Weak`, `Irregular`) is derived from stored forms,
never stored as a manual label.

## Considered Options

- Modeling transparent Dutch diminutives as inflectional Surfaces of the base
  noun. Rejected: diminutives change lexical gender (`Com` → `Neut`), carry
  their own plural paradigm, and have no clean boundary separating transparent
  from lexicalized diminutives.
- Storing Dutch verb perfect-auxiliary choice (`hebben`/`zijn`) as a Core
  Feature on the Lemma. Rejected: auxiliary choice depends on sense/telicity
  (*hij heeft gelopen* vs *hij is naar huis gelopen*), so it belongs on Reading
  Knowledge / Paradigm projection rather than Lemma identity.
