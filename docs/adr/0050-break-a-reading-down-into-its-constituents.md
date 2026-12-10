---
status: accepted
---

# Break a Reading down into its constituents

A resolved unit lets the learner drill down to its parts from its Note
([ADR 0041](./0041-judge-dumling-fields-by-the-learner-and-by-classification.md)).
Dictionaries show two analyses for this, and the model copies both:

- The immediate parts a word or phraseme is built from, one level down
  (immediate-constituent analysis, словообразовательный разбор): compounds,
  derivations, particle/phrasal verbs and phraseme words.
- Every morpheme, flat, as school morphemic analysis shows it (разбор по
  составу).

A Reading stores them as one Reading Knowledge aspect, `breakdown: {
constituents, morphemes }`. `breakdown.constituents` holds the Constituents,
decided here. `breakdown.morphemes` holds the Morphemic Breakdown, decided in
[ADR 0051](./0051-copy-school-morphemic-analysis-into-a-readings-morphemes.md).
A formation whose letters can't be cut into pieces has a Source instead of
Constituents (below), a Knowledge aspect of its own outside `breakdown`.

**The Reading owns every Breakdown.** Knowledge belongs to one exact Reading
([ADR 0002](./0002-lemma-is-grammatical-identity-and-reading-is-semantic-identity.md)),
and a split can depend on the sense (`unlockable` 🔑 is `unlock + -able`, 🔓🚫
is `un- + lockable`; `Wachstube` 💂 is `Wach + stube`, 🕯️ is `Wachs + tube`).
A Locution's or Saying's Constituents belong to its Reading too. A spelling
Variant has no Breakdown of its own and shows its Canonical Form's
(`ice-cream` shows `ice cream`'s).

**A piece is shown letters and a link.** Each piece pairs the letters it
shows with its target. The target is a Unit Shadow while the part is pending
and a Lemma once resolved, never a Reading. It resolves as a Pending Semantic
Relation does
([ADR 0011](./0011-use-reading-owned-lemma-targeted-semantic-relations.md)),
and the Shadow Note shows it until then. Sense lives in the owning Reading's
split, not in the target, and Morpheme pieces link the same way.

- The shown letters spell the Canonical Form or cited wording back, compared
  case-insensitively with language-appropriate letter tolerances (diacritics,
  stem truncation, Hebrew final-letter forms, digits for numerals, and
  inflected Surfaces inside phrasemes or construct states). Hyphens, ellipses,
  gershayim, spaces, punctuation and placeholders are unlinked filler
  segments.
- A Breakdown describes the Canonical Form or cited wording, never an
  occurrence's alignment.
- A piece stores no Surface and no Reading. Compound headedness lives once on
  `breakdown` as optional `headPieceIndex?: number | null` indexing linked
  lexical constituents only (skipping interfixes and unlinked endings, `null`
  for suffix derivations, parasynthetics, dvandvas, exocentrics, and idiomatic
  verbal compounds, with a deterministic rightmost-lexical-constituent default
  in German and Finnish). Formations and Hub-Spoke Lenses use `headPieceIndex`
  to group *"As head"* vs *"As modifier"* and never to filter entries out
  ([ADR 0059](./0059-enrich-knowledge-relations-and-structural-lenses.md)). A
  click on a word inside a saying's wording already resolves through the click
  path
  ([Dumgen ADR 0007](../../battery/dumgen/docs/adr/0007-segment-text-into-biggest-units-and-break-multiword-lemmas-down-apart.md)).
- Separators (`|`, `+`) and grouping are display only. Fused words display as
  in running text with each component linked to its target.

**Constituents are a word's immediate parts.** Every word built from a word
plus pieces has them: compounds, affixal derivations and particle/phrasal
verbs alike (`give + up`, `Kohle + Kraftwerk`). A part is a word where one
exists, else a Morpheme (a formant, Interfix, or cranberry Root so the
morphemes walk stays unbroken, ADR 0051). Each Note shows one level, and a
part's own Constituents are one click away. A word with no word inside
(`receive`, `spannen`) has none. The rule is structural for every part of
speech, and links follow form, not meaning; opaque formations get
Constituents with no opacity mark.

Each language defines its dictionary and splitting rules: for German, see
[de/ADR-0006](./de/0006-split-a-german-word-as-its-dictionary-does.md) and
[de/ADR-0010](./de/0010-classify-german-phrasemes-fusions-and-constituents.md).
English phrasal verbs (`give up` = `give + up`) link their movable particle
to its ADV Lexeme, backed by an English particle list in `dumcorpus`, with no
`Particle` Morpheme Kind.

**Satellites come from model data.** A Lexeme's lexical reflexive, governed
preposition, article and auxiliary are read from model data (ADR 0041) and
are never Constituents; a reflexive is in no Canonical Form
([ADR 0052](./0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md)).

**A phraseme's Constituents are its words**, each linked to its own Lexeme,
with no nested Locution chunks: no line between a nested phrase and a plain
run of words can be drawn reliably. Inflected words link to their Lemma, an
article groups with its Head
([ADR 0040](./0040-make-the-article-a-satellite-of-its-phrase-head.md)), and
fused words split by component. Placeholders are never parts; negation is a
part; lexical reflexives stay out of Locution wordings (while Sayings keep
their wording intact, grouping a lexical reflexive with its verb so both
pieces link to the verb's Lemma and leaving a free reflexive as its own PRON
part); optional words in the Canonical Form are parts.

**A Source names an unsegmentable formation's base.** It points one step
back at the immediate base:

- conversion (`Lauf` ← `laufen`)
- participial adjective (`gesungen` ← `singen`)
- acronym (`Kita` ← `Kindertagesstätte`)
- clipping (`Uni` ← `Universität`)

A Source has one target (a Lemma once stored, or a Unit Shadow while pending)
and records the formation structurally, not by transparency. A blend takes
Constituents instead, and an affixal derivation has no Source because its
base is already a Constituent.

**Participle Meaning and Lemma-Note inverse.** When an ADJ Reading's Source
is its verb Lemma, `source` also records its **Participle Meaning**,
`Verbal` or `Drifted`, judged per Reading: a `Verbal` participle keeps the
verb's meaning, while a `Drifted` Reading keeps its link ("historically the
participle of") and produces no inverse. A host never creates a Reading for a
missing source verb from the adjective's sentence; until the verb Lemma is
stored, the Source points at its Unit Shadow. The verb stores nothing: its
list of participial adjectives is a Dumrel projection (`participialAdjective`)
from the verb's **Lemma** to each `Verbal` ADJ Reading, shown on the verb's
Lemma Note rather than on any Reading (so ADR 0011's Reading-inverse rule
does not apply). For German participle boundaries and DWDS word class, see
[de/ADR-0003](./de/0003-make-adjectival-german-participles-adj-linked-to-their-verb.md).

**Producing Source vs Breakdown.** Knowledge Production produces every Source
on a single-word NOUN, VERB or ADJ Reading: `jev` judges the formation type
(participle on ADJ only, conversion, clipping, acronym, or none), Luna writes
the base, code checks its letters by type, and `jev` confirms (choosing a
conversion's direction). A Reading with a Source — or a failed/Unresolved
clipping or acronym `source` — keeps no segmenter Breakdown, whereas a failed
conversion counts as `none` and falls through to the segmenters; the host may
run `segment.inConstituents` / `segment.inMorphemes` in parallel with `source`
and drop their output when `source` holds (ADR 0051). A cycle where the base's
stored Source already points back at the word is rejected (first stored
direction wins).

**Formations list the words built on a word.** A word's Note computes
Formations from incoming Constituent links (grouped by the Kind of the other
piece) without storing back-pointers; Shadow Notes carry them until
resolution.

**Who produces them.** `segment.inConstituents` produces Constituents once
per Reading with no Source (Dumgen ADR 0007); Knowledge Production produces
`source`; authored closed-class members carry authored Breakdowns
([ADR 0021](./0021-close-routes-in-dumgen-and-author-closed-class-inventories-in-dumcorpus.md)).
A Breakdown Record in `dumcorpus` is gold for one Reading's `breakdown` or
`source`. No decision excludes Hebrew: construct chains split by parts
(`[בית ספר] + תיכון`), and Semitic root-and-pattern authoring belongs to the
Hebrew owner ([#1246](https://github.com/clockblocker/texteater/issues/1246)).

## Considered Options

- Lemma-owned Breakdowns or Reading-targeted parts. Rejected: splits depend
  on sense, while linking to Lemmas avoids inventing compound-only Readings.
- Stored trees of parts or per-occurrence Breakdowns. Rejected: duplicates
  and contradicts each part's own Breakdown.
- Nested Locution runs inside a phraseme's Constituents. Rejected: no
  reliable boundary between a nested Locution and a plain run of words.
- An opacity mark or a `Particle` Morpheme Kind for English phrasal verbs.
  Rejected: opacity is graded and English particles are separate movable
  Lexemes.
- `segment.inConstituents` producing Sources. Rejected: code cannot recover
  the base of clippings, acronyms or strong conversions, and would duplicate
  the participle Source producer.

## Consequences

- Amends ADR 0006, ADR 0039 and ADR 0041; replaces `morphologicalTree` and
  `participleSource` with `breakdown` and `source`.
- `dumcorpus` holds each language's formation policy (ADR 0051) and
  language-specific word-splitting tables (e.g. German's closed particle list
  and Interfix set in [de/ADR-0006](./de/0006-split-a-german-word-as-its-dictionary-does.md)).
