---
status: accepted
---

# Store valency as accumulated concrete patterns on the Reading

A Reading records the governed complements of its word: what a learner must
memorize to use this word in this sense. A complement the word requires is
recorded even when its marker is free; free adjuncts are not recorded. The
Note's Source Contexts Block already shows how the word was used.

**Accumulated Valency Patterns.**

A Reading's `valency` is an arrival-ordered set of concrete **Valency
Patterns** (`ValencyPattern[]`), each pattern a non-empty flat list of concrete
complements realized in an encountered sentence (`ValencyComplement[]`), with
no optionality statuses and no inline `|` alternatives. Optionality emerges
from the set of encountered patterns rather than being guessed or spoiled
ahead of time.

Within a single concrete pattern:

- `Subject` and `Reflexive` appear at most once per pattern globally.
  Recurrence caps on `DirectObject`, `IndirectObject`, and identical
  `Preposition` complements live in each language pack's `valency.checkPattern`
  (so two distinct prepositions such as `sprechen mit + über` pass everywhere,
  while languages with double direct objects such as Hebrew allow
  `[Subject, DirectObject, DirectObject]`). Each language also defines any
  pattern-level ordering rules (such as German `Nom`-first in
  [de/ADR-0009](./de/0009-define-german-valency-complements-adp-case-table-and-reflexive-rules.md)).
- Each language pack declares its own `governedCases` (`LanguageGovernedCase<L>`
  for exhaustive language-local presentation maps; universal `GovernedCase` for
  cross-language projections), and cased languages register a language-keyed
  ADP Case Table validation core (`allowed: readonly string[]`) in
  `dumcorpus/adposition-cases` while keeping presentation flags (`twoWay`,
  `preferred`, semantic glosses) language-local.
- Pattern notation and Valency Line rendering support prepositions,
  postpositions (`D göre`, `N を`), and circumpositions (`um G willen`) with
  configurable `{ before?, token, after?, joiner? }` formatting.
- Every pattern in the frame is unique (set semantics). `Contribute` takes the
  set union in arrival order; `Correct` replaces the set; `Retract` removes a
  named pattern (or clears `valency` when omitted).
- Under a language's 🪞 reflexive marker policy
  ([ADR 0052](./0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md)),
  every pattern stored on a 🪞 Reading carries its `Reflexive` complement.

Valency never creates a Lemma, and only the Emoji Description splits Readings
([ADR 0031](./0031-resolve-readings-through-the-emoji-description-alone.md)).
Fixed parts (a separable prefix, a subject expletive, a Locution's fixed
words) are never complements. Valency sits on the Reading because government
varies by sense, and it is Knowledge, not a Semantic Relation. The
preposition stores nothing: its governors are projected across all patterns
in the Reading's `valency`, following ADR 0012's rule that only direct claims
are stored.

**Per-language complement vocabularies.**

The pattern skeleton is universal; each language defines its own complement
vocabulary and chooses per `language/Family/Kind` route which complement kinds
it allows. No complement names its referent
([ADR 0057](./0057-name-a-valency-complement-by-its-case-never-its-referent.md)):

- **German:** E-VALBU complement kinds (`Case`, `Preposition`, `Adverbial`,
  `Predicative`, `Clause`, `Reflexive`) and route allowances live in
  [de/ADR-0009](./de/0009-define-german-valency-complements-adp-case-table-and-reflexive-rules.md).
- **Hebrew:** marks `Subject`, `DirectObject` and caseless `Preposition`
  (`סמך על`).
- **English:** marks `Subject`, `DirectObject`, `IndirectObject`, caseless
  `Preposition` (`depend on`) and caseless `Reflexive` (`pride oneself on`,
  `be beside oneself`).

**Click-by-click accumulation and per-Visitor projection.**

Valency accumulates gradually from encountered sentences, mirroring translation
accumulation
([ADR 0047](./0047-accumulate-a-readings-translations-click-by-click.md)):

1. On a **New** Reading, `knowledge.produce` extracts only the single concrete
   pattern `<TARGET>` realizes in that creating sentence, anchored to
   `attestation.valencyEvidence`, and records it on both the Reading's
   `valency` and the creating Attestation's `realizedValencyPattern`.
2. On a **reused**, authored, or Citation-created Reading (which starts
   without `valency` until first encountered in a Scroll;
   [ADR 0050](./0050-break-a-reading-down-into-its-constituents.md)), post-click
   `knowledge.accumulateValency` runs asynchronously after the click commits:
   `jev` judges whether one of the Reading's stored patterns matches what this
   sentence realizes; only after `NoMatch` (or when no patterns are stored yet)
   does Luna extract the concrete pattern without seeing stored patterns. Any
   genuinely new pattern is contributed to the Reading, and the matched or
   extracted pattern is recorded on this Attestation's
   `realizedValencyPattern`.
3. When loading a Reading Note for a Visitor, `tf-demo` projects the distinct
   `realizedValencyPattern`s across that Visitor's own encounters of the
   Reading (falling back to the Reading's shared `valency` when none are
   recorded on their Attestations yet). A Visitor never sees unencountered
   patterns discovered by another Visitor.

**An occurrence on the click path.**

The click-path Attestation keeps `valencyEvidence` lean — recording only
member-backed governed `Preposition`s, lexical `Reflexive`s, and (in cased
languages) ADP `realizedCase`. Non-member arguments stay off the click path
and are extracted asynchronously post-click. A governed preposition stays an
Attestation member so clicking it routes to its governor, while
`normalizedSurface` omits governed prepositions and lexical reflexives.

**Rendering.**

Reading Headings and Surface Card Tails stay clean and uncrowded; discovered
Valency Patterns render as a bulleted list inside the Reading's dedicated
**Valency Block** (folded behind `Show N more` after 4 patterns), formatted
by each language's presenter and showing only patterns that carry at least
one governed complement or lexical reflexive. Bare intransitive subject-only
patterns render nothing, so intransitive verbs and complementless
nouns/adjectives show no Valency Block until a governed complement is met.

## Consequences

- [ADR 0029](./0029-keep-preposition-government-out-of-lemma-identity.md)
  keeps government out of Lemma identity; this ADR accumulates concrete
  realized patterns on the Reading, records each occurrence's pattern on its
  Attestation post-click, and keeps click-path `valencyEvidence` lean.
- A preposition's `governedBy` view projects from every `Preposition`
  complement across all stored patterns.
- Every governor Kind takes its governed preposition as an Attestation member,
  while `normalizedSurface` omits it.
- In languages whose adpositions govern grammatical case, `dumcorpus`'s
  authored ADP Case Table validates governed prepositions and renders the
  ADP's Valency Block
  ([ADR 0053](./0053-list-each-adpositions-cases-in-an-authored-adp-case-table.md)).
