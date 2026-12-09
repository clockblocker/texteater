---
status: accepted
---

# Author German closed-class inventories and route choices

German applies the universal rules for Authored Inventories
([ADR 0021](../0021-close-routes-in-dumgen-and-author-closed-class-inventories-in-dumcorpus.md)),
per-route Core Features
([ADR 0032](../0032-choose-core-features-per-route-for-the-learner.md)),
article ownership
([ADR 0040](../0040-make-the-article-a-satellite-of-its-phrase-head.md)) and
Syncretisms
([ADR 0046](../0046-generate-a-syncretism-for-each-form-only-its-referent-resolves.md))
to German's closed classes, routes and inventories.

**German Authored Inventories and Closed Routes.** In German the Closed
Routes are Lexeme AUX, DET, PRON and PART; every German PART is authored, so
an unlisted PART is a Catalog Miss ([#876](https://github.com/clockblocker/texteater/issues/876)).
German Authored Inventories in `dumcorpus` cover:

- AUX Readings, including drill-down periphrastic `würde`, `haben zu`, `sein
  zu` and `sein am` ([#620](https://github.com/clockblocker/texteater/issues/620))
- PRON and DET pillar cells and stems, plus the reflexivity unit `sich`
- pronominal adverbs (`da(r)-`, `wo(r)-`, `hier-`) and reciprocal pronominal
  adverbs (`miteinander`, `aufeinander`, `voneinander`)
- interrogative/relative w-adverbs (`wo`, `wohin`, `woher`, `wann`, `wie`,
  `warum`, `wieso`, `weshalb`, `weswegen`), demonstratives (`da`, `hier`,
  `dort`, `dann`, `damals`, `so`), directionals (`dahin`, `daher`, `hierhin`,
  `hierher`, `dorthin`, `dorther`), `her-`/`hin-` adverbs (with colloquial
  `raus`, `rein`, `rüber`, `runter`, `rauf`, `ran` as Shorthands), `irgend-`
  adverbs, negative adverbs (`nie`, `niemals`, `nirgends`, `nirgendwo`,
  `keineswegs`) and emphatic `selbst`/`selber`
- PART: negation `nicht`, infinitive `zu` and modal particles (`aber`, `auch`,
  `bloß`, `denn`, `doch`, `eben`, `eigentlich`, `einfach`, `einmal`, `etwa`,
  `halt`, `ja`, `mal`, `nur`, `ruhig`, `schon`, `vielleicht`, `wohl`)
- Fixed Population on Open ADP: the prepositions forming pronominal adverbs
  (`an`, `auf`, `aus`, `bei`, `durch`, `für`, `gegen`, `hinter`, `in`, `mit`,
  `nach`, `neben`, `über`, `um`, `unter`, `von`, `vor`, `zu`, `zwischen`),
  each with one generic Reading carrying its pronominal-adverb emoji plus
  gold-attested senses (`an` 📅, `zu` 👥)

**German inventory rulings**
([#595](https://github.com/clockblocker/texteater/issues/595)):

- `selbst` has 🫵 'oneself' and 😮 'even'; `selber` has 🫵.
- There is no DET `welch`, `mehr`, `manch`, `selber`, `wieviel` or
  `wievielte`.
- `damals` 🕰 is a demonstrative adverb; `darum` and `daher` have causal 🤔
  beside 🔄 and 🛫; reciprocal pronominal adverbs have one Reading each.
- PRON `ein wenig` has one Reading 🤏. PRON `beide` and PRON possessives have
  no weak forms (`der meine` is ADJ `meine`, `der meinige` ADJ `meinige`,
  `der eine` ADJ `eine`; `de/possessive-after-article`).
- Accepted cell alternates (`eins`, `keins`, `meins`, `dies`, `unsre`,
  genitive `jeden`, Acc/Dat `jemand`) are Licensed Variants. Bare PRON `viel`
  and `wenig` are Canonical spellings with no cell; `vieles`, `vielem` and
  `weniges` stay Canonical in their cells.
- AUX `hab` is Shorthand of `habe`; VERB `hab` is the Canonical imperative.
- Non-multiplicative adverbial `mal` (temporal/indefinite, iterative,
  sequential, scalar, alternating) is Shorthand of `ADV einmal`;
  multiplicative `mal` (*drei mal vier*) is Standard `ADV mal`; modal `mal`
  stays its own authored `PART` Lemma.
- `selben` in `am selben` is no spelling of `derselbe`: `[m, selben]` attests
  `derselbe` Full with `m` standing for `dem-`, and the noun owns no article.

**German pronominal adverbs and series markers.** A German pronominal adverb
(`darauf`, `dafür`, `damit`, `wo(r)-`, `hier-`) or reciprocal pronominal
adverb (`miteinander`, `aufeinander`) is a single-member ADV Lexeme, never a
governed member of its governor and never split into ADP + PRON (except where
it realizes a Locution's fixed preposition, [de/ADR-0007](./0007-store-a-german-surface-in-base-order-and-project-its-slots.md)).
A split pronominal adverb (*Da weiß ich nichts von*, *Wo gehst du hin?*) is
one two-member ADV target (`de/split-adverb-is-one-target`). Each `wo(r)-`
and w-adverb is one Lemma with interrogative and relative Readings; German
ADV carries no `pronType`.

Series markers on German authored adverbs, pronouns and determiners:
interrogative ❓, relative 🧩, `irgend-` ❔, negative 🚫, total 🌐, reciprocal
🤝 (before the preposition's emoji: `miteinander` 🤝🔗, `aufeinander` 🤝🔝),
and perfect auxiliaries `haben`/`sein` 🏁. Demonstratives and `hier-` forms
take no series marker (`dann`/temporal `da` 🕰, `so` 🔧, causal `darum`/`daher`
🤔). Place is 📍, time 🕰 (not ⏰), manner 🔧; 🔗 belongs to infinitive `zu`
and `mit`; PRON/DET `beide` is 2⃣.

**German route and Core Feature choices.**

- Pure labels dropped: no German route carries `abbr`, `numType` (DET, ADJ,
  ADV, NUM, SYM), `definite` on article cells, `extPos` on DET, ADJ `variant`,
  NOUN `hyph` or PUNCT `punctType`.
- German DET: `der` and `ein` are pillars (one Lemma per Paradigm Cell, no
  Surface inflection; `ein` has no plural); all other determiners are stems.
  Interrogative and relative `welcher` are two Lemmas; exclamative `welch` is
  Reading ❗ of interrogative `welcher` (no `Exc`). `wie viel` is ADV `wie` +
  DET `viel`; `wievielte` is ADJ; `selbst`/`selber` are ADV (no `Emp`).
- German DET/PRON stems: Canonical Form is Nom.Masc.Sg (or Nom.Plur for
  plural-cited `einige`, `beide`; bare for `viel`, `wenig`). Uninflected
  `manch`, `welch`, `viel`, `all` spell their stem without a cell. DET
  `mehr`/`weniger` are `Cmp` Surfaces of `viel`/`wenig`; standalone PRON
  `mehr`/`weniger` are PRON Lemmas (`de/canonical-form-is-the-headword`).
- German NOUN: gender sits in Core or on a singular Surface (adjectival
  person nouns like `der Reisende`), never both; plural-only nouns leave Core
  gender null. Free gender variation within one sense uses `{ mixed: [...] }`
  in catalog order (`Balg` `{ mixed: ["Masc", "Neut"] }`, `Cola` `{ mixed:
  ["Fem", "Neut"] }`), distinct from separate Lemmas (`der See` vs `die See`).
  Nominalized adjectives are capitalized NOUNs (`der Alte`, `das Gute`, §57);
  elided-noun adjectives stay lowercase ADJ (`den roten`, §58.1).
- German PROPN gender: surnames, initials, full names, coined names
  (*Odradek*) and unestablished brands (*eBay*) have null Core gender and mark
  Surface gender in the singular when an owned article or agreeing adjective
  shows it (`der junge Schwarzkopf`); first names, places, rivers,
  established brands and work titles (*„Tonio Kröger“* Masc) fix Core gender
  ([#743](https://github.com/clockblocker/texteater/issues/743)).
- German PRON: [de/ADR-0005](./0005-identify-german-pronouns-by-pillar-stem-and-referent.md).
- German ADP: Lexeme ADP has empty Core (no `adpType`, `Circ`, `partType:
  Vbp` or `extPos: ADV`); positions live in the German ADP Case Table
  ([de/ADR-0009](./0009-define-german-valency-complements-adp-case-table-and-reflexive-rules.md)).
- German PART: Core names exactly one type — `polarity: Neg`, `partType: Inf`
  or `partType: Mod` ([#734](https://github.com/clockblocker/texteater/issues/734)).
- German article display and derivation: only forms of `der` and `ein` (plus
  fused/shortened pieces) are articles; `derselbe`/`derjenige` hold their own
  article inside; noun headers show `der`/`die`/`das` from Lemma gender (`die`
  for plural-only); dumcorpus derives each owned/shared article to its DET
  cell.
- German grammatical navigation: in German pillar navigation, a plural cell's
  unmarked gender counts as marked so singular-to-plural and plural-to-singular
  moves stay reachable ([ADR 0032](../0032-choose-core-features-per-route-for-the-learner.md)).

**German Syncretism generation.** German PRON allows both Lemma Syncretisms
and Surface Syncretisms. Pillar groups share spelling (case-folded) and all
Core Features except gender, number and politeness; every closed subset of
two or more cells gets a generated Lemma Syncretism (accusative `sie` gets
3sg Fem/3pl, 3pl/formal, and all three; sentence-initial *Sie gingen* and
*Ihnen kann es keiner recht machen* attest 3pl-or-formal). Stem PRON Surfaces
sharing spelling, case and number and differing only in gender (`jedem`,
`keinem`, `manchem`, `diesem`, genitive `keines`) get generated Surface
Syncretisms open in gender alone ([#829](https://github.com/clockblocker/texteater/issues/829),
[#876](https://github.com/clockblocker/texteater/issues/876)).

## Considered Options

- Making German `der`/`ein` stem Lemmas by gender instead of pillars.
  Rejected: learners memorize the full case/number/gender grid directly rather
  than deriving forms from a stem.
- Representing German dual-gender nouns as a bare gender array or bare `Mixed`
  value instead of `{ mixed: [...] }`. Rejected: bare `Mixed` drops which two
  genders vary, and German's schema wraps mixed genders explicitly.
- Recording `adpType` or position on German ADP Core, Surface or Attestation.
  Rejected: the sentence shows whether an adposition precedes or follows its
  complement, and the German ADP Case Table already lists each adposition's
  allowed positions.
- Putting Core gender on every German proper noun (`#743`). Rejected: surnames
  and coined names take their gender from the person or referent in context
  rather than fixed lexical gender.
