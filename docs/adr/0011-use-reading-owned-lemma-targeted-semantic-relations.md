---
status: accepted
---

# Use Reading-owned Semantic Relations with Sense-Safe Targets

A Semantic Relation is a direct claim stored on one exact source Reading. This
keeps relation Knowledge Reading-owned. ADR 0012 owns storage orientation, and
[ADR 0059](./0059-enrich-knowledge-relations-and-structural-lenses.md) owns the
3-step Shadow Promotion Funnel and Structural Lenses built on top of these
edges.

**Target modes.** A Reading's semantic relations may target exact **Readings**,
unambiguous **Lemmas**, or pending **Unit Shadows**, and a single Reading may
mix resolved exact Reading targets alongside pending Shadow targets in one
relation bucket. Reading Target Mode applies to **all** direct relations (not
only `synonym`) so polysemous targets never lose reciprocal or inferred edges
when a second Reading arrives. Projections and navigation preserve the chosen
endpoint kind, so an exact target never expands by accident to every Reading of
a Lemma.

**Projections close only over links that reach exactly one Reading**: an exact
Reading target, or a Lemma target whose Lemma has exactly one Reading. The
count covers every Reading of the Lemma, not only those one projection loads.
On a homonymous Lemma, a Lemma-targeted claim stays a direct edge with no
inverse, synonym component or substitution, so `Burg` 🏰 synonym `Schloss` does
not give `Burg` the hypernym of `Schloss` 🔒. Exact Reading targets bypass this
polysemy cliff across all direct relations (`synonym`, `antonym`, `converse`,
`causativeOf`, `passiveOf`, `hypernym`, `holonym`, and pack `RelationSpec`s),
while `hypernym` remains 1-hop on Reading Cards.

**Narrowed Pending Shadows keep `shadows` core-free.** A generated relation
whose target is not yet linked to a verified Reading stores a
`PendingSemanticRelation` pointing to a core-free `UnitShadow` (language,
Family, Kind, and Canonical Form, shared cleanly with Constituent Formations so
`shadows` never fragments). Optional disambiguating hints —
`coreFeaturesFilter`, `displayFormHint`, `senseGlossHint`, and
`rejectedReadingKeys` — live on `PendingSemanticRelation`.

**The match and promotion rules.** Synchronous `resolveShadow(shadow, lemmas)`
remains pure and sense-free for Lemma-targeted links and Constituent Shadows:
it returns a `Lemma` Link Target when exactly one stored Lemma matches
`(language, family, kind, canonicalFormKey)` and the Shadow's `Spelling` Link
Target otherwise. Open Tier-2 Pending Semantic Relations never auto-close into
an exact `Reading` on `readingCount === 1` alone; instead they promote through
the bounded 3-step funnel in
[ADR 0059](./0059-enrich-knowledge-relations-and-structural-lenses.md) (closed-
class $0 exact resolution → $0 `coreFeaturesFilter` + pack
`displayFormCompatible` pre-filter → batched `jev` sense verification capped at
`K = 10` per arrival, recording rejects in `rejectedReadingKeys`).

**The relation keeps its Shadow until promoted.** While pending, the record has
no `resolvedLemma` or `resolvedReading` and the source holds no direct claim.
When resolved to a Lemma (or promoted to a Reading), the source Reading's
Knowledge holds the direct claim to that target and hosts listing pending
Shadow references skip resolved records.

**Lemma changes re-evaluate Lemma-mode Shadows in the same plan.**
Re-evaluation reads only the record's Shadow (plus any `coreFeaturesFilter`),
never its previous resolution. A unique match resolves to that Lemma, and
anything else goes back to pending. The source's claim moves with the record:

- der See alone: an unfiltered relation to `See` resolves to der See;
- die See added: an unfiltered Shadow retracts its claim on der See and goes
  back to pending, whereas a Shadow carrying `coreFeaturesFilter: { gender:
  "Masc" }` or an exact Reading target stays resolved;
- die See removed: an unfiltered Shadow's claim on der See comes back.

Every plan that creates a Lemma re-evaluates the stored Shadows it matches:
`addNewNote`, and `ensureReadingEntry` when it creates its Reading's Lemma.
A Lemma leaves the dictionary in two ways. Its host removes it, as when a
user deletes its note or tf-demo prunes one; the host then plans
`reevaluateShadows` with the removed Lemmas, in the commit that removes them
or right after. Or Dumdict's `removeOccurrence` removes it with its last
Reading ([ADR 0043](./0043-correct-identity-by-moving-occurrences.md)) and
lists it among the plan's removed Lemmas; once that plan commits, the host
plans `reevaluateShadows` with them from a slice it loads then. The removed
Lemmas are never candidates. Re-evaluation is deterministic and idempotent:
planning it again after its commit plans nothing.

**Removals distinguish Merge/Relabel Moves from Pure Deletion.** No claim
outlives its target:

- **Merge / Relabel Move (`Reading A → Reading B`):** When occurrences move
  from `Reading A` to `Reading B` under
  [ADR 0043](./0043-correct-identity-by-moving-occurrences.md) (e.g., merging
  duplicate emoji senses), incoming Reading-mode claims targeting `A` re-target
  to `B` in the same plan, deduplicating any resulting self-edge or duplicate
  claim instead of wiping the graph.
- **Pure Deletion of a Reading:** When a Reading is deleted with no replacement
  Reading, incoming open semantic Reading-mode claims are retracted, while
  incoming **paired structural claims** (`causativeOf`, `passiveOf`,
  `aspectPartner`, `motionPartner`, `honorific`, `humble`, `mimeticCounterpart`,
  `msaEquivalent`) downgrade back to enriched `PendingSemanticRelation` records
  carrying the deleted Reading's `UnitShadow`, `coreFeaturesFilter`, and
  `displayFormHint` so they self-heal if the sense returns.
- **Lemma-mode claim on a removed Lemma:** Becomes that Lemma's Shadow relation
  (`unitShadowOf`, keeping source Reading and relation), resolving again when a
  unique match returns.
- **Outgoing claims:** The claims a removed Reading owns go with it (or move
  with it during a Merge/Relabel Move, deduplicated against `B`).

`reevaluateShadows` makes these moves and re-evaluates each new Shadow
relation in one plan. So the plan that sends the claims on a host-removed
die See to its Shadow also resolves them to der See when der See is the one
match left, and a later die See makes them pending again, as for any `See`
Shadow. `removeOccurrence` retracts every claim on what it removes, Shadow
relations' claims too, and leaves each Lemma-mode one pending. Its slice
holds the Readings that claim the removed Lemmas and their Readings, but not
the Lemmas a Shadow may match, so the host's re-evaluation resolves them.
Claims carry no provenance beyond their source Reading and relation, and a
converted claim keeps both.

**A claim whose target is gone breaks the slice.** Every removal moves the
claims on what it removes, so a stored claim always names a Lemma or Reading
the dictionary holds. A slice whose relation inventory holds a claim on one
it doesn't, other than the Lemmas a `reevaluateShadows` request removes,
breaks the storage contract, and planning throws.

**An exactly named relation never moves while its target stays.** A claim
whose target was named exactly has no record, so nothing re-evaluates it.
That covers an existing Lemma target in a draft, a generated Knowledge
Change naming a Lemma, and any Reading target. When a Shadow and an exact
naming meet on one claim (same source, relation and Lemma), the exact naming
absorbs the Shadow: its record is deleted and the claim stays. That holds
whichever came first: a Shadow resolving to a claim the source already
holds, or a draft or Knowledge Change naming the Lemma a Shadow resolved to.
Retracting a Shadow's claim retracts its relation: while its Lemma stays,
the next re-evaluation deletes the record instead of restoring the claim,
unless a proposal names the Shadow again. Two cases can't resolve:

- the match is the source Reading's own Lemma in Lemma Target Mode (whereas
  Reading Target Mode allows linking two distinct Readings on the same Lemma,
  such as intransitive vs. transitive `hängen` or `erinnern` vs. `sich
  erinnern`, while still forbidding a Reading from targeting itself);
- the source already claims the match under another relation.

A stored Shadow in either case stays pending when it is re-evaluated, so one
record never blocks a Lemma change. A plan that proposes such a Shadow is
refused (`selfRelation`, `relationConflict`).

**Going back to pending removes projections.** Inverse, synonym-closure and
substitution edges come from claims at read time (ADR 0012). So when a second
matching Lemma un-resolves a Shadow, the inverse the first Lemma showed goes
with the retracted claim, and no cleanup is written. It returns when the
claim does.

**Hosts link through Link Targets.** `LinkTarget` is `Spelling { language,
key }`, `Lemma { lemma }`, `Reading { reading }` or `Surface { surfaceId }`.
`Spelling` names a Spelling Crossroad by `canonicalFormKey`. Lemma and Reading
targets carry Dumling values, compared by their identity keys. `Surface`
names one met Surface of one Lemma. A host renders a stored relation's
current resolution (`pendingRelationTarget`). It maps each variant to a place
of its own, such as a Crossroad note, a Lemma note, a Reading note or a
Surface's entry in its Lemma note.

## Considered Options

- **Deciding Shadow targets at read time, with no fan-out.** Rejected: hosts
  render stored resolutions, and every reader would repeat the match over
  the whole dictionary.
- **A separate stored Shadow-resolution record or storage slice.** Rejected:
  re-evaluation already reads the records the matching-Lemma lookup loads,
  and a new kind would need its own lookups in every host.
- **A Dumdict Lemma-removal mutation.** Rejected: a host removes a Lemma for
  its own reasons, often before Dumdict hears of it. The one removal Dumdict
  plans is the cascade of an occurrence's removal (ADR 0043), which decides
  what happens to the Lemma's Readings and Surfaces. The re-evaluation is the
  same either way, so the host requests it.
- **Retracting every claim on a removed target.** Rejected: a learner's or
  generator's claim on a Lemma would be lost for good when the Lemma comes
  back, as after a mis-click is undone and the word classified again. A
  Shadow degrades the link to the Crossroad instead and restores it on
  return.
- **Downgrading a Reading-mode claim to its Lemma's Shadow.** Rejected: the
  claim named one sense, and the Shadow would restore it to any sense of any
  matching Lemma. A Reading-mode source holds no Lemma-mode claims either,
  so that Shadow could never resolve.
- **Leaving claims on removed targets for a later re-evaluation.** Rejected:
  a claim whose target is gone can wedge every plan that loads its source,
  and `removeOccurrence` removes Lemmas in plans Dumdict makes itself.
