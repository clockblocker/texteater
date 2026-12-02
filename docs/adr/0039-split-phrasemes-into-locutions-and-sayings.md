---
status: accepted
---

# Split Phrasemes into Locutions and Sayings

The Phraseme Family is retired. Its Kinds sorted multiword Lemmas by three
things that are not grammar: whether the meaning is literal (Idiom,
Collocation), what the phrase does in conversation (DiscourseFormula) and
where it came from (Aphorism, Proverb). A Kind picks its route's inflection
features and Grundform rule, so mixing grammatical and pragmatic criteria
broke inflection and split identical expressions into separate Lemmas.

Two Families replace it, Locution and Saying. A route is `language/Family/Kind`
and that triple is unique. A Kind name may appear in two Families: Lexeme VERB
and Locution VERB are different routes, and a Kind does not imply its Family.

**Lexeme or Locution.** A Lexeme has exactly one Head. Its other members are
satellites: a separable particle, governed preposition, reflexive, expletive,
article, auxiliary or DegreeMarker
([ADR 0040](./0040-make-the-article-a-satellite-of-its-phrase-head.md)).
A satellite may be part of the Canonical Form (`take off`), or a Core Feature
may record it (`article: Definite`). A lexical reflexive is neither: it fills
a Reflexive Slot in the Reading's Valency Frame
([ADR 0052](./0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md)).
A Lemma with two or more Heads is a Locution. A proper name is one Lexeme
whatever its length (`New York`, `Angela Merkel`): its words are parts of the
name (`flat` in UD), not Heads. Head and satellite describe this Family Rule,
which `dumcorpus` applies; the Attestation records the Family, but no Head
and no Member Role
([ADR 0041](./0041-judge-dumling-fields-by-the-learner-and-by-classification.md)).

At text time a Locution is one unit over its Segments. Its words come out only
in the Note's drill-down: a Locution's or Saying's Reading has Constituents,
its words, each linking to its Lexeme's Unit Shadow or Lemma
([ADR 0050](./0050-break-a-reading-down-into-its-constituents.md)).

**Locution Kinds and inflection.** A Locution's Kind is the part of speech the
whole acts as (`VERB`, `NOUN`, `DET`, `PRON`, `ADJ`, `ADV`, `ADP`, `CCONJ`,
`SCONJ`, `NUM`, `INTJ`). Its route borrows the inflection features and
Grundform rule of the Lexeme route with the same Kind, narrowed to what a
Locution varies: `VERB` and `NOUN` Locutions inflect (`kicked the bucket`,
`walks in the park`), and a `NOUN` Locution carries the language's Core gender
where applicable. `DET` and `PRON` use the closed-class rule. Every other Kind
is invariant, and its spelling is its Grundform.

**Collocation.** A Collocation is a Locution whose verb only supports its noun
or adjective predicate (restricted lexical choice), distinct from literal weak
collocations, which resolve as ordinary Lexemes.

**Formulas.** A routine formula is an `INTJ`: a Lexeme when one word, a
Locution otherwise. A Canonical Form takes the word's lexical casing
([ADR 0002](./0002-lemma-is-grammatical-identity-and-reading-is-semantic-identity.md)).
`INTJ` holds true routine formulas only; fixed adverbials keep Kind `ADV` even
as standalone replies, and compositional sequences resolve word by word.

**Saying.** The Family `Saying` has one Kind, `Saying`: a complete saying, a
Proverb or a Winged Word (a line from a known source that speakers have taken
up apart from it). A Reviewed Spec Record of a Saying cites an authoritative
reference collection for its language. The Canonical Form is written as a
sentence with internal punctuation and no final punctuation, and Grundform
compares its words only.

**What left identity.** Route-scoped Reading Knowledge aspects hold pragmatic
and phraseological classifications, while the Reading stays its Emoji
Description
([ADR 0031](./0031-resolve-readings-through-the-emoji-description-alone.md)):

- `locutionType` (optional): `Idiom` (meaning is not the sum of its words) or
  `Collocation` (VERB Locutions only).
- `sayingType`: `Proverb` or `WingedWord`, with an optional `attribution`.
- `formulaRole` on `INTJ` routes: greeting, farewell, thanks, apology,
  sympathy, request and the like.

**Variation, Modification, and shared words.**

- **Variation:** A Surface may differ from its Locution's Canonical Form in
  the articles, number or possessives of non-inflecting words when grammar
  causes the change and every fixed word is present; a change of word breaks
  the Locution. Open slots and lexical reflexives belong to the Valency Frame,
  never the Canonical Form (ADR 0052).
- **Modification:** A deliberate change of wording still attests the unit with
  Partial coverage. Kept words are members; missing words are absent members;
  a replacing word with a Lemma of its own resolves on its own, otherwise
  joins the changed unit. A Saying accepts any modification; a Locution
  accepts only a fixed word expanded into a compound that it heads.
- **Shared and elided words:** A fixed word serving two Locutions belongs to
  the one it stands in, and the other is Partial with no evidence (ADR 0041),
  unlike a shared article, which records `Shared` article evidence
  ([ADR 0035](./0035-attest-articles-and-fused-words-segment-by-segment.md)).
  When a Locution's fixed noun is carried only by a pronoun (*Morgen treffe
  ich sie* after *eine Entscheidung getroffen*), the verb alone is ideally a
  Partial Locution (requesting surrounding context per
  [#606](https://github.com/clockblocker/texteater/issues/606)), with
  resolving the bare verb as an accepted fallback when the classifier cannot
  see the link.

**Relations.** Lexeme and Locution share one relation space; Sayings relate
only to Sayings.

**Language-specific phraseme rulings.** German-specific rulings (prepositions
spelled apart, `dass`/`zu` subordinators, `so ein` vs `was für`, copulas,
`tut mir leid`, German Saying reference collections) live in
[de/ADR-0010](./de/0010-classify-german-phrasemes-fusions-and-constituents.md).
Hebrew construct compounds (`בית ספר`) are `Locution/NOUN`, pending the
Hebrew owner.

## Considered Options

- Keep the Phraseme Kinds and add a Core `extPos` to Idiom and Collocation.
  Rejected: leaves the Idiom-or-Collocation judgment in identity and needs
  multiple inflection schemas per route.
- `Phraseme/Locution` and `Phraseme/Saying`. Rejected: the Kind slot is where
  the part of speech goes.
- Multiword Lexemes for frozen units. Rejected: "frozen" is a judgment, while
  the Head count states the same line structurally.
- Proverb and WingedWord as Saying Kinds. Rejected: both are invariant, and
  borderline sayings would split one Lemma in two.
- Any modification of a Locution attests it. Rejected: replacing words turns a
  Locution into a literal use.

## Consequences

- Amends [ADR 0020](./0020-keep-semantic-relations-inside-one-family.md):
  Lexeme and Locution share one relation space. Amends
  [ADR 0027](./0027-retire-the-construction-family.md): a Kind no longer
  implies its Family. Amends
  [ADR 0032](./0032-choose-core-features-per-route-for-the-learner.md),
  [ADR 0034](./0034-store-valency-as-e-valbu-frames-on-the-reading.md) and
  [ADR 0035](./0035-attest-articles-and-fused-words-segment-by-segment.md).
- Dumling uses Locution and Saying routes across languages (including English
  verbal idioms like `kicked the bucket`).
- ADR 0041 decides what an Attestation records about its members. Dumgen's
  segmentation ADRs decide how segmentation produces units and Breakdowns.
