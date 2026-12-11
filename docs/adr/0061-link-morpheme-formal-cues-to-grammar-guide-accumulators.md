---
status: accepted
---

# Link morpheme formal cues to live grammar guide accumulators

Morpheme Hubs previously stated grammatical properties as dead parenthetical
prose (such as `(always das, Neut)`) beside canned dictionary word lists, while
[ADR 0060](./0060-build-interlinked-grammar-reference-graph.md) Grammar Guides
listed static textbook suffix tables disconnected from the learner's own reading.
Both patterns broke the product invariant that the system supplies formal
structure while the learner discovers every example in their own texts. We
replace dead prose cues and static affix tables with clickable per-sense
`formalCues` on `MorphemeCatalogEntry` that link directly into live,
learner-populated `accumulatorBands` on Grammar Guides.

**Per-sense `formalCues` and zero canned prose examples.** Each `MorphemeSense`
in `dumcorpus/inventories` carries optional `formalCues?: readonly MorphemeFormalCue[]`
(capped at 2 cues per sense) instead of entry-wide prose hints:

- Each cue targets `(guideId, bandId)` with a typed `certainty` (`"always" | "usually" | "split" | "inherits" | "conditional"`), localized `label`, optional localized `condition`, optional `slotVisibility` (`"skeleton" | "earned"`), and optional formation filters (`filterPos`, `filterSeparability`).
- Placing cues on `MorphemeSense` isolates polysemous affixes: German `-er` emits `always der (Masc)` only on its agent/tool nominal sense, never on its comparative or verb-iteration senses, and dual prefixes (`über-`, `um-`, `unter-`) emit distinct separable and inseparable cues per sense.
- `coreFunction` and `gloss` carry formal structure only; build validation enforces zero canned `examples` leaks in morpheme prose, and Morpheme Hub headers suppress redundant legacy `seeGuideId` chips whenever a formal cue already covers that guide.

**Hybrid `(C)` `GuideAccumulatorBand` on Authored Guides.** Guides gain optional
`accumulatorBands?: readonly GuideAccumulatorBand[]` validated at build time:

- Each band has a stable `bandId`, `order`, `source` (`"morpheme"` or `"facet"` for non-affixal patterns such as semantic gender classes or Arabic *maṣdar* patterns), `visibility` (`"skeleton" | "earned"`), optional `tone` (`ReferenceTableColumnTone`), optional `expectedMatch` (`{ feature: "gender" | "hasSepPrefix" | "stratum"; value }`), and localized `label`, `shortLabel`, and `note`.
- Small high-leverage inventories render as `skeleton` slots from Day 1: quiet dashed rows showing the morpheme, certainty, and formal gloss with `not met yet` and zero canned words. Large or long-tail inventories use `earned` visibility and stay hidden inside a whisper footer (`+N rarer patterns to discover`) until the Visitor encounters a matching word.
- Build validation (`validate-accumulators.ts`) enforces unique `bandId`s, localization parity (`en` / `ru`), `<= 2` cues per sense, `(guideId, bandId)` referential integrity across catalogs and guides, and `derivedGender` agreement with `expectedMatch`.

**Bounded Convex projections and the `isOutermost` guard.** To keep
`api.guides.getMorphemeAccumulator` O(M) per guide band without runtime
`dumcorpus` imports ([ADR 0025](./0025-publish-transaction-side-entry-points-for-dum-packages.md))
or query-time scanning of reading blobs:

- Catalog sync populates `authoredCatalogGuideMorphemeBands` keyed by `(guideId, bandId, morphemeKey)` via `AuthoredCatalogPort`.
- Convex maintains `visitorMorphemeFormations` keyed by `(visitorId, language, morphemeKey, readingId)` with denormalized word display fields (`canonicalForm`, `emojiDescription`, `lemmaKind`, `gender`, `hasSepPrefix`, `stratum`, glosses, `encounterCount`, `isOutermost`). Writes hook into encounter recording, breakdown knowledge enrichment, sentence stripping, Visitor and Reading cleanup phases, `dataReset`, and an idempotent backfill mutation.
- `isOutermost` marks only structurally governing affixes (the first non-`Filler` prefix; the last non-`Ending`, non-`Filler` suffix, suffixoid, or postfix). Filtering accumulator slots to `isOutermost === true` stops compound modifiers (`die Mädchenschule` containing `-chen`), inner suffixes (`die Lehrerin` containing `-er` inside `-in`), and inner prefixes (`beauftragen` containing `auf-` inside `be-`) from polluting outer bands or creating false exceptions.
- When a band declares `expectedMatch`, any outermost met word whose observed feature contradicts the expectation splits automatically into an inline `Exceptions you met` strip (such as `der Irrtum` under `-tum` in `de/gender#neut` or Dutch `het vonnis` under `-nis` in `nl/gender#de`) at zero additional LLM cost. Same-band multi-sense rows (dual prefixes under `de/separable-verbs#dual`) merge by `morphemeKey`.

**Band-addressed navigation.** `GuideTarget` gains optional `bandId?: string`,
encoded as `/guide/<lang>/<slug>/<bandId>` in the workspace Address
([web ADR 0015](../../app/web/docs/adr/0015-spell-the-panes-sheet-stack-in-the-url.md)).
Opening a formal cue scrolls to the target band with a brief reduced-motion-safe
spotlight; clicking any pattern pill or met word chip navigates back to its
Morpheme Hub or Reading Note.

## Considered Options

- **Keep formal cues as parenthetical prose plus static guide tables.** Rejected:
  prose hints like `(always das, Neut)` cannot navigate to the rule or accumulate
  sibling patterns, and static tables drift from the catalog (the static German
  gender table falsely listed `-ig` under `der`).
- **Attach `formalCues` at the `MorphemeCatalogEntry` level instead of `MorphemeSense`.**
  Rejected: homonymous and dual-behavior affixes (`-er`, `über-`, `um-`, Dutch
  `ver-`/`door-`) carry different formal consequences per sense; entry-level cues
  would misclassify unrelated senses into the wrong band.
- **Compute guide accumulators by joining `visitorEncounters` and `readingKnowledge` at query time.**
  Rejected: a Guide band can hold 10–30 morphemes and an active Visitor holds
  thousands of encounters; read-time joins exceed Convex read budgets and cannot
  filter `isOutermost` or split exceptions cleanly.
- **Pure Day-1 skeleton (show every pattern empty) or pure fog-of-war (hide every band until met).**
  Rejected: showing 40+ empty slots overwhelms beginners and breaks on large
  inventories (Japanese kanji compounds, Russian/Finnish derivational classes),
  while pure fog-of-war hides the structural map that makes a grammar guide useful
  on first visit.

## Consequences

- Learners move bidirectionally through one formal loop: `Breakdown -> Morpheme Hub -> Formal Cue -> Grammar Guide Accumulator -> Morpheme Hub / Reading Note`, with every word grounded in their own encounters.
- German (`de/gender`, `de/separable-verbs`, `de/participles`, `de/n-deklination`) and starter Dutch guides (`nl/gender`, `nl/separable-verbs`, `nl/voltooid-deelwoord`) run on the same contract, and future languages (Russian, Finnish, Japanese, Arabic, Hebrew) plug into `accumulatorBands`, `source: "facet"`, `condition`, and `expectedMatch` without schema migrations.
- `visitorMorphemeFormations` adds one bounded write path on encounter and breakdown updates; existing Visitors require a one-time idempotent `visitorMorphemeFormations:backfill` run after catalog sync.
