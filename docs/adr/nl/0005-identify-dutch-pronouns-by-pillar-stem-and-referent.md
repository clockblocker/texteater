---
status: accepted
---

# Identify Dutch pronouns by pillar, stem, and referent

Dutch nouns, articles, and adjectives carry zero productive grammatical case;
case survives only on personal pronouns (and formal relative/interrogative
genitives). Dutch applies the universal pillar/stem and Syncretism principles
([ADR 0032](../0032-choose-core-features-per-route-for-the-learner.md),
[ADR 0046](../0046-generate-a-syncretism-for-each-form-only-its-referent-resolves.md))
to `nl/Lexeme/PRON` as follows.

**Personal pronoun pillars.** Personal pronouns are pillar cells distinguished
by `person`, `number`, 3sg `gender` (`Masc` `hij`/`hem`, `Fem` `zij`/`haar`,
`Neut` `het`), formal `polite: "Form"` on 2sg `u` (Dutch `u` is 2sg, not 3pl),
and `case`:

- `Nom` (`ik`, `jij`, `u`, `hij`, `zij`, `het`, `wij`, `jullie`, `zij`)
- `Acc` (`mij`, `jou`, `u`, `hem`, `haar`, `het`, `ons`, `jullie`, `hen`)
- `Dat` (`hun` for prescriptive indirect-object *Ik geef hun een boek*, keeping
  `hen` `Acc` and `hun` `Dat` distinct in Core without colliding)

**Strong vs weak pronouns and clitics.** Apostrophe clitics (`'t`, `'m`, `'r`,
`d'r`, `'k`) are `Shorthand` members of their full Lemma
([ADR 0035](../0035-attest-articles-and-fused-words-segment-by-segment.md)).
Full-word unstressed weak pronouns (`je`, `me`, `we`, `ze`, `ie`) are authored
pillar cells carrying Core `variant: "Short"` (matching UD `nl_alpino`). Giving
weak forms their own pillar cells keeps `jij`/`je` distinct in Core and gives
`ze` a shared Canonical Form across 3sg Fem and 3pl so ADR 0046 Lemma
Syncretisms work cleanly for ambiguous *Ik zie ze* or *Ze komen*.

**Demonstrative, relative, interrogative, reflexive, and reciprocal pronouns.**

- Suppletive demonstratives (`deze`/`dit`, `die`/`dat`) and relatives
  (`die`/`dat`) are pillar cells carrying Core `gender` (`Com`/`Neut`) and
  `number` (`Sing`/`Plur`), with no `case`.
- `wie` and `wat` are stems (inherent person vs thing), with formal genitive
  `wiens`/`wier` as inflected `Gen` Surfaces (or invariant formal cells).
- Free `zich` (`person: "3"`, caseless) and one-word emphatic reflexives
  (`zichzelf`, `mezelf`, `jezelf`, `uzelf`, `onszelf`) are standalone `PRON`
  units. Lexical reflexive `zich`/`me`/`je`/`ons`/`jullie`/`u` joins its verb
  as a caseless `Reflexive` Slot member
  ([nl/ADR-0009](./0009-define-dutch-valency-complements-and-reflexive-rules.md)).
- Reciprocal `elkaar` (`pronType: "Rcp"`, Licensed Variant `mekaar`) is one
  invariant Lemma.

**Dutch Syncretisms.** `nl/Lexeme/PRON` enables Lemma Syncretisms for forms
that only their referent resolves: `zij` (3sg Fem Nom / 3pl Nom), `ze` (3sg Fem
/ 3pl in Nom and Acc), `die` (Com Sing / Plur), and `deze` (Com Sing / Plur).

## Considered Options

- Collapsing `hen` and `hun` into one `Acc` cell with a Variant tag. Rejected:
  standard Dutch distinguishes direct/prepositional `hen` from indirect-object
  `hun`, and using `Acc` vs `Dat` matches the existing `Case` feature pool
  cleanly.
- Making full-word weak pronouns (`je`, `me`, `we`, `ze`) `Shorthand` members
  of `jij`/`mij`/`wij`/`zij`/`haar`/`hen`. Rejected: unstressed `je`/`ze`/`we`
  are the unmarked default in Dutch, and ADR 0046 Lemma Syncretisms require
  syncretized cells (such as 3sg Fem and 3pl `ze`) to share one Canonical Form.
