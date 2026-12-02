---
status: accepted
---

# Keep preposition government out of Lemma identity

A lexically governed preposition is valency, not identity. Dropping the
preposition leaves the same headword without its complement (`depend on` is
`depend`, `סמך על` is `סמך`, `warten auf` is `warten`), unlike a separable
prefix or phrasal particle that forms a distinct lexical item. No VERB Core
Feature `hasGovPrep` exists in any language, and no Kind has a
governed-preposition Core Feature. A lexical reflexive is valency too, never
part of Lemma identity
([ADR 0052](./0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md)).

Government lives in two places, neither of them the Lemma
([ADR 0034](./0034-store-valency-as-e-valbu-frames-on-the-reading.md)): the
Reading's Valency Frame holds the type-level claim, and the Attestation's
`valencyEvidence` names the member that realizes a slot in one occurrence.
The governed preposition stays an Attestation member of its governor (a VERB,
ADJ, NOUN or Locution), so clicking the governed preposition opens its
governor.

Language-specific adverbial compounds that combine a preposition with a
pro-form (such as German pronominal adverbs, reciprocal pronominal adverbs
and their series markers) are decided per language; for German, see
[de/ADR-0008](./de/0008-author-german-closed-class-inventories-and-route-choices.md)
and [de/ADR-0007](./de/0007-store-a-german-surface-in-base-order-and-project-its-slots.md).

## Consequences

- A word with and without its governed preposition is one Lemma, so senses
  distinguished by prepositional government are separate Readings under the
  Emoji Description, not separate Lemmas. A word with and without its lexical
  reflexive is one Lemma in the same way (ADR 0052).
