---
status: accepted
---

# Materialize definitions as hidden Definition Texts

A Reading's Knowledge definition becomes a Sentence the Visitor can click
like any Sentence in a Scroll. Textfresser stores it as a hidden Definition Text:
one Scroll row with a Definition origin, one Sentence, and its Segments and
biggest units, kept at most once per Reading behind a state row. Segment
Selection, Attestation Membership, Visitor Encounters, and Analysis Stripping
all work on it unchanged, and the Library never lists it.

Definition segmentation trusts the generator's target language and skips
intake. Dumgen's `segment.inUnits` takes the whole definition as one German
Sentence, with no `splitText`, and the Definition Text stores that Sentence's
Segments and biggest units as intake stores any other Scroll's Sentences. A
Reading in another language gets no Definition Text. The segmentation is
persisted once and never recomputed, because a language's segmenter may be a
non-deterministic model call.

A Source Context from a definition follows the rule every Source Context
follows: Go to source pushes the Definition Text as a Cover scrolled to the
Sentence with the Segment lit
([web ADR 0008](./0008-give-every-pane-a-ground-beneath-its-covers.md)).

A Corrected definition writes a new Definition Text after stripping and
deleting the previous one, and a Retracted definition strips and deletes with
no successor, so ADR 0001's rule that only stripping and reset end
Attestations still holds. The defined Reading is protected from the orphan
pruning that stripping performs, so replacing its own definition never
deletes its Knowledge. Writing a definition schedules its Definition Text;
nothing builds one on demand when a Note first opens.

## Considered Options

- A polymorphic Sentence owner or separate definition tables would have
  forced every locator, query, and cleanup path to branch.
- Replacing the Sentence in place on Correct would have broken the
  immutability of committed occurrences.
- Backfilling on first open would have hidden any path that writes a
  definition without segmenting it.

## Consequences

- The Definition block shows unclickable prose as soon as the definition
  is generated and upgrades in place to selectable Segments once its
  Definition Text is segmented; a permanent segmentation failure keeps the
  bare prose with a failure alert.
- A Reading's own Definition Text is excluded from its Source Contexts.
- Readings that lose their last source inside a stripped definition are
  pruned like any other orphan, and their own Definition Texts are removed
  without a further cascade.
