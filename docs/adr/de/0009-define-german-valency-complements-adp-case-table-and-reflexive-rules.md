---
status: accepted
---

# Define German valency complements, ADP Case Table and reflexive rules

German specializes the universal valency
([ADR 0034](../0034-store-valency-as-e-valbu-frames-on-the-reading.md),
[ADR 0057](../0057-name-a-valency-complement-by-its-case-never-its-referent.md)),
lexical reflexive
([ADR 0052](../0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md))
and ADP Case Table
([ADR 0053](../0053-list-each-adpositions-cases-in-an-authored-adp-case-table.md))
contracts with German's E-VALBU complement vocabulary, case table and `sich`
rules.

**German Valency Complement vocabulary.** German follows E-VALBU's six
complement kinds:

```ts
{ kind: "Case", governedCase: "Nom" | "Acc" | "Dat" | "Gen" }
{ kind: "Preposition", preposition: /* de ADP Lexeme Lemma */, governedCase: "Acc" | "Dat" | "Gen" }
{ kind: "Adverbial", standIn: "Irgendwo" | "Irgendwohin" | "Irgendwie" | "IrgendwieLange" | "IrgendwieViel" }
{ kind: "Predicative", marker: "None" | "Als" | "Für" }
{ kind: "Clause", form: "ZuInfinitive" | "BareInfinitive" | "Dass" | "Ob" | "W", preposition?: /* de ADP Lexeme Lemma */ }
{ kind: "Reflexive", governedCase: "Acc" | "Dat", preposition?: /* de ADP Lexeme Lemma */ }
```

- **Route allowances:** German VERB routes (Lexeme and Locution) allow all
  six; ADJ routes allow all except Predicative and Reflexive; NOUN routes
  allow `Preposition` and `Clause`; other routes take no valency.
- **Pattern invariants:** A German verb pattern opens with `Nom` at index 0
  unless subjectless (expletive `es` only: `es graut mir` → `[Dat]`). Passive
  subjects map back to their active case (`Acc` or `Dat`). A German `Case`
  complement may recur in one pattern (`jN jN fragen` → `N A A`). `Predicative`
  is E-VALBU's Kprd (`None`, `Als`, `Für`) and describes the pattern's `Acc`
  object when present, else the subject. `Clause.preposition` records a
  `da(r)-` correlate's ADP Lemma directly (*darauf achten, dass …*).
- **Luna notation and Valency Block rendering:** Luna writes German patterns
  in case letters (`N`, `A`, `D`, `G`, `auf A`, `an D`, `sich(A)`, `sich(D)`,
  `außer sich(D)`, `auf dass`). The German Valency Block renders case
  placeholders (`jN` Acc, `jM` Dat, `jS` Gen), e.g. `nach jM fragen`,
  `darauf, dass … achten`, `sich an jN erinnern`, `Angst vor jM`, omitting
  bare `[Nom]`.

**German ADP Case Table.** German ADP Core has no `governedCase`. `dumcorpus`
authors a closed German ADP Case Table listing each Lexeme ADP's allowed
positions (`Prep`, `Post`), allowed cases, preferred case and two-way status
(e.g., `für` Prep {Acc}, `mit` Prep {Dat}, `auf`/`in` Prep {Acc, Dat}
two-way, `trotz` Prep {Gen, Dat} preferring Gen, `wegen` Prep {Gen, Dat}
preferring Gen / Post {Gen}, `entlang` Post {Acc, Dat} preferring Acc / Prep
{Gen, Dat}), and one case set per circumposition or Locution ADP (`um …
willen` Gen).

- Every German governor `Preposition`, `Clause.preposition` and fixed-phrase
  `Reflexive.preposition` is validated against the table (`warten auf` + Acc
  and `bestehen auf` + Dat pass; `für` + Dat fails).
- Free German ADP occurrences record `realizedCase` in `valencyEvidence` when
  the complement shows a case (`[Wegen] dem Regen` Dat against preferred Gen;
  `Köln versus Berlin` none). The German ADP Valency Block renders from the
  table (`` auf `etw` · Akk: wohin? · Dat: wo? ``) and marks colloquial cases
  (`Dat · umgangssprachlich`).

**German lexical reflexive (`sich`).** Applying ADR 0052 to German
([#1285](https://github.com/clockblocker/texteater/issues/1285),
[#1286](https://github.com/clockblocker/texteater/issues/1286),
[#1287](https://github.com/clockblocker/texteater/issues/1287)):

- **Fixed-member test (`de/fixed-member-test`):** Inherent (`sich schämen`,
  `sich erinnern`), reciprocal-inherent (`sich zanken`) and modal-passive
  `sich lassen` (*die Tür lässt sich öffnen*; [de/ADR-0002](./0002-treat-german-modals-as-verbs-and-confine-aux-to-grammar-readings.md))
  fill a Reflexive Slot. Any `sich` replaceable by another NP (*er wäscht
  sich*, benefactive *sie kauft sich ein Buch*, contextual reciprocal *sie
  grüßen sich*, *er denkt an sich*) is a free PRON ([de/ADR-0005](./0005-identify-german-pronouns-by-pillar-stem-and-referent.md)).
- **Locutions and fixed phrases:** `Sorgen machen`, `es gemütlich machen`,
  `den Kopf zerbrechen`, `geschlagen geben`, `außer sein` (`außer` + Dat),
  `zu kommen` (`zu` + Dat) and `es in haben` (`in` + Dat) drop `sich` from
  Canonical Form and `normalizedSurface`. Sayings keep `sich` as a word.
- **🪞 marker and invariants:** Every German Reading with a Required Reflexive
  Slot opens its Emoji Description with 🪞 (the Reading of reflexivity unit
  `sich`), supplied by code rather than the emoji model; Optional Reflexive
  Slots (`(sich) ausruhen`) carry no 🪞. `dumcorpus` enforces two invariants:
  every pattern stored on a 🪞 Reading carries a `Reflexive` complement, and
  no Lemma has a Reading with an Optional Reflexive Slot beside a 🪞 Reading
  whose remaining emoji is the same.
- **Hidden vs shown case on Attestation evidence and Knowledge:** `mich`,
  `mir`, `dich`, `dir` and one-case fixed prepositions (`außer sich` Dat) show
  case and require `governedCase` + `realizedCase` on `valencyEvidence`;
  `sich`, `uns`, `euch` and two-way fixed prepositions (`es in sich haben`)
  hide case and may omit both fields on click-path evidence (`dumcorpus`
  enforces this). Where the creating occurrence shows the case, the Knowledge
  call takes it for the frame; otherwise it takes the case from the proposed
  frame, and a 🪞 Reading with neither fails.
- **Presentation and lookup:** German overrides in `tf-demo` print `sich`
  after the Slot's preposition when present (`außer sich sein`, `es in sich
  haben`), else first or after leading `es` (`sich erinnern`, `es sich
  gemütlich machen`). Inflection tables stay bare (`er schämt`). Lookup
  strips `sich` from German queries and prefers a 🪞 Reading when matching.

## Considered Options

- Having `jev` judge hidden reflexive case at click time via a first-person
  substitution test (*Er macht sich Sorgen* → *mir*). Rejected: failed across
  six prompt variants; click-path evidence records case only when the surface
  or fixed preposition shows it, and the Knowledge call supplies the frame's
  case.
- Silently rewriting a wrong case letter from Luna's valency output against
  the German ADP Case Table, or allowing postpositional-only cases in
  prepositional valency slots. Rejected: Luna's grammar restricts governed
  prepositions to `Prep`-position table cases, and wrong outputs fail
  validation rather than being salvaged.
