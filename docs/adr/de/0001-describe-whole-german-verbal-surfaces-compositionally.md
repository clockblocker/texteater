---
status: accepted
---

# Describe whole German verbal Surfaces compositionally

A German verbal Surface describes its complete target. Finite tense belongs
to that construction; perfect and future composition are independent
coordinates. `voice` names the passive or the causative on the whole verbal
unit, and `passive` names the process or recipient construction. The same
dimensions apply to VERB, AUX and VERB Locutions. The user approved this
whole-Surface composition on
[the grammar decision](https://github.com/clockblocker/texteater/issues/442#issuecomment-5709380853).

For `ist ... geschrieben worden`, the Surface is finite present, perfect,
process passive, indicative third singular. Under a separate modal,
`geschrieben worden sein` is a perfect passive infinitive with no finite
tense, mood, person or agreement inherited from the modal.

The Surface stores the verbal complex last, in subordinate-clause order
([de/ADR-0007](./0007-store-a-german-surface-in-base-order-and-project-its-slots.md)):
`ist ... geschrieben worden` is `geschrieben worden ist`, `wird ... reisen`
is `reisen wird`, and a separable verb is joined where its Canonical Form
joins it (`fängt ... an` is `anfängt`). An imperative keeps its own order
(`komm herein`). An Ersatzinfinitiv puts the finite auxiliary first:
`hat reparieren lassen`.

Meaning-bearing modals remain separate targets and own their scoped
grammatical auxiliaries: `hat ... schreiben müssen` has `[hat, müssen]` and
`[schreiben]`, with the Surfaces `hat müssen` and `schreiben`. Selecting a reviewed modal identity does not force a singleton.
The contextual VERB/AUX/ADJ boundary in [de/ADR-0003](./0003-make-adjectival-german-participles-adj-linked-to-their-verb.md) determines the route: a participle is verbal only in a perfect or passive, and the state passive is the copula `sein` plus an ADJ.

`perfect` and `future` use `Yes` for a present construction and null for its
absence. `voice` is `Pass` for a passive and `Cau` for causative `lassen`
([de/ADR-0002](./0002-treat-german-modals-as-verbs-and-confine-aux-to-grammar-readings.md)).
`passive` names the process or recipient construction when voice is `Pass`
and is null under `Cau`. `perfect`, `future`, `voice` and `passive` describe
the whole verbal unit and stay null on an auxiliary's own Surface. `tense`
describes the finite verb only. `participleForm` describes a whole
participial Surface; it replaces the German use of `aspect: Perf` as
past-participle morphology. A participle alone does not establish a perfect
construction. Universal Aspect retains its existing meaning for other routes.

This replaces head-only verbal extraction, which could not represent compound
tense and voice together. It preserves Lemma identity and the occurrence
alignment and Full coverage contracts in [ADR 0003](../0003-attestation-supersedes-selection-and-owns-realization-coverage.md). Member roles are
analysis evidence; they do not require a public grammatical tree.

A realized, lexically selected nonreferential subject `es` joins the verbal
Analysis Target and sets `expletive: Subject`. Its occurrence spelling is retained
as `expletiveEvidence`, aligned with an owned member. `es gibt` and `es gab` retain
Lemma `geben`; `es regnet` retains `regnen`. Referential, positional, anticipatory
and object `es` remain outside this composition rule. Word order does not change
these boundaries, and the expletive leads the Surface: `regnet es` and `es
regnet` are both `es regnet` (de/ADR-0007). Person and number remain verbal features; existential meaning
belongs to a Reading. The derived pronoun uses an exact authored nonreferential
Reading of the existing nominative `es` Lemma.
