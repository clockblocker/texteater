---
status: accepted
---

# Claim universal Semantic Relations and lexical-grammar counterparts

Reading Knowledge stores ten universal direct relations: seven dictionary-listed
lexical-semantic relations plus three non-substituting lexical-grammar
counterpart relations ([ADR 0059]). A Reading claims a lexical-semantic
relation only where a dictionary lists it for this sense and it holds for the
whole Reading. Generation, gold and review all draw the same lines between
neighbouring relations, and a dictionary listing is evidence that models and
reviewers can check. Their own sense of relatedness drifts.

- **Synonym**: means the same as the Reading in this meaning and can replace
  it. A register or regional difference neither demotes nor blocks a
  Synonym (`Mama`: `Mutter`, `Semmel`: `Brötchen`); those pragmatic properties
  live intrinsically on each Reading (`register`, `variety`, `attitude`,
  [ADR 0059]) rather than on the edge. An evaluative attitude (`Pejorative`)
  demotes a pair to Near Synonym so neutral Synonym closure never spreads
  evaluation (`Kind`: `Balg`). A dictionary's gloss is no synonym listing.
- **Near Synonym**: means nearly the same, with a real difference of
  meaning, scope, attitude or perspective (`Pfote`: `Tatze`, which only larger
  predators have).
- **Antonym**: the direct opposite, as a dictionary lists it, never one
  read off a definition's negation.
- **Near Antonym**: a conventional contrast short of a direct opposite,
  never just another member of the same set.
- **Converse**: symmetric equal-valence role swap of the same event (`kaufen` ↔
  `verkaufen`, `geben` ↔ `bekommen`, `貸す` ↔ `借りる`, `קנה` ↔ `מכר`).
  Symmetric, non-transitive, `substituteThroughSynonyms: false`.
- **Causative Of (`causativeOf` → projected `baseVerbOf`)**: asymmetric
  same-root valence-raising pair linking a causative/transitive Reading to its
  base Reading — including causatives of already-transitive bases (`tränken` →
  `trinken`, `legen` → `liegen`, `見せる` → `見る`, `開ける` → `開く`,
  `поить` → `пить`, `syöttää` → `syödä`, `عَلَّمَ` → `عَلِمَ`, `לימד` → `למד`).
  Non-transitive, `substituteThroughSynonyms: false`. Takes precedence over
  `converse` whenever both could apply so one pair never emits duplicate
  relations.
- **Passive Of (`passiveOf` → projected `activeOf`)**: asymmetric lexicalized
  passive counterpart (enabled for languages with lexicalized passive voices
  such as Hebrew `PAAL↔NIFAL`/`PIEL↔PUAL`/`HIFIL↔HUFAL`, Russian imperfective
  `-ся` passives, and Arabic; disabled in German policy). Non-transitive,
  `substituteThroughSynonyms: false`.
- **Hypernym**: a broader category that the dictionary lists as the
  Reading's Oberbegriff, stored on the narrower Reading. A definition's
  genus does not count, and neither does a catch-all such as `Person` or
  `Gegenstand`.
- **Holonym**: a whole the Reading is a part, member or substance of,
  stored on the part (`Pfote`: `Tier`). A broader category is a Hypernym,
  not a Holonym.
- **Endonym**: the local name of the place a PROPN Reading names, stored
  on the name from outside (`Pressburg`: `Bratislava`). Only a PROPN
  Reading stores one, and each target is a PROPN Lemma.

Hyponym, Meronym, Exonym, Base Verb Of and Active Of are never stored. They are
projected from Hypernym, Holonym, Endonym, Causative Of and Passive Of
([ADR 0012]). Synonym is symmetric and transitive, and Antonym, Hypernym,
Holonym and Endonym carry across a Synonym. Antonym is symmetric but not
transitive. Near Synonym, Near Antonym, Converse, Causative Of and Passive Of
are never transitive and never carry across a Synonym.

Register, variety and attitude stay out of Synonym closure and live
intrinsically on each Reading ([ADR 0059]) so exact synonym components stay
clean while learners still see register/variety/attitude warnings on every Card,
Relation row and Lens ([#884](https://github.com/clockblocker/texteater/issues/884),
[#1017](https://github.com/clockblocker/texteater/issues/1017)).

The German evidence, which is Duden, DWDS or OpenThesaurus with at most
three claims per relation, is the dumcorpus Rule
`de/relations-need-a-dictionary`, together with its boundary records. Which
relations a route requests is the Knowledge Policy ([Dumrel ADR 0001]). The
relation space is [ADR 0020], target modes are [ADR 0011], and pragmatic
metadata plus Structural Lenses are [ADR 0059].

[ADR 0011]: ../../../../docs/adr/0011-use-reading-owned-lemma-targeted-semantic-relations.md
[ADR 0012]: ../../../../docs/adr/0012-store-only-direct-semantic-relation-claims.md
[ADR 0020]: ../../../../docs/adr/0020-keep-semantic-relations-inside-one-family.md
[ADR 0059]: ../../../../docs/adr/0059-enrich-knowledge-relations-and-structural-lenses.md
[Dumrel ADR 0001]: ./0001-keep-dumrel-ownerless-and-pure.md
