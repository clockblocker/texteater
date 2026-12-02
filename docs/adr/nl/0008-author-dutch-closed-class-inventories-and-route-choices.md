---
status: accepted
---

# Author Dutch closed-class inventories and route choices

Dutch applies the universal rules for Authored Inventories
([ADR 0021](../0021-close-routes-in-dumgen-and-author-closed-class-inventories-in-dumcorpus.md)),
per-route Core Features
([ADR 0032](../0032-choose-core-features-per-route-for-the-learner.md)),
article ownership
([ADR 0040](../0040-make-the-article-a-satellite-of-its-phrase-head.md)), and
Syncretisms
([ADR 0046](../0046-generate-a-syncretism-for-each-form-only-its-referent-resolves.md))
to Dutch's closed classes, routes, and inventories.

**Closed Routes and Authored Inventories.** In Dutch the Closed Routes are
`nl/Lexeme/AUX`, `nl/Lexeme/DET`, `nl/Lexeme/PRON`, and `nl/Lexeme/PART`. Every
Dutch `PART` is authored, so an unlisted `PART` is a Catalog Miss. Dutch
Authored Inventories in `dumcorpus` cover:

- `AUX` Readings (`hebben`, `zijn`, `worden`, `zullen`, `krijgen`, `laten`;
  [nl/ADR-0002](./0002-treat-dutch-modals-as-verbs-and-confine-aux-to-grammar-readings.md))
- `DET` pillar cells (`de`, `het`, `een`, `geen`, `deze`/`dit`, `die`/`dat`)
  and stems (possessives `mijn`/`jouw`/`uw`/`zijn`/`haar`/`ons`/`jullie`/`hun`,
  quantifiers `al`/`elk`/`ieder`/`sommig`/`enkel`/`enig`/`veel`/`weinig`/`beide`/`menig`,
  interrogative/relative `welk`)
- `PRON` pillar cells (including `variant: "Short"` weak pronouns), stems,
  reflexives (`zich`, `*-zelf`), `elkaar`, and the reflexivity drill-down unit
  `zich` ([nl/ADR-0005](./0005-identify-dutch-pronouns-by-pillar-stem-and-referent.md))
- `PART`: negation `niet` (`polarity: "Neg"`), infinitive `te` (`partType:
  "Inf"`), and modal/discourse particles (`partType: "Mod"`: `maar`, `eens`,
  `even`, `toch`, `wel`, `hoor`, `nou`, `gewoon`, `eigenlijk`, `immers`, `al`,
  `pas`, `nog`, `soms`, `dan`, `vast`); answer words (`ja`, `nee`, `jawel`) are
  `INTJ` (`partType: "Res"`)
- `ADV`: standalone `er` (existential, locative, quantitative), pronominal
  adverbs (`er-`, `daar-`, `hier-`, `waar-` + preposition, with `mee` for
  `met` and `toe` for `tot`), demonstratives (`daar`, `hier`, `dan`, `toen`,
  `zo`), interrogatives/relatives (`waar`, `wanneer`, `hoe`, `waarom`),
  negatives (`nooit`, `nergens`), and emphatic `zelf`
- Fixed Population on Open `ADP`: core prepositions forming pronominal adverbs
  (`aan`, `achter`, `bij`, `binnen`, `boven`, `buiten`, `door`, `in`, `langs`,
  `met`, `na`, `naar`, `naast`, `om`, `onder`, `op`, `over`, `rond`, `tegen`,
  `tegenover`, `tot`, `tussen`, `uit`, `van`, `voor`, `zonder`)

**Dutch route and Core Feature choices.**

- **Normalization.** Canonical form folding applies NFC,
  `toLocaleLowerCase("nl")`, and folds Unicode digraph ligatures `Ĳ`/`ĳ`
  (`\u0132`/`\u0133`) to `ij` so ligature and two-letter spellings share one
  identity.
- **`NOUN` gender.** Core `gender` is `"Com"` (`de`), `"Neut"` (`het`),
  `{ mixed: ["Com", "Neut"] }` for free dual-gender nouns (*de/het matras*,
  *de/het aanrecht*, *de/het soort*), or `null` for pluralia tantum (*hersenen*,
  *kosten*, *ouders*). Meaning-split gender homonyms (*de punt* vs *het punt*,
  *de pad* vs *het pad*) are separate Lemmas. Noun Surfaces carry `number` only
  (no Surface gender). Noun headers display `de`, `het`, or `de/het` from Core
  gender (`de` for plural-only).
- **`PROPN` gender and articles.** Proper nouns cited with a definite article
  (*de Rijn*, *de Nederlanden*, *het Verenigd Koninkrijk*) carry Core
  `article: "Definite"` and Core `gender: "Com" | "Neut"`. Names without fixed
  lexical gender leave Core `gender: null` and may mark singular Surface
  `gender` when an owned article shows it.
- **`ADJ` inflection.** Core carries `comparable: "Yes" | null`
  ([ADR 0042](../0042-record-comparability-on-adv-and-adj-lemmas.md)). Surface
  carries `{ degree, definite, gender, number, case }` (`definite: "Def" |
  "Ind"`, `gender: "Com" | "Neut"`, `number: "Sing" | "Plur"`, `case: "Par" |
  null` for partitive `-s` in *iets moois*, *niets bijzonders*) so bare
  (`groot`), inflected `-e` (`grote`), and partitive (`groots`) forms are
  distinguished cleanly without inventing language-specific features.
- **Articles and `articleEvidence`.** Only `de`, `het`, and `een` (plus
  `Shorthand` `'t`, `'n` and `Fused` `'n` inside `zo'n`) are articles derived
  to `DET` cells; `NOUN`, `PROPN`, `ADJ`, `NUM`, `PRON`, and `Locution/NOUN`
  own their article via `articleEvidence`.
- **Pronominal adverbs (`erop`, `daarmee`, `waarover`).** Joined pronominal
  adverbs are single-member `ADV` Lexemes. Split occurrences (*Ik denk er vaak
  aan*, *Waar wacht je op?*) are one two-member `ADV` target and also satisfy
  their governing verb's `Preposition` `valencyEvidence` without adding a
  member to the verb. Dutch writes `met elkaar` as two words (`ADP` + `PRON`),
  so Dutch has no reciprocal pronominal adverbs.
- **`NUM` and `SYM`.** Carry empty feature bags (`featurelessBags`).

## Considered Options

- Dropping `definite`/`gender`/`number` from Dutch `ADJ` Surfaces and recording
  only a binary `inflected` flag. Rejected: reusing existing universal
  `definite`/`gender`/`number`/`case` features avoids adding a Dutch-only
  feature to the universal Feature Pool while cleanly capturing the exact
  *een groot huis* (`Ind` + `Neut` + `Sing`) vs *het grote huis* (`Def` +
  `Neut` + `Sing`) agreement rule and partitive `iets moois` (`Par`).
- Folding `Ĳ`/`ĳ` ligatures nowhere. Rejected: Dutch texts and OCR sources mix
  Unicode `Ĳ` (`U+0132`) with two-letter `IJ`; folding in `nlNormalization`
  prevents duplicate dictionary entries for the same word.
