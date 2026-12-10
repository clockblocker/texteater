# Dumcorpus

Dumcorpus connects the Dumling model to real language: it owns the gold
Dumgen is scored against, the classification Rules ([ADR 0037]) and the
Authored Inventories ([ADR 0021]). Each entry links the ADRs that hold the
term's precise definition, edge cases and examples, and each language's
classification terms have a section of their own. The
[Emoji Description conventions] say how Reading gold is written.

## Language

**Authored Inventory**:
A language's closed-class units, authored instead of generated, each Reading
with its reviewed Knowledge. They are model content, not gold. Dumgen calls
the members on a Closed Route its Fixed Catalog, and those on an Open Route a
Fixed Population. See [ADR 0021], [ADR 0041] and [ADR 0046].
_Avoid_: Authored Content, closed set, catalog member

**Authored Guide**:
A pre-made, L1-localized learner explanation in `dumcorpus/guides` for a
recurring non-obvious grammatical or pragmatic trap, a Linkable Concept Guide,
or a Category Hub in the Grammar Reference Graph. Decoupled from Reading
Knowledge (Dumrel) and Definition Texts (Web), matched proactively via
serializable trigger keys and predicates when anchored or reached passively
through Grammar Chips and reference navigation, and synced into host storage
via `AuthoredCatalogPort`. See [ADR 0058] and [ADR 0060].
_Avoid_: Grammar Essay, Explainer, Definition

**Grammar Reference Graph**:
The interlinked `Surface -> Feature -> Category` taxonomy layered onto
`AuthoredGuide` via orthogonal `taxonomy` metadata, script-safe
`ReferenceTable` diff tables, and pure `resolveGrammarConcepts` projection.
See [ADR 0060].
_Avoid_: Grammar Book, Wiki, Separate Reference Catalog

**Reference Table**:
A script-safe, build-compiled diff table on localized `AuthoredGuide` copy
(`ReferenceTable`) that dims unmarked baseline cells so morphological or
syntactic changes stand out, with at most five columns and no `rowSpan`. See
[ADR 0060].
_Avoid_: Paradigm Grid, HTML Table

**Usage Tip**:
An optional one-line L1 pragmatic hint (at most 140 characters, complete
across supported L1s when present) co-located on an Authored Inventory
member (`AuthoredMember.usageTip`), optionally linking an Authored Guide via
`seeGuideId`. Excluded from Dumrel's Knowledge Policy and superseded when an
Authored Guide matches the same encounter. See [ADR 0058] and [ADR 0021].
_Avoid_: Gloss, Definition, Usage Note

**Functional Facets**:
Prose-free typed non-identity enum coordinates co-located on Authored Inventory
members and Open-Route Fixed Populations (discourse relation, clause order,
modal-particle attitude, pro-form series, counter domain) that power Structural
Lenses and filters without splitting Lemma identity. All L1 prose remains in
Usage Tips and Authored Guides. See [ADR 0059], [ADR 0058] and [ADR 0021].
_Avoid_: constructionTags, syntactic Core Feature

**Morpheme Catalog**:
Curated L1 glosses for high-frequency affixes, roots and templates in
`dumcorpus`, synced into host storage so Root and Affix Hub Lenses carry
concise explanations without generating open-world Morpheme Readings. See
[ADR 0059].

**Grammatical Navigation**:
Selection of an Authored Inventory's reviewed members by preserving fixed
Core Features and varying explicitly named coordinates. See [ADR 0019].

**ADP Case Table**:
A language's closed, authored list of its adpositions with the cases each
takes. See [ADR 0053] and [ADR 0041].
_Avoid_: governed case, an ADP `governedCase` feature, case government
feature

**Grundform**:
A Surface's realization of its Lemma's canonical grammatical form, assessed
by each language's citation conventions and never stored. See
[Dumcorpus ADR 0001].
_Avoid_: Surface Kind, stored Citation/Inflection discriminator

**Inflection Pack**:
A language's table knowledge in `dumcorpus/inflection`: its Table Schemas
(Dumling) with their core panels, its form type and display, derivation and
labels. It is the only part of a table that knows the language. See
[ADR 0049].
_Avoid_: locale, label table, table rules

**Spec Record**:
One sentence of the golden corpus with its Segments and annotated targets.
See [ADR 0037].
_Avoid_: case, example, gold case, fixture

**Breakdown Record**:
The gold Breakdown or Source (Dumrel) of one Reading: a phraseme's or a
word's Constituents for `segment.inConstituents`, a bottom word's morphemes
for `segment.inMorphemes`, or a Source. Its parts have no Surface or Reading.
See [ADR 0050], [ADR 0051] and [Dumgen ADR 0007].
_Avoid_: inner layer, component record

**Coverage**:
How much of a Spec Record's sentence its targets and No Target entries
annotate: Full or Partial. It is not an Attestation's Realization Coverage
(Dumling). See [ADR 0037].
_Avoid_: completeness

**Knowledge Coverage**:
Which Reading Knowledge aspects of a target, and which Variation Dimensions
of its Lemma Paradigm (Dumrel), a person has reviewed, each Authored or
reviewed and empty; one left out is unreviewed. See [Dumcorpus ADR 0002].
_Avoid_: Coverage (a Segmentation's), completeness

**No Target**:
ResolvableText Segments with no defensible route, recorded with a reason.
It is annotation, not a gap. See [ADR 0037].
_Avoid_: Unresolved, skipped Segment

**Rule**:
A classification principle written for people in a few sentences, with the
ADRs it rests on, the routes it applies to and the Spec Records that show it.
See [ADR 0037].
_Avoid_: criterion, judgment, prompt paragraph

**Rule Citation**:
A record's or Dumgen prompt paragraph's reference to a Rule, pinned to the
statement it was last checked against. See [ADR 0037].

**Annotation Layer**:
One of the four parts of a record's annotation that a person reviews in turn:
Segmentation, Attestation, Reading and Knowledge. See [ADR 0037].
_Avoid_: level, tier

**Review Depth**:
The deepest Annotation Layer a person has checked, every layer before it
included. A record with none is a Draft. See [ADR 0037].
_Avoid_: verified, isVerified

**Text Record**:
One raw text as a reader supplies it, with what intake should make of it.
It is Draft or Reviewed as a whole and has no Review Depth. See [ADR 0037].
_Avoid_: intake item, intake case

**Imported Case**:
A Dumgen case a Spec Record or Text Record keeps verbatim until it is
reshaped into the record's own fields. See [ADR 0037].
_Avoid_: migrated case, fixture

**Worklist**:
The records that need work before they can be reviewed. See [ADR 0037].
_Avoid_: backlog, review queue

**Provenance**:
Where a Spec Record's sentence comes from: Authored for the corpus, or Quoted
from a work. See [ADR 0037].
_Avoid_: source, which names the ADRs and Rules a record cites

### German classifications

**Base-Order Form**:
What a German Surface stores: its Lemma's fixed words, inflected, in the
Canonical Form's order, with the verbal complex last (`mit zu tun hatte`).
Word-order variants share it, and inflection alone turns it into the
Canonical Form. The slotted line (`jD mit jM zu tun hatte`) is a projection
of it and the Reading's Valency Frame. See [de/ADR-0007].
_Avoid_: sentence order, slotted Surface, for what is stored

**Modal Verb**:
A modal such as `können`: a VERB Lexeme, never AUX. See [de/ADR-0002].
_Avoid_: Modal auxiliary, modal AUX

**Auxiliary**:
A verb serving another verb's grammatical composition. An AUX Lexeme is one
such use with its own Reading, authored in an Authored Inventory. See
[de/ADR-0002] and [ADR 0021].
_Avoid_: lone auxiliary, copula AUX, per-form AUX Lemma

**Verbal Participle**:
A participle in a perfect or a passive, which joins its auxiliary in one VERB
target. See [de/ADR-0003].
_Avoid_: state passive, as a verbal construction

**Participial Adjective**:
A participle used as an adjective: an ADJ Lexeme whose Reading names its verb
as Source (Dumrel). See [de/ADR-0003].
_Avoid_: productive participle and lexicalized participle, as a Kind contrast

**Lexical Reflexive**:
A `sich` that no other noun phrase can replace in its sense: inherent
(`sich schämen`), reciprocal-inherent (`sich zanken`) or the modal-passive
`sich lassen`. It may be the object of a fixed preposition (`außer sich
sein`, `zu sich kommen`). It is a member of its verb's or Locution's target
and fills the Reading's Reflexive Slot (Dumrel), never the Canonical Form. Its
Attestation's evidence names the case where the form (`mich`, `mir`) or the
fixed preposition shows it, and may leave it out after `sich`, `uns` or
`euch`. See [ADR 0052] and [de/ADR-0009].
_Avoid_: reflexive verb, for a Lemma of its own; inherent reflexive, for all
three

**Free `sich`**:
A reflexive that another noun phrase can replace in the same sense (*er
wäscht sich*), a unit of its own rather than a member of its verb. It fills
an ordinary Acc or Dat Slot. See [de/ADR-0005] and [de/ADR-0009].
_Avoid_: Reciprocal `sich`, `pronType=Rcp` `sich`

**Standalone `einander`**:
The invariant reciprocal pronoun `einander`: one Lemma, with case unmarked.
See [de/ADR-0005].
_Avoid_: Case-specific `einander`

**Fixed Pronominal Adverb**:
A pronominal adverb (`damit`, `darauf`, `wovon`) that realizes a Locution's
fixed preposition: one member of the Locution, whose Surface takes the
preposition (`hatte es damit zu tun` is `mit zu tun hatte`). A pronominal
adverb that only stands for a governed slot is an ADV unit of its own. See
[de/ADR-0008] and [de/ADR-0007].
_Avoid_: split pronominal adverb, for this one-member use

**Reciprocal Pronominal Adverb**:
An ADV Lexeme whose whole form joins a preposition to `einander`. See
[de/ADR-0008].
_Avoid_: `preposition + einander` PRON, reciprocal PRON compound

**Plural Pattern**:
How a German noun forms its plural from its singular. It is derived from
each plural form in a NOUN Lemma's Paradigm (Dumrel), never stored, and never
splits a Lemma. See [de/ADR-0004].
_Avoid_: plural class, declension class

**Conjugation Class**:
How a German verb forms its Präteritum: Strong, Weak or Mixed. It is derived
from each Präteritum form in a VERB Lemma's Paradigm (Dumrel), never stored,
and never splits a Lemma. See [de/ADR-0004].
_Avoid_: verb type, irregular verb, Verbklasse

**Principal Parts**:
The forms of a German verb a host can't rebuild from its infinitive or its
Conjugation Class: its Präteritum, Präsens singular, Partizip II and
Konjunktiv II. They are the Variation Dimensions (Dumrel) of a German VERB
Lemma's Paradigm, each form cited as a dictionary cites it, and a host
renders them. See [de/ADR-0004] and [ADR 0048].
_Avoid_: irregular forms, conjugation table

**Stand-in**:
The adverb that names a German Adverbial complement in a Valency Frame
(Dumling), as E-VALBU substitutes it. See [ADR 0034] and [de/ADR-0009].
_Avoid_: meaning (that belongs to the Reading), Kadv subclass

**Predicative**:
A German complement that describes its subject or object. See [ADR 0034] and
[de/ADR-0009].
_Avoid_: prepositional object, for the `für` or `als` phrase

**Correlate**:
The word that anticipates a German Clause complement, derived from its Slot:
`da(r)-` with the Slot's Preposition, else `es`, `dem` or `dessen` for its
Case. It is a unit of its own. See [ADR 0034] and [de/ADR-0009].
_Avoid_: expletive `es` (an expletive fills no Slot), placeholder

[ADR 0019]: ../../docs/adr/0019-select-grammatical-alternatives-from-reviewed-members.md
[ADR 0021]: ../../docs/adr/0021-close-routes-in-dumgen-and-author-closed-class-inventories-in-dumcorpus.md
[ADR 0034]: ../../docs/adr/0034-store-valency-as-e-valbu-frames-on-the-reading.md
[ADR 0037]: ../../docs/adr/0037-make-dumcorpus-own-the-golden-corpus-and-classification-rules.md
[ADR 0041]: ../../docs/adr/0041-judge-dumling-fields-by-the-learner-and-by-classification.md
[ADR 0046]: ../../docs/adr/0046-generate-a-syncretism-for-each-form-only-its-referent-resolves.md
[ADR 0048]: ../../docs/adr/0048-keep-paradigm-variants-on-the-lemma-and-license-them-per-reading.md
[ADR 0049]: ../../docs/adr/0049-tabulate-a-lemmas-forms-as-projections.md
[ADR 0050]: ../../docs/adr/0050-break-a-reading-down-into-its-constituents.md
[ADR 0051]: ../../docs/adr/0051-copy-school-morphemic-analysis-into-a-readings-morphemes.md
[ADR 0052]: ../../docs/adr/0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md
[ADR 0053]: ../../docs/adr/0053-list-each-adpositions-cases-in-an-authored-adp-case-table.md
[ADR 0058]: ../../docs/adr/0058-author-pre-made-learner-guides-and-closed-class-usage-tips.md
[ADR 0059]: ../../docs/adr/0059-enrich-knowledge-relations-and-structural-lenses.md
[ADR 0060]: ../../docs/adr/0060-build-interlinked-grammar-reference-graph.md
[de/ADR-0002]: ../../docs/adr/de/0002-treat-german-modals-as-verbs-and-confine-aux-to-grammar-readings.md
[de/ADR-0003]: ../../docs/adr/de/0003-make-adjectival-german-participles-adj-linked-to-their-verb.md
[de/ADR-0004]: ../../docs/adr/de/0004-store-german-plurals-and-principal-parts-as-forms-never-patterns.md
[de/ADR-0005]: ../../docs/adr/de/0005-identify-german-pronouns-by-pillar-stem-and-referent.md
[de/ADR-0007]: ../../docs/adr/de/0007-store-a-german-surface-in-base-order-and-project-its-slots.md
[de/ADR-0008]: ../../docs/adr/de/0008-author-german-closed-class-inventories-and-route-choices.md
[de/ADR-0009]: ../../docs/adr/de/0009-define-german-valency-complements-adp-case-table-and-reflexive-rules.md
[Dumcorpus ADR 0001]: ./docs/adr/0001-assess-grundform-with-language-owned-rules.md
[Dumcorpus ADR 0002]: ./docs/adr/0002-count-a-knowledge-aspect-left-out-of-coverage-as-unreviewed.md
[Dumgen ADR 0007]: ../dumgen/docs/adr/0007-segment-text-into-biggest-units-and-break-multiword-lemmas-down-apart.md
[Emoji Description conventions]: ./docs/reference/emoji-description-conventions.md
