---
status: accepted
---

# Close routes in Dumgen and author closed-class inventories in dumcorpus

Some closed-class units are authored instead of generated. A Note's drill-down
routes from a Lexeme to its grammatical satellites in code, so those units
must exist without generation, stay readable from a package that is green
while Dumgen is rewritten, and be reviewed where the gold is. So `dumcorpus`
owns them as Authored Inventories, beside the gold (ADR 0037), together with
the facts and selectors over them. Dumgen enforces closure when it resolves
an encounter.

**Authored Inventories live in `dumcorpus`.** Each language authors its own
closed-class units — together with every spelling that realizes each member
and each Reading's Knowledge and semantic relation claims — in
`dumcorpus/inventories` (for German's catalog and rulings, see
[de/ADR-0008](./de/0008-author-german-closed-class-inventories-and-route-choices.md)).
`dumcorpus` checks them with Dumling and Dumrel. Dumling still owns
linguistic values and their validation, and Dumrel owns Knowledge types,
validation and relation algebra.

**Every authored member is complete.** It stores all Knowledge required or
advertised for its exact Reading under the applicable Knowledge policy, with
every supported aspect and translation language enabled, whatever a
Visitor's settings. Semantic relation coverage stores reviewed claims or an
explicit ReviewedEmpty decision for each applicable relation. `dumcorpus`'s
tests reject an incomplete member and a coverage claim that disagrees with
its content, so adding an advertised aspect or translation language means
completing the affected members before release. Resolving an exact authored
Reading publishes its stored Knowledge with no Knowledge Production call.
That includes its Breakdown: the segmenters never run on an authored member,
whose Constituents and morphemes are authored with it
([ADR 0050](./0050-break-a-reading-down-into-its-constituents.md)).
This trades catalog maintenance for deterministic content, and it removes
encounter-time generation as a way to hide an incomplete member. Its
translations still grow in its note as clicks come in
([ADR 0047](./0047-accumulate-a-readings-translations-click-by-click.md)).

**`dumcorpus` states Route Closure, and Dumgen enforces it.** A production
route starts Open and becomes Closed only once an operational implementation
and a reviewed Fixed Catalog exist. Closing a route is a production decision
based on reviewed content and available resolution behavior. It is route
policy, not a flag on linguistic values, and it changes neither the validity
nor the identity of a value. The closure facts are pure functions over the
inventories, in `dumcorpus/inventories`: `closedRoute` says whether a route is
Closed, and `authoredFor` returns the authored members of a Lemma. The
selectors that find an authored member (`authoredReading`,
`selectAuthoredArticle`), grammatical navigation
(`selectGrammaticalAlternatives`,
[ADR 0019](./0019-select-grammatical-alternatives-from-reviewed-members.md))
and model-free component derivation live there too, so tf-demo and Dumgen
share one copy
([ADR 0025](./0025-publish-transaction-side-entry-points-for-dum-packages.md)).
Dumgen owns the Catalog Miss: its click resolution returns `CatalogMiss`
from these facts when no authored member matches on a Closed Route. When
several members match, Dumgen's judge picks one. Callers neither preload an
inventory nor select a catalog: applications start blank and request Units
and Knowledge for encounters. Dumdict applies dictionary changes and enforces
dictionary invariants; catalog-specific approval belongs to Dumgen.

**Closed Routes and Fixed Populations.** The Authored Inventory members that
bound a Closed Route are its Fixed Catalog; those on an Open Route are a
Fixed Population. A missing member on a Closed Route returns an observable
Catalog Miss. It never becomes `Unresolved` and never falls back to Open
production. A Closed Route also returns a Catalog Miss for a Lemma it authors
no Reading of. An Open Route may hold a Fixed Population of ordinary Lemmas,
Readings and Knowledge, selected deterministically, which stabilizes reviewed
identities without closing a productive route or adding a special DTO class.
The two kinds of miss differ:

- An occurrence that matches no member of a Fixed Population continues
  through Open production. It is not a Catalog Miss.
- A matched authored member whose required content is missing is a Catalog
  Miss on either kind of route.

An Open Route's authored Readings are not a closed set of senses
([#877](https://github.com/clockblocker/texteater/issues/877)). When a click's
Lemma there has authored Readings, the Reading judge offers them beside the
stored ones. If the clicked sense matches none of them, the Lemma gains a
New, generated Reading next to the authored ones, an ordinary Reading that is
not marked authored. In the user's words: "We accept that the authored sets
might not cover all possible things."

## Considered Options

- Inventories in Dumling with their Knowledge and relation claims in Dumrel.
  Rejected: every content change touched both foundational packages.
- Authored content in Dumgen. Rejected: drill-down needs the units while
  Dumgen is rewritten, and the gold they are reviewed against already lives
  in `dumcorpus`.
- The closure facts and selectors in Dumgen, over `dumcorpus`'s inventories.
  Rejected: they are pure functions over `dumcorpus`'s data
  ([ADR 0041](./0041-judge-dumling-fields-by-the-learner-and-by-classification.md)),
  and tf-demo's dictionary transaction reads them in an isolate that must not
  load Dumgen.
