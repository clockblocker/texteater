---
status: accepted
---

# Enrich Knowledge Relations, Pragmatic Metadata, and Structural Lenses

Learners build mental models of a language by classifying accumulated words
across shared axes — morphological families, valency/government frames,
closed-class functional sets, paired lexical-grammar counterparts, and
confusable semantic fields — rather than clicking through isolated, bare-word
relation lists. Four architectural additions deliver cross-word synthesis across
typologically diverse languages (German, Dutch, English, Hebrew, Arabic,
Russian, Finnish, and Japanese) without corrupting Dumling grammatical identity
or Dumrel's strict synonym closure.

**Sense-safe Reading-targeted relations and the 3-step Shadow Promotion Funnel.**
[ADR 0011](./0011-use-reading-owned-lemma-targeted-semantic-relations.md) lifts
the polysemy closure cliff by allowing Reading Target Mode across all direct
relations and mixed `[Reading | PendingShadow]` lists on one Reading while
keeping `shadows` core-free so Constituent Formations stay intact:

- Optional narrowing metadata (`coreFeaturesFilter`, `displayFormHint`,
  `senseGlossHint`, and `rejectedReadingKeys`) lives on
  `PendingSemanticRelation`, never on `shadows`.
- Reading removal splits into **Merge/Relabel Move** (`Reading A → Reading B`,
  re-targeting incoming Reading-mode claims and deduping self-edges, aligned
  with [ADR 0043](./0043-correct-identity-by-moving-occurrences.md)) and **Pure
  Deletion** (downgrading paired structural claims back to enriched
  `PendingSemanticRelation` records so they self-heal on return).
- Open Tier-2 Pending Shadows never auto-close on `readingCount === 1`,
  preventing cross-sense poisoning on unpointed Semitic, polyphonic Japanese,
  stress-contrasted Russian, and homonymous Finnish/German words. Instead,
  initial edge resolution runs a bounded 3-step funnel compliant with
  [ADR 0023](./0023-keep-model-review-judges-out-of-the-app.md):
  1. **Step 1 ($0 closed-class exact resolution):** Direct exact `ReadingId`
     resolution at $0 applies exclusively to authored Fixed Populations.
     Open-route curated lexical pairs get $0 candidate nomination and still pass
     Steps 2–3 whenever `readingCount > 1`.
  2. **Step 2 ($0 deterministic pre-filter):** Eliminate mismatches via
     `coreFeaturesFilter` (`gender`, `hasSepPrefix`) and a language-pack
     `displayFormCompatible(hint, stored)` hook (never raw `!==`, accounting for
     Arabic omitted diacritics and MSA doublets, Modern Israeli 5-vowel *ktiv
     male/haser* folding, Japanese kana + doublets, and Russian primary stress +
     [ADR 0048](./0048-keep-paradigm-variants-on-the-lemma-and-license-them-per-reading.md)
     doublets).
  3. **Step 3 (batched, demand-capped `jev` promotion):** Verify surviving
     candidates in one batched `jev` call capped at `K = 10` per arrival
     (prioritizing Visitor-encountered sources), supplying candidate `valency`,
     licensed Paradigm Variants, and gloss. Record rejected targets in
     `rejectedReadingKeys` so rejects never re-run. Queries remain pure
     (`QueryCtx` exposes `unpromotedIncomingCount`; the client invokes an
     idempotent `ensureShadowPromotions` mutation for overflow batches).

**Universal paired relations and language-pack structural axes.** Beside the
seven dictionary-listed semantic relations
([Dumrel ADR 0005](../../battery/dumrel/docs/adr/0005-claim-seven-direct-semantic-relations-only-from-a-dictionary-listing.md)),
Dumrel adds three universal lexical-grammar relations — all strictly
`substituteThroughSynonyms: false` and `transitive: false` — plus pack
extensions via `RelationSpec`
([ADR 0012](./0012-store-only-direct-semantic-relation-claims.md)):

- **`converse`** (symmetric): equal-valence role swaps (`kaufen ↔ verkaufen`,
  `貸す ↔ 借りる`, `קנה ↔ מכר`).
- **`causativeOf ↔ baseVerbOf`** (asymmetric; language packs derive UI labels
  from base transitivity, e.g. `他動詞/自動詞` vs `使役/基本` in Japanese):
  same-root valence-raising pairs, including causatives of already-transitive
  bases (`tränken ↔ trinken`, `見せる ↔ 見る`, `поить ↔ пить`,
  `syöttää ↔ syödä`, `عَلَّمَ ↔ عَلِمَ`, `לימד ↔ למד`). Precedence over
  `converse` prevents `repeatedTargetIssue`: same-root valence shifts claim
  `causativeOf`; suppletive/equal-valence swaps claim `converse`.
- **`passiveOf ↔ activeOf`** (asymmetric): lexicalized passive counterparts
  (enabled for Hebrew `PAAL↔NIFAL`/`PIEL↔PUAL`/`HIFIL↔HUFAL`, Russian
  imperfective `-ся` passives, and Arabic; disabled in German policy).
- **Language-pack `RelationSpec`s:** Russian `aspectPartner` (excluding
  *Aktionsart* and biaspectuals) and `motionPartner`; Japanese `honorific` /
  `humble` → projection-only `neutral` and `mimeticCounterpart`; Arabic
  `msaEquivalent` → projection-only `dialectEquivalent` (star topology avoiding
  dialect cliques).

**Reading-intrinsic pragmatic metadata.** Register, attitude, variety, and
orthogonal language-pack strata belong on `ReadingKnowledge` (and statically on
`AuthoredMember` in `dumcorpus` at $0 LLM cost), never on individual relation
edges:

- **`register`**: closed 7-value non-identity enum (`"Vulgar" | "Slang" |
  "Colloquial" | "Neutral" | "Formal" | "Literary" | "Archaic"`); UI omits
  `"Neutral"`.
- **`attitude`**: optional orthogonal enum (`"Pejorative" | "Jocular" |
  "Euphemistic" | "Affectionate"`), capturing `Formal + Pejorative` (`Machwerk`)
  or `Affectionate` diminutives without bloating `register`.
- **`variety`**: optional non-empty set (`readonly Variety[]`) — never a scalar
  — covering pan-dialectal Arabic (`["EGY", "LEV", "GLF"]`), DACH German
  (`["AT", "CH"]`), and regional spoken varieties (`["StadinSlangi"]`).
- **Orthogonal pack fields:** Japanese `stratum` (`"Wago" | "Kango" |
  "Gairaigo" | "Hybrid"`) and 5-value `keigo` (`"Plain" | "Polite" |
  "Honorific" | "Humble" | "PoliteHumble"`).

**Closed-class `functionalFacets` and inverted structural indexes.**

- **`functionalFacets` (`dumcorpus`, prose-free):** Typed non-identity enum
  coordinates co-located on `AuthoredMember`s — and on Open-Route Fixed
  Populations ([ADR 0021](./0021-close-routes-in-dumgen-and-author-closed-class-inventories-in-dumcorpus.md),
  required for German single-word `CCONJ`/`SCONJ`/`Konjunktionaladverbien`
  connectors, Hebrew discourse/modal `ADV`s, and Finnish modals). All L1 prose
  stays in [ADR 0058](./0058-author-pre-made-learner-guides-and-closed-class-usage-tips.md)
  (`usageTip` and `AuthoredGuide`). Overlapping tables (such as German
  `adposition-cases.ts`, [ADR 0053](./0053-list-each-adpositions-cases-in-an-authored-adp-case-table.md))
  derive facets at catalog sync time with zero duplication.
- **Composite `projectGovernment` inverse index:** `dumrel` exports
  `projectGovernment`, indexing both `(language, governedAdposition +
  governedCase)` (never bare adposition), bare `governedCase`, `reflexive`, and
  `governedVerbForm` (infinitive *rektio*). Supports both pivots:
  `Governor-facet → Readings` (`auf + Akk`, `Dat`, etc.) and `Verb Lemma →
  Preposition/Case-split Readings`.
- **Morphological family indexes, multi-sense `morphemeCatalog`, and
  `headPieceIndex`:** `breakdown` carries optional `headPieceIndex?: number |
  null` over linked lexical constituents
  ([ADR 0050](./0050-break-a-reading-down-into-its-constituents.md)), defaulting
  deterministically to the rightmost lexical constituent in German and Finnish
  (while honoring explicit `headPieceIndex === 0`). `headPieceIndex` applies
  strictly to the `Compounds` group (`headRole = null` on prefixed, derived,
  sourced, or phraseme groups) and drives pack-appropriate compound labels
  (`…X`/`X…` on right-headed LTR packs; structural labels on RTL head-initial
  packs), never filtering Hub-Spoke Lenses. Language packs declare
  `rootFamilyModel` (`concatenative` | `binyan-mishkal` | `arabic-form-table` |
  `kanji-compound`) and opt into `ultimateRoot` (`ru`/`fi`/`ar`/`he` ON;
  `de`/`ja` OFF, with `ja` using `kanjiGrapheme` and `de` using bounded
  multi-hop Root BFS). Convex inversely indexes `breakdown.constituents`,
  `breakdown.morphemes`, `Merge.parts` (`Root` + `Transfix`), and `source`,
  serving Tier A closed-class morphemes from `dumcorpus`'s multi-sense
  `morphemeCatalog` keyed strictly by `(language, kind, canonicalForm)` (with
  `allomorphs[]`, `derivedPos`, `derivedGender`, `separability`, compound
  `parts[]`, `seeGuideId`, and `showFormations`) so every Affix, Interfix, and
  Root click opens a unified Hub-Spoke Lens Sheet (including deterministic
  `Separable` vs. `Inseparable` splitting on dual prefixes via
  `coreFeatures.hasSepPrefix`), while unmet Lexeme Shadows offer homograph
  disambiguation and explicit Citation Lookup.

**Polymorphic Structural Lenses, Visitor-Aware Relations, and `explain.contrast`.**

- **Split visibility policy by tier:**
  - *Tier 1 (obligatory structural counterparts and authored closed-class
    grids)* shows dimmed unmet gaps from Day 1 with legible vocalized/kana
    `displayForm` + 1-word gloss (filtered to active Arabic `varieties`).
  - *Tier 2 (open semantic relations)* sorts Visitor-encountered resolved
    Readings first (with sense emoji, gender tint, 1-line translation,
    non-neutral pragmatic tags, and encounter count) and collapses unmet
    Shadows behind a `"Show unmet gaps"` toggle (OFF by default).
- **Four Polymorphic Lens Renderers** replace one rigid 2D grid:
  1. *Dense Compact 2D Matrix* (closed-class grids like `da-/wo- × preps` and
     `こ/そ/あ/ど`, single-root Semitic `Form × 4` / `Binyan × 3`, and curated
     small open-verb slices with Cell Chips / Aspect-Paired Cell Atoms).
  2. *Fixed 2–3 Column Comparative Table* (`causativeOf ↔ baseVerbOf`, keigo
     tiers, mimetic pairs, mobile collapse).
  3. *Grouped Hub-Spoke / Derivational Tree* (Morphological Family / Root /
     Prefix / Suffix / Kanji hubs, grouped by `headPieceIndex` or reading).
  4. *Faceted Filterable Table* (`Konnektoren`, `Modalpartikeln`, `projectGovernment`
     valency/case tables, counters).
- **On-demand `explain.contrast` Lexicon Comparator:** Explicitly
  user-triggered for 2–4 Readings (never background auto-run, preserving
  [ADR 0023](./0023-keep-model-review-judges-out-of-the-app.md)). Short-circuits
  at $0 to a matching [ADR 0058](./0058-author-pre-made-learner-guides-and-closed-class-usage-tips.md)
  `Contrast` Guide when present; otherwise caches globally by
  `(sorted readingKey[], explanationLanguage, knowledgeFingerprint)`, rendering
  a structured `valencyComparison` + register table and script-safe
  `GuideExample` minimal pairs while injecting the Visitor's own encountered
  source quotes at render time ($0, outside the global cache).

## Considered Options

- **Per-edge `register`, `variety`, and eager LLM `nuanceTag` metadata.**
  Rejected: $O(N^2)$ edge drift, L1 coupling, and asymmetry (`A → B ≠ B → A`).
  Reading-intrinsic pragmatic metadata costs $O(N)$, stays reusable everywhere,
  and pairs cleanly with on-demand `explain.contrast`.
- **Adding `coreFeatures` to the `shadows` table.** Rejected: `loadFormations`
  keys `shadows` without `coreFeatures` for Constituent links; narrowing hints
  live on `PendingSemanticRelation` instead.
- **Blind `readingCount === 1` auto-closing of open Tier-2 Shadows.** Rejected:
  poisons unpointed Semitic, polyphonic Japanese, stressed Russian, and
  homonymous Finnish/German words when the wrong sense is met first.
- **Naming the universal valence pair `transitiveOf ↔ intransitiveOf`.**
  Rejected: every target language has core causatives derived from
  already-transitive base verbs (`tränken ↔ trinken`, `見せる ↔ 見る`,
  `לימד ↔ למד`); `causativeOf ↔ baseVerbOf` is typologically accurate.
- **One rigid 2D matrix for all word families.** Rejected: open derivation
  creates >90%-empty mobile-unusable checkerboards; four polymorphic renderers
  fit each axis cleanly.

## Consequences

- Rewrites [ADR 0011](./0011-use-reading-owned-lemma-targeted-semantic-relations.md),
  [ADR 0050](./0050-break-a-reading-down-into-its-constituents.md), and
  [Dumrel ADR 0005](../../battery/dumrel/docs/adr/0005-claim-seven-direct-semantic-relations-only-from-a-dictionary-listing.md)
  in place to match the current architecture.
- Ships in three non-inverting waves: Wave 1 ($0 LLM: static pragmatic metadata
  on `AuthoredMember`, safe authored-relation unblocking with Reading-targeted
  synonym pairs, `projectGovernment`, `headPieceIndex` default, German
  `functionalFacets` & `morphemeCatalog`, rich visitor-aware Relation rows,
  Reading-level Formations, and Closed-Class / Government / Hub Lenses), Wave 2
  (Reading-targeted all-relations, mixed lists, `ADR 0043` Merge vs Deletion,
  3-step Shadow Promotion Funnel, universal paired axes & open-route pragmatic
  metadata, learner-facing Shadow Notes), and Wave 3 (`explain.contrast` and
  curated Open-Verb 2D Matrix Lenses).
