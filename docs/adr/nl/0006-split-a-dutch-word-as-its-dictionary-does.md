---
status: accepted
---

# Split a Dutch word as its dictionary does

Dutch Constituents and Morphemes apply the universal breakdown rules
([ADR 0050](../0050-break-a-reading-down-into-its-constituents.md),
[ADR 0051](../0051-copy-school-morphemic-analysis-into-a-readings-morphemes.md))
against Van Dale, ANW (*Algemeen Nederlands Woordenboek*), and Etymologiebank
(falling back to `nl.wiktionary`/`en.wiktionary` when those lack an entry).
A word is split one step when the dictionary describes it as a compound or
derivation of its parts; otherwise it is a bottom word whose Morphemes expose
its root and affixes directly.

**Interfixes (*tussenklanken*).** Dutch uses a closed Interfix set of `-s-`,
`-e-`, `-en-`, and `-er-` (*arbeidsmarkt*, *zonnebloem*, *boekenkast*,
*kinderwagen*). Linking letters sit between constituents as `Morpheme/Interfix`
pieces in both Constituents and Morphemes (matching
[ADR 0050](../0050-break-a-reading-down-into-its-constituents.md)).

**Separable verb prefixes vs compound first parts.** Closed separable particles
(`aan-`, `af-`, `bij-`, `binnen-`, `door-`, `in-`, `mee-`, `na-`, `neer-`,
`om-`, `onder-`, `op-`, `over-`, `samen-`, `tegen-`, `terug-`, `toe-`, `uit-`,
`voor-`, `voorbij-`, `voort-`, `weg-`, `weer-`) link to `Morpheme/Prefix`
carrying Core `hasSepPrefix`. Productive inseparable prefixes (`be-`, `er-`,
`ge-`, `her-`, `ont-`, `ver-`, `mis-`, `wan-`, `on-`) link to `Morpheme/Prefix`
with null `hasSepPrefix`. Non-particle incorporated first parts
(*plaatsvinden*, *deelnemen*, *schoonmaken*, *stofzuigen*) link to their
Lexeme (`plaats`, `deel`, `schoon`, `stof`).

**Citation `Ending` Morphemes.** Dutch includes `nl/Morpheme/Ending`:

- Verbs carry `-en` (with `-n` as allomorph Surface on *gaan*, *staan*,
  *slaan*, *doen*, *zien*). Verb citation endings are unlinked filler in
  Constituents and `Ending` pieces in Morphemes.
- Declinable `NOUN`, `PROPN`, `ADJ`, `DET`, and `PRON` words carry the zero
  ending `∅` in Morphemes (`huis · ∅`, `hond · je · ∅`, `groot · ∅`).
- Indeclinable words (`en`, `omdat`, `erop`, `maar`) carry no `Ending`.

**Orthographic stem alternations.** Morpheme propagation matches Dutch
constituent stems across open/closed-syllable vowel doubling (`loop` ↔ `lop-`),
consonant gemination/degemination (`pak` ↔ `pakk-`, `wit` ↔ `witt-`), final
devoicing (`schrijf` ↔ `schrijv-`, `lees` ↔ `lez-`, `huis` ↔ `huiz-`), and the
`ij` digraph.

## Considered Options

- Omitting `Morpheme/Ending` for Dutch (like English and Hebrew). Rejected:
  Dutch verbs carry a uniform `-en`/`-n` infinitive ending and nouns/adjectives
  carry productive inflectional endings (`-en`, `-s`, `-e`, `-er`, `-st`), so
  the zero ending `∅` and `-en` ending give learners the same clean morphemic
  decomposition as German
  ([de/ADR-0006](../de/0006-split-a-german-word-as-its-dictionary-does.md)).
