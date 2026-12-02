---
status: accepted
---

# Describe whole Dutch verbal Surfaces compositionally

A Dutch verbal Surface describes its complete target across `nl/Lexeme/VERB`,
`nl/Lexeme/AUX`, and `nl/Locution/VERB`. Finite `tense` (`Pres` or `Past`)
belongs to the finite verb only; `perfect`, `future`, `voice`, and `passive`
are independent coordinates on the whole verbal unit and stay null on an
auxiliary's own Surface.

For `is ... geschreven` (eventive perfect passive, where Dutch omits
*geworden*), the Surface is finite present, `perfect: "Yes"`, `voice: "Pass"`,
`passive: "Process"`, indicative third singular. Under a separate modal,
`geschreven zijn` is a perfect passive infinitive with no finite tense, mood,
person, or agreement inherited from the modal. Conditional `zou` + infinitive
is analyzed compositionally as `tense: "Past"`, `future: "Yes"` (future in the
past, mirroring German `würde` without introducing a separate conditional mood
axis). `mood` carries `Ind`, `Imp`, and literary/frozen `Sub` (*leve*, *zij*,
*ware*).

The Surface stores the verbal complex last in standardized auxiliary-first
(*red*) subordinate-clause order
([nl/ADR-0007](./0007-store-a-dutch-surface-in-base-order-and-project-its-slots.md)):
`is ... geschreven` is `is geschreven`, `zal ... reizen` is `zal reizen`, and a
separable verb joins where its Canonical Form joins it (`belt ... op` is
`opbelt`). Imperatives keep their own order (`bel op`, `kom binnen`).

Separable verbs carry Core `hasSepPrefix`. Dutch writes infinitival `te` as a
separate token (`op te bellen`, `aan te komen`) rather than a fused word:
`[op, bellen]` are discontinuous members of the VERB target and `te` is
`PART` `te` (or part of an `om ... te` / `zonder ... te` / `door ... te`
Locution `SCONJ`). Past participles (`opgebeld`, `aangekomen`) stay one unsplit
word.

Modals (`kunnen`, `moeten`, `mogen`, `willen`, `hoeven`) and governing IPP
(*vervangende infinitief*) verbs remain separate targets and own their scoped
grammatical auxiliaries: *Hij heeft het kunnen zien* produces `[heeft, kunnen]`
(VERB `kunnen`, `perfect: "Yes"`, Surface `heeft kunnen`) and `[zien]` (VERB
`zien`, `Inf`).

`participleForm` (`Present` or `Past`) describes a whole verbal participial
Surface; adjectival participles route to `ADJ`
([nl/ADR-0003](./0003-make-adjectival-dutch-participles-adj-linked-to-their-verb.md)).
A realized, lexically selected nonreferential subject `het` (*het regent*,
*het sneeuwt*, *'t gaat goed*) joins the verbal target, sets
`expletive: "Subject"`, records `expletiveEvidence` on its owned `het` (or `'t`
`Shorthand`) member, and leads the normalized Surface (`het regent`).
Existential, locative, and quantitative `er` stay standalone `ADV` units
([nl/ADR-0008](./0008-author-dutch-closed-class-inventories-and-route-choices.md)).

## Considered Options

- Modeling conditional `zou` + infinitive with `mood: "Cnd"` instead of
  `tense: "Past", future: "Yes"`. Rejected: `zou` is the morphological past of
  `zullen`, and compositional `Past` + `future: "Yes"` keeps Dutch parallel to
  German without duplicating future/past dimensions.
- Joining existential `er` (*Er lopen drie honden*) into the verbal unit as an
  expletive member. Rejected: Dutch `er` conflates existential, locative,
  quantitative, and prepositional functions and interacts with split pronominal
  adverbs; keeping `er` an authored `ADV` avoids conflating adverbial slots
  with lexical verb expletives.
