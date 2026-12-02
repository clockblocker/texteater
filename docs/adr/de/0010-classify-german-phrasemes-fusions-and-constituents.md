---
status: accepted
---

# Classify German phrasemes, Fusions and Constituents

German applies the universal rules for Fusions and Shorthands
([ADR 0035](../0035-attest-articles-and-fused-words-segment-by-segment.md)),
Locutions and Sayings
([ADR 0039](../0039-split-phrasemes-into-locutions-and-sayings.md)),
satellites
([ADR 0040](../0040-make-the-article-a-satellite-of-its-phrase-head.md)) and
Constituents/Sources
([ADR 0050](../0050-break-a-reading-down-into-its-constituents.md)) to
German-specific constructions.

**German Fusions, Shorthands and DegreeMarker `am`.**

- Standard preposition+article contractions (`im` → `i` `in` + `m` `dem`,
  `aufs` → `auf` + `s` `das`) and verb+clitic (`geht's` → `geht` + `'s` `es`)
  split into one Segment per component. Apostrophes stay attached to the
  Segment they mark (`'s`, `'ne`, `'nen`).
- Standalone shortened forms (`'ne`, `'nen`, `'s ist spät`, `z.B.`,
  colloquial `raus` → `heraus`/`hinaus` by direction, bare `wo` → `irgendwo`)
  use orthography `Shorthand`.
- **Infixed `zu`:** `abzuspannen` splits into `Fused` Segments `ab`, `zu` and
  `spannen`: the verb owns `[ab, spannen]`, and `zu` resolves to PART `zu` or
  its `um … zu`/`ohne … zu`/`statt … zu` Locution.
- **Superlative `am`:** Before a superlative (`am liebsten`, `am
  schnellsten`), `am` is one unsplit DegreeMarker member of the ADJ/ADV, not
  a Fusion. In `am Fenster`, `am` still splits into `a` (`an`) and `m` (`dem`).

**German phraseme rulings.**

- **Prepositions spelled apart (§39 E3 (3)):** `anstelle`, `aufgrund`,
  `aufseiten`, `mithilfe`, `vonseiten`, `zugunsten`, `zulasten`, `zuungunsten`
  stay one Lexeme ADP with a two-word Licensed Variant (`auf Grund` →
  `aufgrund`), not a Locution ADP (`anhand` and `infolge` are one-word only;
  `im Vergleich zu` has no one-word form and stays a Locution ADP).
- **Subordinators with `dass` and `zu`:** `ohne dass`, `statt dass`, `anstatt
  dass`, `so … dass` (split), `um … zu`, `ohne … zu`, `statt … zu`, `anstatt …
  zu` are Locution SCONJ (listed in `dumcorpus`); adjacent `so dass` is a
  two-member Licensed Variant of Lexeme SCONJ `sodass`. German ADP never takes
  `extPos: SCONJ`.
- **`so ein` vs `was für`:** `so ein` stays a DET Locution (switches to
  `solche` in the plural, [#1241](https://github.com/clockblocker/texteater/issues/1241));
  `was für` is an invariant DET Locution whose following `ein` belongs to the
  noun.
- **Collocations and copulas:** German Collocations include restricted-choice
  combinations (`eine Entscheidung treffen`, `Angst haben`, `Lust haben auf`,
  `Rücksicht nehmen auf`, `Kritik üben`, `geltend machen`), but copulas
  (`sein`, `werden`, `bleiben`, `scheinen`, `wirken`, `sich zeigen`) never
  form a Collocation with a predicative adjective (`stolz auf jN sein` is
  copula + ADJ).
- **Formulas and `leidtun`:** *tut mir leid* is always VERB `leidtun` over
  `[tut, leid]` with free dative `mir` and free `es`/`das`, never INTJ; fixed
  adverbials (`auf keinen Fall`, `wie dem auch sei`) stay Locution ADV even as
  standalone replies.
- **German Saying reference collections:** Reviewed German Saying records cite
  Büchmann's *Geflügelte Worte*, Duden's *Zitate und Aussprüche*, OWID's
  *Sprichwörterbuch* or DWDS. *Doppelt gemoppelt hält besser* attests
  `Doppelt genäht hält besser` Partially, with `gemoppelt` resolving on its
  own.

**German Constituent and Source specifics.**

- German word splitting follows [de/ADR-0006](./0006-split-a-german-word-as-its-dictionary-does.md)
  (DWDS / en.wiktionary, closed Interfix set and closed German particle list).
- Frozen attributive endings stay on the adjective piece, never an Interfix:
  `Langeweile` = `[[lang|Lange]] + [[Weile|weile]]`, `Hohepriester` =
  `[[hoch|Hohe]] + [[Priester|priester]]`.
- `erinnern` has no Constituents (Middle High German `innern` has no modern
  headword) and carries the morphemes `er · inner · n`; a German particle verb
  links its particle to a Prefix Morpheme (`auf-` + `machen`), whereas English
  writes phrasal particles as separate ADV Lexemes (`give + up`).
- Optional intensifiers stay out of German Locution Canonical Forms (`aus dem
  Häuschen sein`, not `(ganz) aus dem Häuschen sein`; handled by
  `de/modification-attests-partially`).
- German words found only in idioms link to a Lexeme if Duden or DWDS lists a
  headword (`gäbe`), else unlinked filler.
- In a German Saying's Constituents, a lexical reflexive `sich` is grouped
  with its verb so both pieces link to the verb's Lemma, while a free `sich`
  is its own PRON part linking to the reflexivity unit `sich`.

## Considered Options

- Hiding infixed `zu` inside the verb as a single unsplit STTS `VVIZU` token.
  Rejected: learners click `zu` and its enclosing `um … zu`/`ohne … zu`
  subordinator independently, so `abzuspannen` splits into `Fused` Segments.
- Splitting superlative `am` (`am liebsten`) into `an` + `dem` like spatial
  `am Fenster`. Rejected: superlative `am` has no noun head to own an article
  and functions as an unsplit DegreeMarker on the ADJ/ADV.
