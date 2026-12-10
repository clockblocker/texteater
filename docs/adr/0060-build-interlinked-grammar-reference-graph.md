---
status: accepted
---

# Build an interlinked 80/20 grammar reference graph

Grammatical captions, feature tags, and valency labels across Surface,
Attestation, Reading, and Valency Notes are currently dead text. Clicking an
inflected word shows terse feature codes with no path to an explanation, and
[ADR 0058](./0058-author-pre-made-learner-guides-and-closed-class-usage-tips.md)
Authored Guides cover only proactive non-obvious traps with no navigable
reference hierarchy, diff tables, personal encounters, or personal notes.
We extend the single `AuthoredGuide` catalog into an interlinked 80/20 Grammar
Reference Graph (`Surface -> Feature -> Category`) with script-safe diff
tables, bounded visitor encounter indexing, concept-level personal notes, and
editorial target-versus-L1 typography.

**Unified catalog with orthogonal taxonomy.** Proactive ADR 0058 traps and
pull-only grammar reference concepts live in one `dumcorpus/guides` catalog
(`authoredCatalogGuides` and `/guide/<id>` Covers) with zero duplicated prose:

- `AuthoredGuide` gains optional orthogonal `taxonomy?: { role: "category" | "group" | "feature"; parentId?: string; secondaryParentIds?: readonly string[]; order: number; nativeTerm?: string; nativeTermTranslit?: string; shortCode?: string }`, optional `externalLinks`, optional `encounterFacets`, and optional `explainLinkable`.
- `taxonomy.parentId` forms an acyclic tree validated at build time; `secondaryParentIds` supports cross-listing (such as German *n-Deklination* under both Case and Nominals, or Participles under both Verbs and Nominals). Sibling pill bars scope to a concept's `group` or immediate parent so large taxonomies (such as Finnish 15-case clusters or Semitic verb templates) stay scannable.
- Pure `LexicalUsage` traps without a grammar parent keep `taxonomy: undefined` and cross-link from grammar hubs through `relatedGuides`.
- Build validation relaxes `level?` to optional on `category` and `group` hubs and permits `beats: 0..4` on hubs and Tier-B stubs (`anchors.length === 0`), while preserving `level` and `1..4` beats on anchored proactive guides. Validation also adds `"ja"` to `HOMOGRAPH_GUARDED_LANGUAGES`, enforces Russian token NFC/combining-mark checks (`checkRussianTokens`), and checks `https://` external links.

**Proactive versus passive boundary.** Routine grammar concepts and Category
Hubs carry `anchors: []` (Linkable Concept Guides) so they never enter Deck cue
matching or compete for the Anti-Christmas-Tree budget
([ADR 0058](./0058-author-pre-made-learner-guides-and-closed-class-usage-tips.md)).

- `api.guides.recordSeen` and the `"Got it"` mastery control run strictly when `guide.anchors.length > 0`.
- `visitorGuideStates` (`Dismissed`), `priorityByL1: "Suppress"`, and `supersedes` govern proactive Deck cues only; they never hide or disable Surface/Reading chips, Category Hubs, Sidebar browse, or Quick Find.
- `loadUsageExplainContext` excludes `category`/`group` hubs and Tier-B stubs (`beats.length === 0`) so on-demand `explain.usage` prompts stay compact and focused on actionable traps and full guides.

**Script-safe `ReferenceTable` diff-table DSL.** Localized guide copy gains
optional `tables?: readonly ReferenceTable[]`, allowing multiple stacked
mini-tables (such as German Weak, Mixed, and Strong adjective declension)
instead of wide 12-column grids:

- A gloss-free `compileTargetTokens(language, dsl)` compiles target-language cell spans and `calloutChips` without requiring dummy gloss strings and accepts empty/dash cells (`—`).
- Japanese furigana parsing matches Han/iteration bases (`[\p{Script=Han}々〆ヶ]+`) with an optional explicit `|` base delimiter and parses `readingMark` inside `[...]` so partial-kanji words and *rendaku* highlights render accurately.
- Cells support `emphasis: "baseline" | "changed" | "accent" | "note"`, `colSpan`, `sublabel`, `targetGuideId`, and Semitic script fields (`plain`, `translit`, `unvoweledVisibility`) alongside table-level `scriptMode?: "pointed-toggle" | "dual-inline"`, `groupHeaders`, `shortHeader`, `rowGroup`, `collapsible`, `calloutChips`, and a 1-line `takeaway`. `rowSpan` is disallowed and tables cap at 5 columns.
- Inline sub-word highlights (`==trigger==`, `~~effect~~`, `^^contrast^^`) are allowed inside `baseline` cells in non-joining scripts (`baseline` dims unmarked runs while inline segment roles still highlight); CI bans `\p{Mn}` starting a segment and retains ADR 0058's ban on `ar`/`he` sub-word `segments`.

**Language-neutral concept resolution and Surface anchor strip.** A pure,
isolate-safe `resolveGrammarConcepts(input)` maps language-neutral inputs
(`{ language, family, kind, canonicalForm, surface, coreFeatures, inflectionalFeatures, attestation, valency, breakdown, readingMeta }`)
into clickable Grammar Chips:

- Unmarked defaults (`Fin`, `Ind`, `Pos`, `Act` on finite verbs, routine `3sg`) are suppressed per POS and context inside each language pack rather than via a global blocklist.
- `loadSurfaceNote` evaluates `resolveGrammarConcepts` per analysis row rather than once on `primaryAnalysis`. Reading Notes, Attestation Notes, Valency Blocks, and ADP Case Tables ([ADR 0053](./0053-list-each-adpositions-cases-in-an-authored-adp-case-table.md)) emit clickable chips through the same resolver.
- A pure pack hook `projectSurfaceAnchorStrip` projects compact form contrasts on Surface Notes (in German v1: deterministic stem/ending diff plus already-met sibling Surfaces of the Lemma, ready for future `LemmaParadigm` projections).
- `visitorEncounters` stores `surfaceId` with `by_visitor_id_and_surface_id` so Surface Notes show the Visitor's own `SourceContexts` in O(k) without fanning out over all attestations of a surface.

**Bounded Visitor Encounter Facet index.** To power `"Your encounters"` on
Feature and Category Sheets without scanning `v.any()` feature blobs, Convex
maintains a bounded inverse index table `visitorEncounterFacets`:

- A pure `extractEncounterFacets(language, lemma, surface, attestation)` emits at most 8 facet keys per encounter, excludes ADR 0049 disjunctive `OR` feature arrays and `PRON.syncretic` at write time ([ADR 0049](./0049-tabulate-a-lemmas-forms-as-projections.md)), and flags `salient: true` on visibly marked forms (such as German masculine accusative, dative, genitive, umlaut/strong pasts, declined adjectives, passives, and fusions). Arabic keys namespace `ar:msa:*` separately from `ar:dialect:*`.
- Facet writes hook into both `ensureVisitorEncounter` and `advanceMemberEncounters`, deletions hook into sentence stripping, analysis stripping, `VISITOR_CLEANUP_PHASES`, and `dataReset`, and an idempotent backfill populates existing encounters.
- `api.guides.get` queries `by_visitor_lang_facet_salient_time` salient-first (backfilling `salient: false` only when fewer than the page target exist), deduplicates displayed examples by `readingKey`, and balances child facets on Category Hubs with optional child-facet filtering.

**Concept Personal Annotations.** Visitors keep freeform notes on grammar
concepts in a sibling `conceptAnnotations` table keyed by `(visitorId, guideId)`
and wired into Visitor cleanup, leaving Reading-scoped `personalAnnotations`
and `READING_CLEANUP_PHASES` untouched. Feature and trap Sheets present a
collapsible margin note; Category Hubs present a prominent mental-model editor.

**Editorial script-aware typography, tokens, and navigation.**

- `battery/lego` ships script-bucketed target font tokens (`--font-target-latin`, `--font-target-cyrillic`, `--font-target-he`, `--font-target-ar`, `--font-target-ja`) paired with `--font-target-scale` and `--font-target-leading` keyed by `[data-target-lang]` plus `<bdi>` and `lang={language}`. Cyrillic uses a Cyrillic-capable serif (`Literata`) rather than `Newsreader Variable`, which lacks Cyrillic glyphs; Hebrew uses `Frank Ruhl Libre` rather than `Heebo`.
- Highlight roles (`trigger`, `effect`, `contrast`) and diff-table cell states (`baseline`, `changed`, `accent`) use OKLCH theme tokens across `slate`, `ink`, `crisp`, and `paper`, replacing hardcoded Tailwind colors.
- Cover crumbs render the localized Guide title (`GuideCrumb`), `/guide/<lang>/<slug>` parses cleanly in the Address ([web ADR 0015](../../app/web/docs/adr/0015-spell-the-panes-sheet-stack-in-the-url.md)), and the Sidebar and Quick Find expose the language's Category tree with Visitor encounter counts.

## Considered Options

- **A separate `GrammarReference` catalog alongside `AuthoredGuide`.** Rejected:
  14 of German's 18 ADR 0058 traps (such as `de/wechselpraepositionen`,
  `de/vorgangspassiv`, `de/konjunktiv-1`, and `de/preposition-article-fusions`)
  are already core grammar reference nodes; splitting catalogs would duplicate
  prose, split URLs, and force learners to guess which sheet holds a topic.
- **Query-time scanning of `visitorEncounters` and `surfaces.inflectionalFeatures`.**
  Rejected: feature columns are opaque JSON and a single active Visitor
  accumulates thousands of encounters; scanning at read time would violate
  Convex read budgets and drown salient examples under high-frequency `die` and
  `ist` hits.
- **Polymorphic `personalAnnotations` sharing a table between Readings and
  Guides.** Rejected: `personalAnnotations` participates in Reading deletion
  cascades (`READING_CLEANUP_PHASES`); a sibling `conceptAnnotations` table
  keeps foreign-key invariants clean and avoids nullable polymorphic columns.
- **One global `--font-serif` (`Newsreader Variable`) for all target scripts.**
  Rejected: `Newsreader Variable` contains zero Cyrillic glyphs and undersizes
  pointed Hebrew and Arabic; script-bucketed tokens with per-script scale and
  line-height keep every target language legible alongside L1 UI prose.

## Consequences

- `dumcorpus/guides` expands to a 44-node German v1 80/20 reference graph
  (7 Category Hubs, 16 new Tier-A features, 7 new Tier-B features, and 14
  existing ADR 0058 guides annotated with `taxonomy`) with full `en` and `ru`
  copy, vetted external links, and diff tables, while keeping V8 Convex
  isolates free of `dumcorpus/guides` imports through `AuthoredCatalogPort`
  ([ADR 0025](./0025-publish-transaction-side-entry-points-for-dum-packages.md)).
- Clicking any inflected Surface, Reading, Attestation, or Valency label moves
  fluidly from form to feature rule to Category Hub, grounded in the Visitor's
  own encountered sentences and personal notes, while Deck presentation
  ([web ADR 0011](../../app/web/docs/adr/0011-tell-a-clicks-story-in-its-deck.md))
  and Note morphing
  ([web ADR 0006](../../app/web/docs/adr/0006-render-a-note-presentation-as-one-element-of-blocks.md))
  stay unchanged.
- Non-German languages (Russian, Finnish, Japanese, Arabic, Hebrew) plug into
  the same taxonomy, `ReferenceTable`, `resolveGrammarConcepts`,
  `extractEncounterFacets`, and script-bucketed font contracts without schema
  migrations.
