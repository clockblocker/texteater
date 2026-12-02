---
status: accepted
---

# Make the article a satellite of its phrase's Head

[ADR 0035](./0035-attest-articles-and-fused-words-segment-by-segment.md) made
the article a member of its phrase Head's Attestation, so a click on an
article opens its Head. Common nouns in analytic-article languages carry no
`article` Surface feature; recording the article both as a member and as a
Surface feature split identical noun forms (`books` into three Surfaces) and
left elided-noun Heads without a rule.

**The article is a satellite, not a feature.** Analytic-article languages
(such as German, English and Dutch) put no `article` feature on common noun
Surfaces. A noun Surface is the noun's own form (`books` is one Surface). The
article is an Attestation member and the Attestation's `articleEvidence` names
it; no Member Role records it
([ADR 0041](./0041-judge-dumling-fields-by-the-learner-and-by-classification.md)).
`dumcorpus` checks agreement on the Attestation for each language (e.g.,
*a books* and *ein Häuser* fail).

**Which words are articles.** Each language defines its closed article set
(with fused and shortened pieces) — English `the` and `a`/`an`, Hebrew prefix
`ה`, German `der` and `ein`
([de/ADR-0008](./de/0008-author-german-closed-class-inventories-and-route-choices.md)).
Determiners that carry meaning of their own (`this`, `no`, `my`) stay DET
units, and homographs with other functions (`the` in *the more, the merrier*
as ADV) keep their own Lemmas.

**The Head of the phrase owns the article.** The Head is usually the noun,
and a noun (Lexeme or Locution `NOUN`) owns the article that opens its phrase
across adjectives and numerals (*This exam was a walk in the park* attests
`walk in the park` over `[a, walk, in, the, park]`). When the noun is elided,
the word standing in for it is the Head and owns the article (`[the, rich]`,
`[den, roten]`). A proper noun cited bare owns any article it takes in a
sentence; Core `article: Definite` stays only on names canonically cited with
their article (`the Netherlands`, `הירדן`, `die Schweiz`).

Hebrew marks definiteness morphologically on each word of the phrase via
`definite`, so its prefix `ה` belongs to the word it prefixes (`הבית הגדול`,
ADR 0035).

**Drilling down and display.** A click never resolves to an article's DET
Lemma. Where a language models articles as DET pillar cells, `dumcorpus`
derives the DET cell from the article's spelling and its Head's grammatical
coordinates
([ADR 0032](./0032-choose-core-features-per-route-for-the-learner.md)). Each
language's presentation decides whether a noun header shows an article (e.g.,
gendered articles from Lemma gender in German; no article in English).

**Shared and hidden articles.** An article serving two coordinated Heads
belongs to the closest one; the other records `Shared` article evidence with
Partial coverage. A zero-span fused article component (such as the hidden `ה`
of Hebrew `בבית`) records `Hidden` article evidence with Partial coverage.
Both apply to any Head, not only nouns.

**DegreeMarker.** A word marking an analytic comparative or superlative is a
satellite of the Lexeme whose degree it marks (`[most, beautiful]` Sup,
`[more, beautiful]` Cmp, German `[am, liebsten]` Sup). No Member Role records
it (ADR 0041); the Lexeme's Surface carries the degree. The Hebrew owner
decides whether `הכי` and `יותר` are DegreeMarkers and whether noun `definite`
survives beyond the construct state.

For German-specific article, nominalized-adjective, proper-noun gender and
superlative `am` rules, see
[de/ADR-0008](./de/0008-author-german-closed-class-inventories-and-route-choices.md)
and [de/ADR-0010](./de/0010-classify-german-phrasemes-fusions-and-constituents.md).

## Considered Options

- Keeping `article` on the Surface (ADR 0035) or moving it to the Attestation
  as a feature. Rejected: duplicated the article member and multiplied
  identical Surfaces.
- Making an article without a noun a standalone DET. Rejected: clicking an
  article teaches little and splits elided-noun agreement pairs.
- Making elided-noun phrases (`the rich`) or analytic superlatives (`most
  beautiful`) Locutions. Rejected: each has one Head and belongs to
  productive grammatical inflection.

## Consequences

- Amends ADR 0035's noun-article section, adds `DegreeMarker` to the
  satellites of [ADR 0039](./0039-split-phrasemes-into-locutions-and-sayings.md),
  and amends ADR 0032's article derivation to read the article member instead
  of a noun Surface feature.
- Analytic-article noun schemas carry no `article` feature; `dumcorpus`
  enforces per-language article agreement on the Attestation.
