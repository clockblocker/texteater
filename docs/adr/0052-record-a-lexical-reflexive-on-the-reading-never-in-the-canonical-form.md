---
status: accepted
---

# Record a lexical reflexive on the Reading, never in the Canonical Form

A Canonical Form never holds valency. Placeholders and governed prepositions
already stay out of it
([ADR 0029](./0029-keep-preposition-government-out-of-lemma-identity.md),
[ADR 0039](./0039-split-phrasemes-into-locutions-and-sayings.md)), and a
lexical reflexive stays out too. Only the presentation layer prints the
reflexive pronoun.

**Reflexivity belongs to the Reading.** Where a language marks lexical
reflexivity with a separate reflexive pronoun (German `sich`, English
`oneself`, Dutch `zich`), the reflexive verb shares the exact inflected forms
of its base verb, so reflexivity is valency rather than Lemma identity
([ADR 0002](./0002-lemma-is-grammatical-identity-and-reading-is-semantic-identity.md),
[ADR 0032](./0032-choose-core-features-per-route-for-the-learner.md)). No
route carries a reflexive Core Feature: one Lemma holds both plain and
reflexive Readings, told apart by their Emoji Description
([ADR 0031](./0031-resolve-readings-through-the-emoji-description-alone.md)).
Languages that express reflexivity morphologically in the stem (such as
Hebrew's `HITPAEL` binyan) add no `Reflexive` complement and use no reflexive
marker policy.

**The Reflexive complement.** A language with pronominal lexical reflexives
adds a `Reflexive` complement to its Valency Frame vocabulary
([ADR 0034](./0034-store-valency-as-e-valbu-frames-on-the-reading.md)), with
case where the language inflects reflexive pronouns for case (German `Acc` or
`Dat`) and caseless otherwise (English `pride oneself on`, Dutch). Inside a
fixed phrase where the reflexive is the object of a fixed preposition
(`be beside oneself`, `außer sich sein`), the `Reflexive` complement names
that ADP Lemma (`preposition`), which must be a word of the Canonical Form
(checked by Dumrel) and creates no `Preposition` Slot or `governedBy` edge.
A Valency Pattern holds at most one `Reflexive`.

**Per-language reflexive marker and evidence rules.** Each language with
lexical reflexives defines its own reflexive policy:

- **Emoji marker and Reading routing:** A language may prefix Readings whose
  frame has a Required Reflexive Slot with 🪞 (supplied by code, not the emoji
  model) so plain and reflexive senses sharing a meaning emoji stay distinct;
  languages without lexical reflexives (Hebrew) apply no 🪞 policy. Under a 🪞
  policy, when a click's members hold a lexical reflexive, the Reading judge
  is offered only Readings with a Reflexive Slot (🪞 Readings plus any
  Optional Reflexive Readings); an Optional Reflexive Slot carries no 🪞 and
  is offered whether or not the sentence has a reflexive.
- **Attestation membership, shape check and `normalizedSurface`:** In an
  occurrence, a lexical reflexive is an owned member of its verb's or
  Locution's Attestation named in `valencyEvidence` (at most one `Reflexive`
  slot, always member-backed), so clicking it opens the verb. Dumling checks
  only the shape (for a cased reflexive, `governedCase` and `realizedCase` are
  present together or omitted together). `normalizedSurface` omits the lexical
  reflexive so Surface → Lemma stays pure inflection and Grundform compares
  bare forms.
- **Presentation and lookup:** Only the host's language-specific presentation
  layer prints the reflexive pronoun from the active Reading's frame (never on
  bare Lemma headings or inflection tables), and language-specific lookup
  strips cited reflexive pronouns before matching Lemmas.
- **Breakdowns:** Because the Canonical Form is bare, Breakdowns spell the
  bare form with no special stripping.

For German's `sich` fixed-member test, hidden-vs-shown case rules, 🪞
invariants, citation placement and lookup stripping, see
[de/ADR-0009](./de/0009-define-german-valency-complements-adp-case-table-and-reflexive-rules.md).

## Considered Options

- A reflexive Core Feature or separate `"sich X"` Lemma. Rejected: splits
  identical paradigms, breaks Unit Shadow matching (Shadows carry no Core),
  and splits relation and Source targets.
- Putting the reflexive pronoun in `normalizedSurface` or having Dumling /
  Dumrel format Citations. Rejected: a Surface is a form of its Lemma, and
  rendering belongs to each language's presentation layer.
- Making the 🪞 marker policy universal across all languages. Rejected:
  non-pronominal reflexive systems like Hebrew `HITPAEL` have no reflexive
  pronoun slot.

## Consequences

- Replaces reflexive Lemmas and `lexicallyReflexive` Core Features across
  Dumling and Dumrel.
- Dumling and Dumrel support cased and caseless `Reflexive` complements (with
  optional fixed-phrase `preposition`), while `dumgen` and `tf-demo` apply
  reflexive prompting, 🪞 marking and citation rendering through per-language
  hooks.
