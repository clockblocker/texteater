---
status: accepted
---

# Generate a Syncretism for each form only its referent resolves

Some closed-class forms spell several Paradigm Cells that only the referent
tells apart. When a language keeps each cell as a distinct unit so sentences
that name the referent can record it, occurrences where neither the sentence
nor its surrounding Referent Context settles the referent need a unit that
guesses no cell.

**A Syncretism is one spelling of units only the referent tells apart.** It
is that unit with two more fields:

```ts
type Syncretism<U extends "Lemma" | "Surface", L, F, K> = Unit<U, L, F, K> & {
	syncretic: [FeatureName, ...FeatureName[]];
	syncretized: [Unit<U, L, F, K>, Unit<U, L, F, K>, ...Unit<U, L, F, K>[]];
};
```

- `syncretized` holds its units by value. They share the route and the
  Canonical Form, compared through the language's `canonicalFormKey`. They
  are distinct, listed in identity order, and none is a Syncretism. The
  Syncretism is spelled as one of them.
- Its features keep the values its units agree on and are null where they
  disagree, and `syncretic` names those features in alphabetical order.
  Dumling checks both against the units. No other unit has `syncretic`.
- Without `syncretized` it is still a valid unit, and that view is what a
  classifier answers and a checker reads. The `syncretic` list keeps the view
  exact even where a feature is binary/nullable and null alone would collide
  with a plain cell.
- Its identity is a Lemma's identity plus its `syncretic` list, and its units
  are not part of it. The view and the whole Syncretism share one identity,
  so an answer finds its Syncretism without a lookup table, and no Syncretism
  shares an identity with a unit, which has no list.
- A Lemma Syncretism has Readings like any Lemma, and a Surface, Reading or
  Attestation may name it wherever it names a Lemma. Reading and Attestation
  have no Syncretism of their own: Emoji Descriptions tell a Lemma's Readings
  apart ([ADR 0031](./0031-resolve-readings-through-the-emoji-description-alone.md)),
  and an occurrence attests one unit.
- A Surface Syncretism stands for Surfaces of one Lemma that only the
  referent tells apart. Its units share the Lemma, the form compared through
  `canonicalFormKey`, the spelling and the Surface features, and are listed in
  key order: Lemma identity, form, then marked inflectional features. Its
  inflectional features keep the values its units agree on, and `syncretic`
  names the inflectional features they disagree on. It names one Lemma, so it
  adds no Reading and no Knowledge.

A route accepts Syncretisms only where its schema allows them.

**Dumcorpus generates every Syncretism per language, and nobody authors one.**
Each language that allows Syncretisms generates them from its Authored
Inventory
([ADR 0021](./0021-close-routes-in-dumgen-and-author-closed-class-inventories-in-dumcorpus.md)).
Each closed subset of two or more units in a referent-ambiguous group gets a
Syncretism — a subset is closed when every unit of the group that has the
subset's shared values belongs to it — so a Syncretism's units follow
deterministically from its identity. A Syncretism's Reading takes the Emoji Description its units share
(generation fails if they differ); its Knowledge joins theirs, with an
authored definition replacing the joined one where needed. For German's PRON
pillar and stem Syncretism groups, see
[de/ADR-0008](./de/0008-author-german-closed-class-inventories-and-route-choices.md)
and [de/ADR-0005](./de/0005-identify-german-pronouns-by-pillar-stem-and-referent.md).

**A referent no text settles attests the Syncretism.** When neither the
sentence nor its Referent Context settles the referent, the occurrence
attests the Syncretism of the cells still possible, and no cell is guessed. A
Spec Record judges by its own sentence and stores the whole Syncretism.

**Navigation reaches only cells.** Grammatical navigation never uses null as
a wildcard and never lands on a Syncretism; a Syncretism is reached from its
units' Notes.

## Considered Options

- Always picking the most probable cell when no text settles the referent.
  Rejected: shows the learner a gloss the text does not support and scores
  classifiers on guesses.
- Collapsing ambiguous cells into one cell with null features or a Core value
  set. Rejected: erases settled referents and breaks literal Core comparison
  in navigation.
- Listing candidate cells on the Attestation. Rejected: leaves the open case
  without a Reading or Knowledge and repeats the list on every occurrence.
- Authoring Syncretisms by hand. Rejected: the cells hold every fact a
  Syncretism needs, and generation keeps the two in step.

## Consequences

- Amends [ADR 0002](./0002-lemma-is-grammatical-identity-and-reading-is-semantic-identity.md):
  a Syncretism's identity includes its `syncretic` list.
- Amends [ADR 0032](./0032-choose-core-features-per-route-for-the-learner.md)
  and [de/ADR-0005](./de/0005-identify-german-pronouns-by-pillar-stem-and-referent.md):
  referent-ambiguous pillar cells and stem Surfaces use generated Syncretisms
  when context leaves the referent open.
