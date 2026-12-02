---
status: accepted
---

# Choose Core Features per route for the learner

A Lemma's grammatical identity is its language, Canonical Form, Family, Kind
and Core Features ([ADR 0002](./0002-lemma-is-grammatical-identity-and-reading-is-semantic-identity.md)).
Being Core is not a property of a feature. Each route decides, and it decides
by what is best for the learner. A route is `language/Family/Kind`, unique as
a triple, and a Kind name may repeat across Families
([ADR 0039](./0039-split-phrasemes-into-locutions-and-sayings.md)). The
textbook test, constant across the paradigm means lexical, is one input to
the choice, not the rule.

**A language picks from the universal sets.** Dumling's universal sets stay
complete and language-neutral: the Kinds of each Family, Morpheme Kinds among
them, and the Feature Pool's features and values. A language picks from each
set only the members that apply to it and pulls in no set wholesale, so a
language-specific feature such as German `hasSepPrefix` or Hebrew `hebBinyan`
reaches no route of another language. Root-and-pattern morphology is Semitic,
so Hebrew picks `Transfix` and no `Ending`, while ablaut languages do not use
`Transfix`.

**The Feature Pool.** Lemma Core bags and Surface inflectional bags draw from
one catalog, the Feature Pool: Dumling's `UNIVERSAL_FEATURE_SCHEMA`, after
UD, narrowed per language. Each language narrows every feature its routes use
to that language's values, and a route narrows a feature further only where
its Kind uses fewer values. Each route splits the features it uses into Core
and inflectional. Attestation, Reading, Knowledge and the Lemma Paradigm have
vocabularies of their own and never carry a Feature Pool feature or its name.
Their values may coincide with the pool's: an Attestation's `realizedCase`
has its own case enum, and Dumrel has its own literals.

**The placement test.** Within the Feature Pool, the test chooses Core or
inflectional by what is best for the learner. Core tells apart the entity the
learner learns; an inflectional feature describes a reusable form of that
Lemma. A value that is neither leaves the pool and is restated in another
layer's own terms:

- Attestation evidence, if it describes this occurrence;
- the Lemma Paradigm, licensed per Reading, if it is an alternative the
  Lemma's forms take;
- Reading Knowledge, if it is a fact about a sense, a class or a type;
- a dumcorpus Rule or table, if it says which uses the language allows;
- or nothing, and it is dropped.

Each destination holds such values already. Inflection class is derived from
the forms in the Lemma Paradigm, licensed per Reading
([ADR 0048](./0048-keep-paradigm-variants-on-the-lemma-and-license-them-per-reading.md)).
Valency ([ADR 0029](./0029-keep-preposition-government-out-of-lemma-identity.md),
[ADR 0034](./0034-store-valency-as-e-valbu-frames-on-the-reading.md)) and the
Locution and Saying Types ([ADR 0039](./0039-split-phrasemes-into-locutions-and-sayings.md))
are Reading Knowledge. Governed case is a dumcorpus table plus Attestation
evidence ([ADR 0053](./0053-list-each-adpositions-cases-in-an-authored-adp-case-table.md)),
the article an Attestation member plus evidence
([ADR 0040](./0040-make-the-article-a-satellite-of-its-phrase-head.md)), and
`foreign` is dropped
([ADR 0045](./0045-give-foreign-material-a-foreign-family-and-retire-lexeme-x.md)).

One check helps: does a standard learner's dictionary of the language give the
value its own headword, or only a usage line under one headword? A usage line
means the value is not identity. Lexical reflexives follow this check
([ADR 0052](./0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md)).
Cells that only the referent tells apart stay apart, and a generated
Syncretism stands for them when no text settles the referent
([ADR 0046](./0046-generate-a-syncretism-for-each-form-only-its-referent-resolves.md)).

**Pillars and stems.** A closed paradigm is a pillar only when its forms
cannot be derived from another paradigm: a suppletive paradigm or a source
table other words borrow their endings from. Every Paradigm Cell of a pillar
is its own Lemma with one authored Reading and its own Knowledge, and its
Canonical Form is its own spelling. A word whose forms are another paradigm's
endings on its own stem, or a pillar with a prefix, is a stem: one Lemma
whose forms are Surfaces. Open classes keep paradigm-varying features
inflectional.

A pillar fixes its cell coordinates in Core. A stem leaves them null in Core
and marks them on each Surface, and Dumling rejects a coordinate marked in
both. Among Lemmas authored per cell, no two of one pillar share all Core
Features. A Syncretism is not a cell: its list of open features keeps its
identity apart from every cell's, even where its Core equals one (ADR 0046).

**Per-language route choices.** Each language decides its own route schemas
and Core Features under these principles:

- **German:** [de/ADR-0008](./de/0008-author-german-closed-class-inventories-and-route-choices.md)
  and [de/ADR-0005](./de/0005-identify-german-pronouns-by-pillar-stem-and-referent.md)
  (with German paradigm dimensions in [de/ADR-0004](./de/0004-store-german-plurals-and-principal-parts-as-forms-never-patterns.md)).
- **English:** PRON puts case, number, gender and reflexivity in Core (`I`,
  `me`, `my`, `mine`, `myself` are separate Lemmas with no Surface inflection).
  ADV and ADJ record comparability in Core
  ([ADR 0042](./0042-record-comparability-on-adv-and-adj-lemmas.md)).
- **Hebrew:** chooses its own routes and features (including plain-array
  gender sets such as `["Fem", "Masc"]` on NOUN, `hebBinyan`, `hebExistential`
  and `Transfix`).
- **Locutions:** every Locution route borrows the inflection features and
  Grundform rule of the Lexeme route with its Kind (ADR 0039).

**Articles are derived, not chosen.** Where a language authors article pillar
cells, an Article satellite's spelling (read through its Fusion or Shorthand)
and its Head's grammatical coordinates derive the article's DET cell in
`dumcorpus` ([ADR 0040](./0040-make-the-article-a-satellite-of-its-phrase-head.md),
[ADR 0041](./0041-judge-dumling-fields-by-the-learner-and-by-classification.md)).

**Forms of one word are not synonyms.** Cells are reached through grammatical
navigation over Core Features
([ADR 0019](./0019-select-grammatical-alternatives-from-reviewed-members.md)),
never through semantic relation claims. Navigation stays inside the pillar it
starts from; a stem's forms are its own Surfaces. Navigation compares Core
values literally, so every Core value is spelled one way (value sets list two
or more distinct values in catalog order), a cell is reached only when both
ends mark every varied feature (each language decides whether an unmarked
coordinate, such as German plural gender, counts as marked), and navigation
never reaches a Syncretism (ADR 0046).

## Considered Options

- One Lemma per cell for every closed-class word. Rejected: a stem word is
  learned once.
- The pillar test by memorization alone. Rejected: the derivation test above
  gives the same answer for source tables and cleanly separates borrowed-ending
  stems.
- Pulling the universal feature set wholesale into every language. Rejected:
  language-specific features would pollute unrelated routes.
