---
status: accepted
---

# Attest articles and fused words Segment by Segment

A learner clicks a Segment, and the Segment's Attestation Membership leads to
its Attestation. Nothing sits between them: there is no click-result value
like the retired Selection. A fused word is one Segment per component
([Dumgen ADR 0004](../../battery/dumgen/docs/adr/0004-make-segment-the-one-clickable-dto-produced-at-intake.md)),
and every host stores Segments at that granularity.

**Member orthography.** A member is `Standard`, `Typo`, `Fused` or
`Shorthand`.

- `Fused`: the letters are one piece of a written word that holds several
  words (e.g., German `im`/`geht's`, English `'ll`/`n't`, Hebrew proclitics
  and suffixed pronouns).
- `Shorthand`: a standalone shortened spelling of one word (e.g., `'ne`,
  abbreviations such as `z.B.` and `e.g.`). When one spelling shortens several
  words, the sentence's meaning picks the target.
- A piece that is both shortened and attached is `Fused`.

**Reaching the Fusion.** A `Fused` member carries its Fusion value and the
index of the component it realizes. A component with no letters of its own,
such as the hidden article in Hebrew `בבית`, is listed on the Attestation that
owns it as the same pair, and it makes that Attestation's coverage Partial.
When matching visible Segments against a `Fusion` with zero-span components
(e.g. `ובבית` = `[ו, ב, ""(ה), בית]` across 3 visible Segments), visible spans
map to their true `Fusion.components` indices so clicking `בית` resolves to
component `3`. Every Fusion component belongs to exactly one Attestation. From
any piece, the learner can open the Fusion and see how the word breaks down.

**Explicit `fusionGroup` and whitespace-free scripts.** Adjacent
`ResolvableText` Segments belong to one fused word when they share a
`fusionGroup` id; adjacency without `fusionGroup` implies fusion only in
whitespace-separated scripts (`wordSeparation: "whitespace"`). Whitespace-free
scripts (`wordSeparation: "none"`, e.g. Japanese and Chinese) leave distinct
adjacent words separate while marking genuine boundary contractions
(`食べて` + `る` in `今食べてる`) with a shared `fusionGroup`. Mora-crossing
contractions whose boundary splits mid-mora (`食べちゃった` ← `食べてしまった`)
stay `Shorthand` or contracted verbal Surfaces rather than forced mid-mora
`Fusion` splits.

**Two-stage `FusionTable` (blind cutting vs. validation).** Deterministic
Stage-0 cutting (`splitClitic` / `splitProclitic`) runs only on entries with
`safeForBlindCut: true` (closed fusions, punctuation-marked clitics such as
`'s` or `-ка`, or explicit host allowlists such as Finnish `enkä`), so bare
Semitic proclitics (`ו`, `ב`, `מ`, `و`, `ب`, `ل`) never false-cut ordinary
words such as `מכתב`. Stage-2 validation (`fusedPieceAt`) validates arbitrary
`Proclitic* + Host + Enclitic*` stacks (`ובביתו`, `وبكتابهم`, `食べてる`,
`скажи-ка`) produced by morphological or LLM segmentation, and
`AbbreviationEntry.marker` (`"Dot" | "Gershayim" | "Geresh" | "None"`) supports
multi-script abbreviations (`z.B.`, `т.д.`, `צה״ל`, `וכו׳`).

**The Head of its phrase owns the article.** The article is a member of the
Attestation of its phrase's Head, so clicking it opens the Head, and any
article DET identity is derived
([ADR 0019](./0019-select-grammatical-alternatives-from-reviewed-members.md),
[ADR 0032](./0032-choose-core-features-per-route-for-the-learner.md)). The
Head is the noun or, when the noun is elided, the word standing in for it
(`[the, rich]`, `[den, roten]`). Agreement between the article and its Head is
checked on the Attestation in `dumcorpus`
([ADR 0041](./0041-judge-dumling-fields-by-the-learner-and-by-classification.md)).
`normalizedSurface` is the noun's own letters in every language, and
Grundform ignores the article.
[ADR 0040](./0040-make-the-article-a-satellite-of-its-phrase-head.md) decides
which words are articles and how a host displays them.

`articleEvidence` names every article of a Head: `Owned` points at the
article member; `Shared` holds an article the Head does not own (e.g., a
coordinated second noun sharing one opening article); `Hidden` points at a
Fusion component with no letters of its own (e.g., Hebrew `בבית` with hidden
`ה`).

A proper noun canonically cited with its article (`the Netherlands`, `הירדן`,
`die Schweiz`) carries the Core Feature `article: Definite`, part of the
Lemma's identity. A proper noun cited bare (`Berlin`, `Anna`) has no
`article` feature and owns any article it takes in a sentence.

**Where the article stands and clicking a piece.** A Head owns the article
that opens its phrase across adjectives and numerals (`the big house`, `Die
drei Mädchen`), normalized to lowercase like any closed-class word. A click on
a fused piece resolves to the unit that owns that piece, never to the whole
written word. One Fusion can supply two Attestations (e.g., preposition +
article), or a multiword Locution may own multiple pieces of a fused word.

**What segmentation splits off is a syntactic word.** Each piece resolves to
a Lexeme of its own Kind, never a Morpheme. Clitic is not a Morpheme Kind in
any language: the term describes how a word attaches, not a kind of morph.

- **German:** [de/ADR-0010](./de/0010-classify-german-phrasemes-fusions-and-constituents.md)
  decides German contractions (`im`, `aufs`), apostrophe attachment
  (`geht's`), Shorthands (`'ne`, `raus`, `wo`) and infixed `zu` (`abzuspannen`).
- **English:** `'ll` is AUX `will`; `'s` is AUX `be`/`have`, or PRON `us` in
  `let's`; `n't` is PART `not`. Possessive `'s` is its own PART Lemma
  attaching to a phrase (`the king of England's hat`; plural `boys'` is
  `boys` + `'` standing for `'s`).
- **Hebrew:** `ב`, `ל`, `כ`, `מ` are ADP, `ו` is CCONJ, and `ש` is SCONJ. `ה`
  is the article of the noun or adjective it prefixes (`הבית הגדול`, recorded
  via `definite`), and SCONJ where it introduces a relative participle (`האיש
  הנמצא בבית`). A pronoun suffix splits like `'s`: `לי` is ADP `ל` plus a
  pronoun piece, whose Lemma belongs to the Hebrew owner.

## Considered Options

- Keeping a fused article outside the noun with Partial coverage (ADRs 0003
  and 0004). Rejected: clicking the article piece led nowhere, and one Fusion
  could not supply both a governor's preposition and a noun's article.
- Making a shortened article a Variant Surface. Rejected: every shortened
  article would multiply the noun's Surfaces; shortening is a fact about the
  written occurrence, so it belongs on the member.
- Keeping the Hebrew article as its own DET unit, as the HTB treebank does.
  Rejected: the hidden `ה` in `בבית` has no letters, so it could have no
  Attestation.

## Consequences

- This supersedes the `im Wald` paragraphs of
  [ADR 0003](./0003-attestation-supersedes-selection-and-owns-realization-coverage.md)
  and the rule that `normalizedSurface` prepends the recovered article. It
  amends [ADR 0027](./0027-retire-the-construction-family.md) with the
  `Shorthand` orthography and the Fusion reference on a `Fused` member.
- Dumgen's noun-article resolution treats a fused article as an owned member,
  and English does not treat possessive `'s` as noun inflection.
- tf-demo stores Segments at piece granularity, so a stored Segment doesn't
  wait for every piece of its word before joining a unit.
