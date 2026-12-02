---
status: accepted
---

# Classify Dutch phrasemes, fusions, and constituents

Dutch applies the universal phraseme split
([ADR 0039](../0039-split-phrasemes-into-locutions-and-sayings.md)) and
segment-by-segment fusion/shorthand attestation
([ADR 0035](../0035-attest-articles-and-fused-words-segment-by-segment.md))
with the following Dutch-specific rulings.

**Shorthands, clitics, and fusions.**

- **Standalone apostrophe clitics** (`'t` → `het`, `'n` → `een`, `'m` → `hem`,
  `'r` / `d'r` → `haar`/`er`, `'k` → `ik`, `'s` / `'ns` → `eens`, `m'n` →
  `mijn`, `z'n` → `zijn`) and standard abbreviations (`bijv.`/`bv.`, `d.w.z.`,
  `enz.`, `o.a.`, `m.a.w.`, `i.v.m.`, `t.o.v.`, `m.b.t.`, `n.a.v.`, `i.p.v.`,
  `ca.`, `nr.`) are `Shorthand` members of their full Lemma.
- **Multi-word contractions** (`zo'n` = `zo` + `'n` [`een`], `da's` = `dat` +
  `is`, `wat's` = `wat` + `is`, `daar's` = `daar` + `is`, `hier's` = `hier` +
  `is`, `er's` = `er` + `is`, and hyphenated/attached enclitic `-ie` = `hij`
  in *gaat-ie*, *heeft-ie*, *dat-ie*) are `Fused` members attested piece by
  piece. For `zo'n`, `'n` acts as the owned indefinite article of the following
  noun phrase.
- **Apostrophe plurals and genitives** (*auto's*, *baby's*, *foto's*,
  *collega's*, *Anna's*) are never split into clitic fusions.
- **Frozen case contractions** (`ten`, `ter` in *ten slotte*, *ten minste*,
  *ter plaatse*, *ter beschikking*) and **fixed `'s`-adverbials** (*'s
  morgens*, *'s ochtends*, *'s middags*, *'s avonds*, *'s nachts*, *'s
  winters*, *'s zomers*) stay unsplit as fixed words of their `Locution/ADV`
  (or `Locution/ADP` / `Locution/VERB`).
- **Superlative `het`** (*het snelst*, *het beste*, *het mooist*) is an unsplit
  `DegreeMarker` satellite of its `ADJ` or `ADV` (paralleling German `am`),
  never an owned noun article.

**Locutions and Sayings.**

- Dutch supports all 11 `Locution` Kinds (`ADJ`, `ADP`, `ADV`, `CCONJ`, `DET`,
  `INTJ`, `NOUN`, `NUM`, `PRON`, `SCONJ`, `VERB`), including correlative
  conjunctions (`of ... of`, `noch ... noch`, `zowel ... als`, `niet alleen ...
  maar ook`), infinitival subordinators (`om ... te`, `zonder ... te`, `door
  ... te`, `in plaats van ... te`), and fixed `ten`/`ter`/`'s` expressions.
- Copula combinations (`zijn`, `worden`, `blijven`, `lijken`, `schijnen`,
  `blijken` + predicative `ADJ`) are never Collocations.
- Dutch `Saying` classification follows F. A. Stoett (*Nederlandsche
  spreekwoorden, spreekwijzen, uitdrukkingen en gezegden*), *Van Dale Groot
  Spreekwoordenboek*, Onze Taal, and DBNL.

## Considered Options

- Treating `zo'n` as an unsplit `DET` Lexeme instead of a `Fused` contraction
  `zo` + `'n`. Rejected: `zo'n` behaves syntactically as `zo` + indefinite
  article `een` (`zo'n groot huis`, `Ind` + `Neut` + `Sing` bare adjective) and
  attesting `'n` as the owned article keeps article-agreement rules uniform.
- Splitting `'s morgens` into a relic genitive article `'s` (`des`) + `morgens`.
  Rejected: genitive `des` is dead in modern Dutch and learners memorize `'s
  morgens` as an indivisible adverbial Locution.
