---
status: accepted
---

# Store a Dutch Surface in base order and project its slots

A Dutch Surface stores its fixed words in Canonical Form order with its verbal
complex last, in standardized auxiliary-first (*red*) subordinate-clause order
([nl/ADR-0001](./0001-describe-whole-dutch-verbal-surfaces-compositionally.md)).
Clause word order in the source sentence never creates duplicate Surfaces.

- **Verbal complexes** place finite and non-finite auxiliaries before the
  participle or infinitive: *is ... geschreven* → `is geschreven`, *wordt ...
  gebouwd* → `wordt gebouwd`, *zal ... reizen* → `zal reizen`, *heeft ...
  kunnen zien* → `heeft kunnen` (for `kunnen`) and `zien` (for `zien`).
- **Separable verbs** join where their Canonical Form joins them: *Hij belt mij
  morgen op* → `opbelt`; *op te bellen* → `opbellen` (`te` stays outside as
  `PART`); *opgebeld* → `opgebeld`.
- **Imperatives** keep their clause order with separated particle: *Bel mij
  morgen op!* → `bel op`; *Kom binnen!* → `kom binnen`.
- **Expletive `het`** leads the Surface regardless of V2 inversion: *Regent
  het?* and *Het regent* both store `het regent`.
- **Excluded members.** Lexical reflexives (`zich`, `me`, `je`, `ons`,
  `jullie`, `u`) and governed prepositions stay out of `normalizedSurface`;
  presentation projects `zich` from the Reading's Reflexive Slot
  ([nl/ADR-0009](./0009-define-dutch-valency-complements-and-reflexive-rules.md)).
- **Pronominal-adverb Locution slots.** When a pronominal adverb realizes a
  Locution's fixed preposition (*Hij houdt er rekening mee* for `rekening
  houden met`), the normalized Surface maps back to the Locution's fixed
  preposition (`mee` → `met`, `toe` → `tot`).

## Considered Options

- Standardizing participle-first (*green*) order (`geschreven is`, `gebouwd
  wordt`) to match German. Rejected: modern Dutch strongly prefers
  auxiliary-first (*red*) order in 2-verb clusters and requires it in 3-verb
  and IPP clusters (`heeft kunnen zien`), so red order yields one uniform rule
  without an IPP exception.
