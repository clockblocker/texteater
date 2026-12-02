---
status: accepted
---

# List each adposition's cases in an authored ADP Case Table

In languages where adpositions govern grammatical case, ADP Core carries no
`governedCase`, because case government is a lexical fact about the
adposition's usage rather than a split in Lemma identity
([ADR 0032](./0032-choose-core-features-per-route-for-the-learner.md)).
Instead, each cased language authors a closed **ADP Case Table** in
`dumcorpus`
([ADR 0041](./0041-judge-dumling-fields-by-the-learner-and-by-classification.md)),
listing every Lexeme ADP's allowed positions (`Prep`, `Post`), allowed cases,
any preferred case norm, and two-way status, plus one case set per Locution
ADP / circumposition. Languages without adpositional case government (such as
English, Hebrew and Dutch) define no ADP Case Table and skip ADP case checks.

**Governors are checked against the language's table.** In a language with an
ADP Case Table, every `Preposition` complement, correlated
`Clause.preposition`, and fixed-phrase `Reflexive.preposition` in a Reading's
Valency Frame
([ADR 0034](./0034-store-valency-as-e-valbu-frames-on-the-reading.md),
[ADR 0052](./0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md))
is validated against that language's table in `dumcorpus` and `dumdict`.
Dumdict attaches the ADP Case Table check only to languages that own one.

**Free ADP occurrences and rendering.** A free ADP occurrence in a cased
language records the case its complement took as `realizedCase` in
`valencyEvidence` (when shown), validated against the table's allowed cases.
The host's language presenter renders the ADP's Valency Block and colloquial
case badges directly from the table.

For German's ADP Case Table entries, position norms and Valency Block format,
see [de/ADR-0009](./de/0009-define-german-valency-complements-adp-case-table-and-reflexive-rules.md).

## Considered Options

- A Core case set on ADP Lemmas. Rejected: puts lexical facts inside identity
  with no preferred case and no per-occurrence realized case.
- A generated frame per ADP Reading. Rejected: two-way prepositions cannot
  rely on the emoji judge splitting location from direction, and one slot
  cannot hold both cases when senses merge.
