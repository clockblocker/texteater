---
status: accepted
---

# Segment `segment.inUnits` with a Typed Syntactic Proposer and Single-Batch Jev Rule-Auditor

The German unit stage had grown into an 18-stage, 5-round-trip jev graph of
local slot nominations, code rules, and sequential follow-up Choices
(`locution`, `verb`, `government`, `route-extra`), while Dutch used a separate
2-call jev pipeline that shared none of it. Local pairwise questions without a
global clause/phrase parse broke down on real literary prose (*Der Zauberberg*
and UD literary sentences ≥20 words: 46% full-sentence exact pass, 25–28% on
sentences ≥20 words, and 60–62% macro hard-construction F1). Accuracy matters
more than speed or cost here, and every language (`de`, `nl`, `he`, `en`, and
future languages) should benefit from one architecture
([#1371](https://github.com/clockblocker/texteater/issues/1371)).

`segment.inUnits` now runs one shared four-step engine (`src/segment/engine/`)
parameterized by declarative per-language profiles
(`LanguageSegmentationProfile<L>` in `src/segment/{de,nl,he,en}/profile.ts`):

1. **Step 1 — Typed Syntactic Proposer (`SegmentProposer`):** One structured
   JSON call (`strict: true`, explicit prompt caching) returns clause spans,
   atomic non-singleton proposals (`article-head`, `verbal-complex`,
   `governed-prep`, `lexical-reflexive`, `expletive`, `locution` with
   constituent `subMembers`, `saying`, `correlator`, `circumposition`,
   `split-adverb`, `spelled-apart`, `name`, `construct-compound`,
   `possessive-clitic`), and genuinely uncertain `borderline` candidates.
   Shipped default: pinned `gpt-6-luna` with `reasoning: { effort: "none" }`
   and `service_tier: "default"` — kept separate from resolution's
   `LunaConfiguration` via `SegmentProposerConfiguration` so hosts or future
   experiments can swap proposer model/reasoning independently without touching
   writing operations. Reasoning models (`gpt-6-luna` / `gpt-6-sol` with
   `effort: "low"`) delivered higher literary-prose scores in benchmarking but
   not a decisive enough jump on their own to justify reasoning latency/cost in
   the default runtime while deeper architectural research continues in
   parallel. A failed proposer call degrades cleanly via `DegradedStages` into
   Steps 2a–3 rather than failing the sentence.
2. **Step 2a — Deterministic Hard-Rule Pre-Pass (0 model calls):** Enforces
   clause spans, language-specific forced closed units (German `infixed-zu`,
   `am`-superlatives, quantifiers, number ranges, `sein`-chains,
   `suspended-compound`; Dutch `'s <time>` and `zo'n`), saying endpoint
   expansion, circumposition 2-anchor trimming, 3+-piece verbal decomposition,
   and hard vetoes (modals, non-participial copulas, bare `nicht`/`niet`/`not`,
   bare infinitive `zu`/`te`/`to`, Dutch `om … te`, non-coreferent pronouns,
   Hebrew `ו`/`ש` prefixes).
3. **Step 2b — Single-Batch Jev Rule-Auditor, Symmetric Rescue & Speculative
   Router (`audit-rescue-route`, `jev-1.14.0`):** One batched jev request
   simultaneously (a) audits both primary and borderline proposals against the
   formal Dumcorpus Rule Choice criteria (state vs perfect + active perfect
   auxiliary, causative/modal `lassen`/`laten`, recipient passive, E-VALBU
   governed prepositions + same-lemma duels, literal vs idiom + per-member
   `fixed-member-test`, saying uptake), (b) runs clause-scoped recall rescue on
   orphaned closed-class triggers and structural pair anchors, and (c) routes
   speculative partitions with family-narrowed option sets plus closed-class
   identity and clash tests.
4. **Step 3 — Deterministic Contract Assembly & Rare Micro-Calls:** Resolves
   Sayings, hard units, 1-article-per-noun (nearest), 1-non-chain-main-verb-per-aux,
   1-nearest-particle-per-verb, same-lemma duels (preserving ditransitive
   distinct-lemma prepositions), and locution eviction/absorption via Union-Find
   into a total disjoint partition. Any rescued preposition, reflexive, or
   expletive must pass full Dumcorpus Rule criteria in a rare conditional
   `audit-rescued` batch (`governed >= 0.75 && free < 0.25`, `selected >= 0.75`,
   `lexical >= 0.5`) so rescue never bypasses rule verification. Any unasked
   group routes in a rare `route-extra` batch.

**Verified Jev 1.14.0 pricing:** TypeSafe bills `jev-1.14.0` at **$0.042 per
million input tokens** and **$0.00 per million output tokens** (verified
against TypeSafe docs and billing headers; zero output cost, non-zero input
cost). Because the old 18-stage German pipeline sent many repeated state
payloads across 5 round-trips, collapsing jev work into one batch cuts jev
input tokens enough that even `gpt-6-luna / effort=low` + jev costs less per
German sentence than the old jev-only baseline, while `gpt-6-sol / effort=low`
reaches the highest literary accuracy.

**Head-to-head anti-inflation benchmark results (`jev-1.14.0`, 0 errors):**

| Slice | Old Prod Baseline (Jev-only) | Pure Jev v2 (Demo A) | New Engine `gpt-6-luna` (`none`, shipped default) | New Engine `gpt-6-luna` (`low`) | New Engine `gpt-6-sol` (`low`) |
| :--- | ---: | ---: | ---: | ---: | ---: |
| *Zauberberg* 13F (Clear Full / ≥20w / MacroHardF1) | 46.2% / 25.0% / 62.4% | 30.8% / 0.0% / 67.2% | 46.2% / 25.0% / 70.5% | 76.9% / 50.0% / 81.0% | **76.9% / 50.0% / 87.0%** |
| UD Literary 43F (Full / ≥20w / MacroHardF1) | 46.5% / 27.8% / 60.7% | 30.2% / 11.1% / 49.1% | 34.9% / 11.1% / 41.7% | 58.1% / 38.9% / 66.7% | **65.1% / 50.0% / 73.4%** |
| Hard-Dev 60 (Full / MemAll / MacroHardF1) | 90.0% / 94.2% / 93.3% | 50.0% / 83.1% / 62.4% | 80.0% / 89.7% / 74.5% | **95.0% / 95.5% / 93.4%** | 90.0% / 94.8% / 92.7% |
| Dutch Hard 8F (Full / MacroHardF1) | 50.0% / 69.6% | 62.5% / 77.8% | — | **100.0% / 100.0%** | **100.0% / 100.0%** (24/24 across 3 reps) |
| Hebrew 10F / English 10F (MemAll) | — | 70.0% / 70.0% | — | 90.0% / **100.0%** | **90.0%** / 90.0% |

## Considered Options

- **Pure Jev-only Clause-First v2 (Demo A):** Eliminates LLM dependency, but
  collapsed on literary prose and hard constructions (*Zauberberg* 30.8% Clear,
  0% ≥20w; UD literary 30.2%; `hard-dev` 50.0%). Rejected: local Noul/Choice
  probes without global clause/phrase structure hit a hard accuracy ceiling.
- **Confidence Cascade (Jev v2 → `gpt-6-sol` escalation):** Degraded `hard-dev`
  to 55% and cost more than running the proposer directly due to wasted first-pass
  jev tokens and miscalibrated routing triggers. Rejected.
- **Proposer without Jev Rule-Auditor (`--no-audit`):** Dropped multi-piece
  membership (−6.1 pp), discontinuous accuracy (−6.4 pp), and MacroHardF1
  (−3.0 pp) on *Zauberberg* because the proposer over-attaches adjunct
  prepositions and state participles without formal Dumcorpus Rule checks.
  Rejected.
- **Reasoning proposer default (`gpt-6-sol` / `gpt-6-luna` with `effort: "low"`):**
  Gains +23–30 pp on UD literary and +10–15 pp on `hard-dev` over
  `effort: "none"`, and remains one configuration override away via
  `SegmentProposerConfiguration`, but 65% full-sentence pass on UD literary is
  still below the bar for paying reasoning latency/cost by default while
  alternative modeling approaches are explored in parallel.
- **Reusing resolution's `Luna` service:** Conflates writing-model settings with
  segmentation's proposer settings and breaks the type boundary that keeps
  `segment.inUnits` isolated from writing prompts. Rejected.

## Consequences

- `operations.segment.inUnits` requires `Jev | SegmentProposer` (still never
  resolution's `Luna`). `DumgenLive` builds `SegmentProposer` over the host's
  `LunaTransport` with `SegmentProposerConfiguration` (default `gpt-6-luna`,
  `effort: "none"`), or `SegmentProposer.disabled` when
  `segmentProposer: "disabled"` is passed (e.g., deployments or tests without
  `OPENAI_API_KEY`).
- `src/segment/` stays pure and transport-free (no `luna.js`, `LunaAsk`, or
  `node:*` imports); `SegmentProposer` lives outside `src/segment/` in
  `src/proposer-call.ts`.
- All 20 legacy 18-stage German unit-stage files move out of `src/segment/de/`
  into `lab/segmentation/de/legacy/` so historical `#762` lab arms and
  attribution scripts keep working without cluttering production.
- Adding a new language to `segment.inUnits` requires only a declarative
  `LanguageSegmentationProfile<L>` and a ~20-line `units.ts` wrapper — as
  demonstrated by `de`, `nl`, `he`, and `en` sharing one engine.
