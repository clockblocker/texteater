---
status: accepted
---

# Treat Dutch modals as verbs and confine AUX to grammar Readings

Dutch modals (`kunnen`, `moeten`, `mogen`, `willen`, negative-polarity
`hoeven`) are `Lexeme/VERB` units, never `AUX`, even when taking a bare
infinitive or appearing in an IPP (*vervangende infinitief*) cluster. They own
their own grammatical auxiliaries when composed
([nl/ADR-0001](./0001-describe-whole-dutch-verbal-surfaces-compositionally.md)).

`nl/Lexeme/AUX` is a Closed Route confined to grammatical auxiliaries that
never appear as standalone click targets:

- `hebben`: active perfect auxiliary
- `zijn`: unaccusative/motion perfect auxiliary and perfect passive auxiliary
  (Dutch drops *geworden* in *het boek is gelezen*)
- `worden`: process passive auxiliary (`passive: "Process"`)
- `zullen`: future and conditional (`zou`) auxiliary (`future: "Yes"`)
- `krijgen`: recipient passive auxiliary (`passive: "Recipient"`, *hij krijgt
  het boek toegestuurd*)
- `laten`: causative auxiliary (`voice: "Cau"`, *zij laat haar haar knippen*)

Full-verb uses of `hebben` ('possess'), `zijn` (copula or 'exist'), `worden`
('become'), `krijgen` ('receive'), and `laten` ('leave' or 'allow') remain
`Lexeme/VERB`. Semi-auxiliaries and aspectual verbs — near-future `gaan`
(*het gaat regenen*), `blijven`, `lijken`, `schijnen`, posture progressives
(`zitten`/`staan`/`liggen`/`lopen` + `te`), and `aan het` + infinitive + `zijn`
— stay `VERB` (or Locutions) rather than `AUX`.

## Considered Options

- Putting Dutch modals or near-future `gaan` in `AUX`. Rejected: modals carry
  lexical meaning and appear in `VERB` valency and IPP stacks; `gaan` blends
  motion and inchoative future without forming a closed grammatical tense
  paradigm.
- Omitting `krijgen` and `laten` from `AUX`. Rejected: including recipient
  passive `krijgen` and causative `laten` keeps whole-Surface voice composition
  symmetric across Dutch and German
  ([de/ADR-0002](../de/0002-treat-german-modals-as-verbs-and-confine-aux-to-grammar-readings.md)).
