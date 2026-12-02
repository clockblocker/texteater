---
status: accepted
---

# Name a valency complement by its grammatical role, never its referent

A valency complement records no referent in any language. Whether a language's
complements mark grammatical case (German `Case`, `Preposition`, `Reflexive`)
or syntactic function/position (Hebrew and English `Subject`, `DirectObject`,
`IndirectObject`, `Preposition`, `Reflexive`), no complement says whether a
person, a thing or either fills it — neither in a Reading's Valency Frame nor
in an Attestation's `valencyEvidence`. Everything else
[ADR 0034](./0034-store-valency-as-e-valbu-frames-on-the-reading.md) decides
stands: accumulated concrete Valency Patterns on the Reading, per-language
complement vocabularies, click-by-click accumulation, lean click-path
evidence and the Valency Block.

The referent field had no consumer: learners' valency lines print each
complement by its case or structural role, whoever fills it, while collecting
`Someone`/`Something`/`Either` added extra judge questions and prompt tokens
for no display gain.

**Pattern uniqueness and recurrence.** Universally, each `Preposition`,
`Subject`, `DirectObject`, `IndirectObject` and `Reflexive` appears at most
once per concrete Valency Pattern, and duplicate patterns deduplicate by
exact complement equality on `Contribute`. Language-specific recurrence and
notation rules (such as German double-`Acc` `Case` recurrence and Luna's
`N A D G` letter notation) live in the language's own ADR
([de/ADR-0009](./de/0009-define-german-valency-complements-adp-case-table-and-reflexive-rules.md)).

## Considered Options

- Keeping `referent` for a learner line printing separate person/thing
  placeholders. Rejected: no consumer uses it, and fields wait for consumers.
- Keeping person/thing placeholders in prompt notation and dropping them on
  parse. Rejected: compact structural notation scored higher on dev and tied
  on held-out in fewer tokens.
