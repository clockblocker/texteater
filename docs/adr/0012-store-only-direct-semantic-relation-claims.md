---
status: accepted
---

# Store only direct Semantic Relation claims

Durable Semantic Relation storage contains only canonical direct claims.
Symmetric, inverse, synonym-closure, substitution, and later-Reading effects
are read-time projections marked as inferred. Removing a direct claim therefore
removes its consequences without cleanup writes, while unresolved Unit Shadow
targets remain pending and produce no inferred edge.

**Per-language `RelationSpec` registry.** Universal relations and any
language-pack extensions (`DumrelLanguagePack.relations`) declare their
projection algebra through `RelationSpec`:

- `inverse: string | null`: the inverse relation projected onto closing targets,
  or `null` for one-way relations (e.g. a noun's `classifier`) that project no
  inverse edge.
- `substituteThroughSynonyms: boolean`: whether the relation propagates across
  exact-synonym components (`false` for near relations and lexical-pair
  counterparts such as `aspectPartner` or keigo registers).
- Optional `transitive` and endpoint Family/Kind constraints (`allowedFamilies`,
  `allowedSourceKinds`, `allowedTargetKinds`, generalizing `endonym`'s `PROPN`
  guard).

**Many-to-one inverses are strictly projection-only.** When two or more direct
relations project the same inverse (e.g. `honorific` → `neutral` and `humble` →
`neutral`), that inverse cannot be registered as a direct stored relation,
because inverting it back to a single direct orientation is ambiguous.

**Deterministic ordering.** Projected edges sort the ten universal relations
first in canonical order, followed by language-pack direct relations and their
inverses in declared order.
