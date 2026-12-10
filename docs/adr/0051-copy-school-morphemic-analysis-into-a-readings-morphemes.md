---
status: accepted
---

# Copy school morphemic analysis into a Reading's morphemes

A Reading's Morphemic Breakdown, `breakdown.morphemes`
([ADR 0050](./0050-break-a-reading-down-into-its-constituents.md)), lists
every morpheme of a word, flat, exactly as school morphemic analysis does
(разбор по составу, Wortbausteine): `ent · spann · ung · ∅`, `при · меч · а ·
тель · н · ость`. Every single-word Lexeme has one (`Haus` = `haus · ∅`).
A reflexive Reading is no exception, since no Canonical Form holds a
reflexive: `erinnern` = `er · inner · n`
([ADR 0052](./0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md)).
Morpheme Lemmas and phrasemes have none. Its pieces are shown letters and
links, as in the Constituents: each links to a Morpheme's Unit Shadow or
Lemma, never a Reading.

**The school label is the Morpheme's Kind.** A piece is a Prefix, Root,
Suffix, Suffixoid, Postfix, Interfix, Ending, or Transfix, and the label is
the Kind of the Morpheme Lemma it links to, so no role is stored. A confix is
a Prefix or a Suffix by its position (`Bio · logie`); there is no Confix Kind.
When non-linear morphemes merge over one continuous surface span (a Semitic
`Root × Transfix` stem such as Hebrew `ספר` in `ספרייה`, a templatic compound
such as `מדרחוב`, a circumfix, or an infix), a piece carries required
`letters: string` with a 1-level `parts: [LinkTarget, LinkTarget, ...]` tuple
instead of a single `target`, keeping the flat array and universal
`concat(letters) === canonicalForm` invariant intact.

**Per-language morphology policy and `Source` walk guard.** Script-safe
folding, root/allomorph matchers, POS-scoped citation endings, postfix ordering
(`allowPostfixAfterEnding`, e.g. Russian `-ся` after `-ть`),
`coreFeatureHomographPolicy` (`guarded-homographs` for German/Dutch,
`never-auto-bind-unpointed-lexemes` for Hebrew/Arabic, `safe-unless-multi-lemma`
for other routes), and `rootFamilyModel` (`concatenative`, `binyan-mishkal`,
`arabic-form-table`, `kanji-compound`) live in each language's
`MorphologyPolicy` rather than global Latin/NFD heuristics. Russian never
strips fused `-чь` as an Ending, and Japanese never splits godan final kana as
an Ending. Walking through `Source` never inherits a `Transfix` (so a Semitic
participial adjective `כתוב` ← `כתב` never inherits the verb's `פָּעַל`
pattern).

**The Ending is shown in the model and pack-gated in presentation.** The
Morphemic Breakdown records the Canonical Form's ending as an Ending piece, a
zero ending included, which is a piece with no letters: `ent · spann · en`,
`haus · ∅`. The Constituents never hold an inflectional piece and show the
citation ending as unlinked filler
([de/ADR-0006](./de/0006-split-a-german-word-as-its-dictionary-does.md)).
An indeclinable word has no Ending piece, not even ∅, since a
zero ending marks an empty slot in a paradigm and such a word has none:
`obwohl`, `und`, `miteinander` = `mit · ein · ander`. A verb's `n` after
-el or -er is a Surface of the Ending `-en`, not a Lemma of its own:
`läch · el · n`. Presentation adapters control whether the zero ending `∅` is
drawn visibly (`showZeroEnding`: `true` for Russian where zero endings teach
declinability; `false` for German, Dutch, Finnish, Japanese, Arabic, and
Hebrew, which draw enclosing marks only on overt endings).

**Two-tier Morpheme lifecycle: Authored Structural Morphemes vs. Open-Class Roots.**
All 11 Morpheme Kinds divide cleanly into two tiers so no Morpheme is ever
trapped as a dead-end locked Shadow:

- **Tier A — Authored Structural Morphemes** (`Prefix`, `Suffix`, `Suffixoid`,
  `Postfix`, `Interfix`, `Ending`, `Transfix`, `Circumfix`, `Infix`,
  `Duplifix`): closed language inventories owned by `dumcorpus`
  (`morphemeCatalog`, synced via `AuthoredCatalogPort` under exact
  `(language, kind, canonicalForm)` keys preserving case, hyphens, and Semitic
  diacritics via NFC-normalized `canonicalFormKey`). They carry multi-sense L1
  pedagogy (`gloss`, `senses[]`, `allomorphs[]`, `separability`, compound
  `parts[]`, `seeGuideId`, `showFormations`), resolve at `$0` from Day 1
  (including read-time synthesized Endings such as `∅` and `-en`), and open a
  unified Morpheme Hub (`HubSpokeLens`, with `showFormations: false` on
  `Ending`) without materializing fake `lemmas` or `readings` rows.
- **Tier B — Open-Class `Root` Morphemes (`Morpheme/Root`):** keep Dumling's
  full `Lemma` + `Reading` + allomorph `Surface` model (`Gäst` of `Gast`,
  `sung` of `sing`, `меч` of `мет`), because bound roots (`gess`, `inner`,
  `ceive`, `деж`), cranberry roots (`Him` in `Himbeere`), Semitic consonantal
  roots (`כ-ת-ב`, `ك-ت-ب`), and bound Sino-Japanese kanji roots are open-ended.
  Clicking any `Root` opens its unified Root Hub immediately at `$0` (using the
  language's `rootFamilyModel` to surface bare simplex Base Lexemes and bounded
  multi-hop families, or Binyan/Mishkal/Form groupings), and an explicit
  learner-initiated **`resolve.morphemeRoot`** action materializes its
  permanent `Morpheme/Root` `Lemma` + `Reading` (with `jev` Reuse-vs-New for
  homograph roots) on demand with zero eager cascade.

**`segment.inMorphemes` splits only bottom words.** A bottom word has no
word inside it: `spannen` = `spann · en`. The host knows one as a word with
no Source that `segment.inConstituents` finds no Constituents for (ADR
0050). The segmenter splits off only
affixes from the language's closed affix inventory in dumcorpus, and the
remainder is the Root, with a Root Lemma of its own when it is bound:
`ver · gess · en`, `be · ginn · en`, `re · ceive`, and `er · inner · n` for
`erinnern`, whose base `innern` died out. An affix split needs two
things: the affix is on the language's closed affix list, and the language's
dictionary split test confirms it (for German's DWDS/en.wiktionary test and
adverbial `-s` ruling, see
[de/ADR-0006](./de/0006-split-a-german-word-as-its-dictionary-does.md)). A
fossilized prefix the test doesn't confirm stays inside the Root, so `Geselle`
= `gesell · e`.

**Every other word's morphemes come by propagation.** Code walks up the
Constituents chain. Each step keeps the morphemes it inherits under that
part's shown letters and adds its own formant pieces and its own Ending:

- `spannen` = `spann · en`; `entspannen` = `ent · spann · en`; `Entspannung`
  = `ent · spann · ung · ∅`.
- `Gästehaus` = `[[Gast|Gäst]] + [[-e-|e]] + [[Haus|haus]]` gives `Gäst`
  (the Root `Gast`) · `e` (Interfix) · `haus` (Root) · ∅.
- `Gesellschaft` = `[[Geselle|Gesell]] + [[-schaft|schaft]]` gives `gesell ·
  schaft · ∅`, and `bekommen` = `be- + kommen` gives `be · komm · en`.

A word with a Source instead of Constituents propagates through its Source:
`Lauf` inherits `lauf` from `laufen` and adds its own ∅, and `gesungen`
inherits the Root `sing` through its Surface `sung`. Computing is preferred
over storing copies; the implementation makes the final choice.

A link names a Lemma, never a Reading (ADR 0050), so the walk reads every
stored Reading of a part's Lemma that has a Breakdown or a Source. When
their walked morphemes agree, the part shows them. When they differ, it
shows as one unsplit chunk, as a pending part does, and is never guessed
by storage order. Most Readings of one Lemma share their morphemes, since
morphemes follow form, but `Wachstube` 💂 is `wach · stub · e` and 🕯️
`wachs · tub · e`. The judges agreed on this on
[#1241](https://github.com/clockblocker/texteater/issues/1241#issuecomment-6361530506).

The mechanism is the same for every language. What differs is a
per-language policy in dumcorpus, an inventory or a Rule, that says which
formation steps count as constituent steps; Russian, for one, must decide
whether an aspect pair does.

**A pending part shows as one chunk until resolved.** When the walk reaches a
part that is still a pending Shadow (or an unbound homograph-risk Shadow), the
walk keeps that part's shown letters unsplit, and the chunk fills in reactively
once the part's Lemma is stored and broken down — whether met later in a Scroll
or explicitly resolved via Citation Lookup (ADR 0050). Nothing is generated
automatically in a cascade for parts the learner hasn't asked for, and
`segment.inMorphemes` never runs on a word that isn't a bottom word, so each
view has one source.

## Considered Options

- Store the Constituents only and get the morphemes by recursing through
  them to the leaves. Rejected: recursion overshoots on truncated parts
  (`дост` from `достойный`) and on stem alternation (`меч`/`мет`), and needs
  gold for the whole chain. Bottom words get their own split, and
  propagation keeps inherited morphemes under each part's shown letters.
- Generating unmet parts in a cascade. Rejected: extra generations, and it
  fills the dictionary with words the learner hasn't met.
- `segment.inMorphemes` as a fallback on a word that isn't a bottom word.
  Rejected: one view would have two sources that can later contradict each
  other.
- One Morpheme Lemma per allomorph. Rejected: the learner meets one suffix
  in `-heit`, `-keit` and `-igkeit`.
- A Confix Kind. Rejected: school analysis labels a confix by position.
- A Root Reading borrowed from a bottom word. Rejected: bound roots have no
  word.
- Recurrence of the remainder, or prefixal behaviour such as no ge- in the
  participle, as the affix test. Rejected: the dictionary test gives the
  same results on every example, and the Breakdowns already copy DWDS and
  en.wiktionary everywhere else.
- An unlinked cranberry piece in the morphemes. Rejected: a Root with a
  Reading carries what a dictionary says about it, and its Note lists its
  word.

## Consequences

- Dumling gains an Ending Morpheme Kind, which each language picks where it
  applies. A zero ending's Lemma needs a written Canonical Form, because a
  Canonical Form can't be empty. Its name is `∅` (the user, 2026-10-24),
  held in one constant (`zeroEndingCanonicalForm`).
- dumcorpus gains each built language's closed affix inventory and its
  constituent-step policy.
