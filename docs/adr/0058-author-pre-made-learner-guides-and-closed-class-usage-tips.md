---
status: accepted
---

# Author pre-made learner guides and closed-class usage tips

Learners need concise L1 explanations for recurring grammatical and pragmatic
traps that structured dictionary presentation cannot show on its own, without
paying per-click LLM latency or cluttering dictionary Notes with prose.
Explanations split cleanly across four layers — structural UI, closed-class
usage tips, pre-made Authored Guides, and on-demand LLM tutoring — with
deterministic trigger matching and script-safe rendering across target
languages (German, Dutch, English, Hebrew, Arabic, Russian, Finnish, and
Japanese).

**Four-layer separation.** Each layer owns one job and never duplicates another:

- **Layer 1 (Structured UI & Navigation):** Zero prose. Structural
  presentation handles valency lines (`• es jN geben`, `🌍 es geben`), fusion
  unpacking (`im = in + dem`), stem/grade pairings (`käsi → käden`), ADP Case
  Tables ([ADR 0053](./0053-list-each-adpositions-cases-in-an-authored-adp-case-table.md)),
  and drill-downs to `es ⚪`, `sich 🪞`, `AUX`, and Hebrew *binyan* Core chips.
  Layer 1 never duplicates target-language essays alongside L1 Guides.
- **Layer 2a (`AuthoredMember.usageTip`):** An optional one-line L1 pragmatic
  tip (`<= 140` characters, complete across all supported L1s whenever present,
  per [ADR 0021](./0021-close-routes-in-dumgen-and-author-closed-class-inventories-in-dumcorpus.md))
  plus an optional `seeGuideId`, co-located on closed-class `AuthoredMember`s
  (German modal particles and AUX; Japanese, Russian, Finnish, Arabic, and
  Hebrew closed-class particles and clitics). `usageTip` stays outside
  `dumrel`'s `KnowledgePolicy` and is superseded whenever an `AuthoredGuide`
  matches the same encounter.
- **Layer 2b (`AuthoredGuide` catalog in `dumcorpus/guides`):** Pre-made,
  L1-localized guides decoupled from `dumrel` `ReadingKnowledge` and from
  `app/web`'s target-language Definition Text
  ([web ADR 0005](../../app/web/docs/adr/0005-materialize-definitions-as-hidden-definition-texts.md)).
  `app/web` syncs the catalog via `AuthoredCatalogPort` into seeded Convex
  tables so V8 isolates never import `dumcorpus/guides` or
  `dumcorpus/inventories`
  ([ADR 0025](./0025-publish-transaction-side-entry-points-for-dum-packages.md)).
  Each language targets the top ~15–20 recurring non-obvious proactive traps in
  v1 (~35–55 at maturity) plus `anchors: []` Linkable Concept Guides and
  Category Hubs organized into the interlinked Grammar Reference Graph
  ([ADR 0060](./0060-build-interlinked-grammar-reference-graph.md)).
- **Layer 3 (On-Demand LLM):** `explain.usage` acts as the Sentence Tutor for
  governed-dependent clicks, zero-copulas, and long-tail syntax. It deep-links
  curated Guide IDs, resurfaces previously dismissed Guides at $0, logs
  `explanationDemandSignals` to drive catalog growth, and never mutates Cards
  ([ADR 0023](./0023-keep-model-review-judges-out-of-the-app.md)). It stays
  separate from `explain.context` (`Encyclopedia`), which handles cultural,
  historical, and ironic lore.

**Matching and Bucket A/B/C boundaries.** Guide matching uses no persisted
cross-unit `constructionTags` on `Attestation` and no open-route
`resolveDeterministicReading`. Phenomena divide into three buckets:

- **Bucket A (pure query-time derivation):** `SharedLanguageAdapter.extraGuideTriggers`
  derives triggers at read time ($0, 100% retroactive over existing dictionary
  data), covering phenomena visible from stored unit and language-pack facts
  (e.g. `de:ersatzinfinitiv`, `de:adp:twoWay`, `fi:gradation`,
  `he:numeral-polarity-flip`, `ar:broken-plural`).
- **Bucket B (intra-unit Dumling evidence and features):** Genuine single-unit
  facts recorded during resolution
  ([ADR 0041](./0041-judge-dumling-fields-by-the-learner-and-by-classification.md)),
  such as German `auxiliaryEvidence` on verbal `Attestation`s alongside
  `articleEvidence` and `expletiveEvidence`, the `"Colloquial"` variant tag,
  dialect `variety`, and verb-adjacent auxiliaries or negators.
- **Bucket C (cross-unit and long-tail syntax):** Non-local cross-unit
  governance and zero-copulas stay out of unit storage and route to Tier 2b
  `explain.usage`, which deep-links Linkable Concept Guides.

Guides bind to encounters through serializable trigger keys — `reading:`,
`lemma:` (guarded by Option A+ homograph `coreFeatures` checks so distinct
homograph Lemmas never collide), `fusionComponent:`, `fusionCombo:`,
`articleEvidence:Hidden`
([ADR 0035](./0035-attest-articles-and-fused-words-segment-by-segment.md)),
`orthography:`, `relation:`, `morpheme:`, `valency:`, `feature:`, `tag:`, and
`route:` — composed with serializable JSON predicates (`allOf`, `anyOf`,
`valencyEvidence`, `realizedValencyPattern`, 3-valued `lacksComplement`, and a
`supersedes` DAG resolving more-specific guides over general ones).

**Click-1 zero-jank invariants.** Guide cues on a newly dealt Card must settle
without layout jump or false negatives while asynchronous Knowledge finishes:

- Pass the active Deck's Surface and Attestation context directly into front
  Reading-Card evaluation.
- Evaluate `valencyEvidence` first at `t = 0.4s` (click commit) before async
  valency accumulation returns.
- Treat `lacksComplement` as 3-valued (`true`, `false`, `unknown`), resolving
  to `false` whenever `valency` is absent so missing async data never fires a
  false match.
- Ban async `displayForm` and `LemmaParadigm` from Click-1 triggers.
- Defer cooldown burn until `knowledgeState` settles so an unresolved or
  failed Knowledge load never spends a learner's exposure budget.
- Derive standalone complementless impersonals (`es regnet`) from finite
  Surfaces (`verbForm === "Fin"` with `>= 0.8` expletive majority) without
  changing [ADR 0034](./0034-store-valency-as-e-valbu-frames-on-the-reading.md).

**Script-safe `GuideExample` and build-time DSL.** Guide examples are authored
through a build-time DSL compiling to static tokens — never materialized as
hidden Definition Text Scrolls
([web ADR 0005](../../app/web/docs/adr/0005-materialize-definitions-as-hidden-definition-texts.md)).
Each example preserves orthographic fidelity across scripts:

- Every word sits inside a whole-word outer `ExampleToken` so connected scripts
  never break letter shaping. Optional `segments?` sub-word splits are
  CI-banned on `ar` and `he`.
- Semitic morphological callouts use `morphHint: { kind: "root" | "decomp" }`
  rather than inline character slicing.
- Hebrew examples require an explicit *ktiv male* `plainTarget`; Arabic
  examples auto-strip diacritics into `plainTarget` at build time.
- Examples support optional `literal?`, `ungrammatical?`, and minimal-pair
  `contrast?`, with `<bdi dir="rtl">` isolation wherever RTL spans mix with LTR
  prose.

**Inclusion Bar, L1 Asymmetry, Display Budget, and Split Mastery Decay.**

- **4-Gate Inclusion Bar:** Every `AuthoredGuide` must pass four gates:
  (1) a non-obvious structural or pragmatic trap that Layer 1 cannot convey
  alone, (2) high learner recurrence (~15–20 v1 / ~35–55 mature per language),
  (3) deterministic zero-jank triggerability via Bucket A/B (or explicit
  Linkable Concept Guide status for Layer 3), and (4) crisp, distinct learner
  payoff with any overlap ordered in the `supersedes` DAG.
- **L1 Asymmetry:** Guides are authored and ranked per `explanationLanguage`
  via `priorityByL1` with optional `l1Contrast?` notes, reflecting that a trap
  acute for one L1 (such as German two-way prepositions or aspectual pairs) can
  be transparent for another.
- **Anti-Christmas-Tree budget:** A Deck surfaces at most 1 front-Card cue plus
  at most 1 Deck Tail pill, folding extra matches into a `+N` overflow control.
  When a click deals no Tail (such as a bare Reading-only Deck,
  [web ADR 0011](../../app/web/docs/adr/0011-tell-a-clicks-story-in-its-deck.md)),
  the Tail candidate falls back to the front Card's single cue slot.
- **Split Mastery Decay:** Exposure increments at most once per distinct
  Scroll and applies only to anchored proactive guides (`anchors.length > 0`).
  An unopened guide (`timesOpened === 0`) is never silently hidden. Complete
  Card-level hiding (leaving the guide reachable only in Sheet form) applies
  solely to A1 `Orthography` guides; dismissed `LexicalUsage` and `Grammar`
  guides collapse to a zero-height muted info icon in Card chrome so the
  learner can always reopen them directly or via $0 `explain.usage`
  resurfacing. Proactive dismissal, `Suppress`, and `supersedes` never hide or
  disable passive Grammar Reference navigation
  ([ADR 0060](./0060-build-interlinked-grammar-reference-graph.md)).

## Considered Options

- **Storing learner explanations inside `dumrel` `ReadingKnowledge`.**
  Rejected: explanations are L1 editorial pedagogy rather than identityless
  linguistic facts; storing them in `dumrel` would bloat `KnowledgePolicy`,
  couple `dumrel` to L1 UI languages, and mix editorial prose with dictionary
  validation.
- **Stuffing learner explanations into `ReadingKnowledge.definition`.**
  Rejected: `definition` is a concise target-language gloss materialized as a
  clickable hidden Definition Text Scroll
  ([web ADR 0005](../../app/web/docs/adr/0005-materialize-definitions-as-hidden-definition-texts.md));
  overloading it with L1 pedagogy would break clickable definition segmentation
  and duplicate prose alongside L1 Guides.
- **Open-route `resolveDeterministicReading`.** Rejected: open routes stay open
  to generated Readings
  ([ADR 0021](./0021-close-routes-in-dumgen-and-author-closed-class-inventories-in-dumcorpus.md));
  deterministic bypasses on open routes would freeze sense discovery and
  misclassify polysemous forms.
- **Persisted cross-unit `constructionTags` on `Attestation`.** Rejected: an
  `Attestation` stores intra-unit evidence
  ([ADR 0041](./0041-judge-dumling-fields-by-the-learner-and-by-classification.md));
  persisting sentence-wide syntax tags would couple unit records to surrounding
  clauses and require re-running intake whenever guide rules change, where
  Bucket A query-time derivation and Bucket C `explain.usage` already cover the
  space.
- **Changing [ADR 0034](./0034-store-valency-as-e-valbu-frames-on-the-reading.md)
  to store empty frames for complementless impersonals (`es regnet`).**
  Rejected: ADR 0034 keeps `ValencyPattern` non-empty and excludes subject
  expletives as fixed parts; deriving complementless impersonals from finite
  Surfaces (`verbForm === "Fin"`, `>= 0.8` expletive majority) preserves ADR
  0034 intact.

## Consequences

- `dumcorpus/guides` owns the `AuthoredGuide` catalog, trigger predicate
  schemas, and build-time DSL checks (including the CI ban on `ar`/`he`
  `segments?` and required Hebrew `plainTarget`), while `dumcorpus/inventories`
  carries optional `AuthoredMember.usageTip` and `seeGuideId` validated for L1
  completeness.
- `app/web` syncs authored guides and usage tips through `AuthoredCatalogPort`
  into seeded Convex tables, keeping V8 isolates within
  [ADR 0025](./0025-publish-transaction-side-entry-points-for-dum-packages.md)
  budgets, and renders matched items through the Note's Guide Block
  ([web ADR 0006](../../app/web/docs/adr/0006-render-a-note-presentation-as-one-element-of-blocks.md)).
- `SharedLanguageAdapter.extraGuideTriggers` makes Bucket A guide coverage 100%
  retroactive over existing dictionary records with zero backfill or LLM cost.
- `explain.usage` and `explanationDemandSignals` provide a closed demand loop
  that surfaces recurring Bucket C traps for promotion into `dumcorpus/guides`
  without mutating Cards
  ([ADR 0023](./0023-keep-model-review-judges-out-of-the-app.md)).
