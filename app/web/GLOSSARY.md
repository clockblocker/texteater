# Textfresser Web

Textfresser Web (`app/web`) presents one shared linguistic graph and dictionary. Anonymous
Visitors contribute encounter history but do not partition linguistic identity
or Knowledge. Each entry links the ADRs that hold the term's precise
definition, edge cases and examples. The [Compass glossary] defines the
workspace terms, such as Pane, Sheet, Card and Deck.

## Language

**Learner**:
The person Textfresser serves: reads Scrolls, owns a Library and Submissions. A
Learner is known only through a Visitor until accounts exist.
_Avoid_: User, Reader, Visitor (the anonymous identity, not the person)

**Library**:
The Menu Item listing Sections and Scrolls. See [web ADR 0008].
_Avoid_: Library Sheet, Text Sheet

**Scroll**:
What a Learner reads and marks done, what Intake processes and what Links
point into: a scene of a TV episode, a chapter of a novel, one article, one
paste. It holds Headings, Paragraphs and Scene Breaks. A one-off paste is a Scroll with no
Section above it. A domain term only: Learner-facing copy never shows the
word "scroll".
_Avoid_: Text (also any string, as in Extracted Text), Chapter (a Heading in
the content), Page (a physical page, see Page Image), Document, Book (a
Section)

**Section**:
A container, at any depth, of Sections and Scrolls, with a title, author,
cover and order. A series, a season, an episode, a book and a Bible book are
each a Section; the material decides how deep they nest. Status lives on
Scrolls, so a Section is done when everything under it is.
_Avoid_: Book, Part

**Codex**:
A Section's table of contents.
_Avoid_: table of contents, TOC

**Settings**:
The Menu Item beside the Library that holds the application's settings. See
[web ADR 0003].

**Shelf**:
A curated collection of Sections and Scrolls that a person has checked. Its
Scrolls go through the same Intake as Learner uploads.

**Price**:
The coins a Submission costs, shown before Intake starts.
_Avoid_: quote

**Mode**:
One way to read a Scroll. A Scroll offers the Modes its Medium allows, and the
Learner can switch between them.
_Avoid_: View

**Page Mode**:
The Mode that shows Page Images with clickable Segments over them. It suits
visual material: comics, picture books, worksheets.

**Reflow Mode**:
The Mode that sets a Scroll in Textfresser's own reader. Every Scroll offers it. It
suits books, newspapers, articles and sparsely illustrated books.

**Playback Mode**:
The Mode that shows a recording's transcript while it plays, with the current
Sentence highlighted. Tapping a Segment pauses and looks it up; tapping a
Sentence replays it.
_Avoid_: transcript view, transcription

**Flag**:
A Learner's report that one spot in a Scroll is wrong. Re-running a Sentence
replaces its Segments, so the fix strips that Sentence's Occurrence
Attestations. See [Dumgen ADR 0004].

**Link**:
A reference inside a Note naming one Note, or a place in a Scroll as Go to
source does. See [web ADR 0008].

**Note Presentation**:
A Subject such as a Reading, a Surface or a Resolution Step, presented as a
Note in Card or Sheet form. See [web ADR 0006].

**Block**:
One ordered member of a Note's content. See [web ADR 0006].

**Heading Block**:
The pinned first Block naming the Note's Subject. See [web ADR 0006].

**Caption**:
The words a Heading Block shows after its title, saying how the Note's
Subject leads to the next Card dealt in front of it in a click's Deck:
`ging · past of` in the pile, above that Card's tail, and
`ging · past of gehen` as a Sheet. See [web ADR 0011].
_Avoid_: aside, subtitle

**Source Contexts Block**:
The pinned Block listing where the Subject was met. See [web ADR 0006].

**Valency Block**:
A Reading's dedicated Block for grammatical government: for an ADP Reading, the
cases dumcorpus's ADP Case Table allows; for any other valent Reading (VERB,
ADJ, NOUN), a bulleted list of the concrete Valency Patterns this Visitor has
encountered (`• nach jM fragen`, `• jN fragen`). See [ADR 0053] and
[ADR 0034].

**Citation**:
How a Note prints a Reading: its Canonical Form (Dumling) with the lexical
reflexive its Valency Frame holds, placed by the language. German puts `sich`
right after the Reflexive Slot's preposition when it has one (`außer sich
sein`, `es in sich haben`), and otherwise first or right after a leading `es`
(`sich erinnern`, `es sich gemütlich machen`). One presenter renders it; a
Lemma-level heading shows the bare Canonical Form. See [ADR 0052].
_Avoid_: Canonical Form, for the printed citation; headword

**Fusion Block**:
The Attestation Note Block for a fused word that the Attestation holds a piece
of: the fused word and the words it stands for. See [ADR 0035].

**Guide Block**:
The Note Block that presents a matched Authored Guide (Dumcorpus) or closed-class
Usage Tip in the Learner's Explanation Language, respecting the Deck cue budget
and Split Mastery Decay. It renders static script-safe examples rather than
Definition Texts. See [ADR 0058] and [web ADR 0006].
_Avoid_: Explainer, Grammar Block, Tip Box

**Structural Lens**:
A cross-word Sheet that groups encountered Readings (and optional dimmed unmet
gaps) along one structural axis using one of four polymorphic renderers —
Faceted Filterable Table, Dense Compact 2D Matrix, Fixed Comparative Table, or
Grouped Hub-Spoke Tree. Replaces manual *Wortlisten*. See [ADR 0059].
_Avoid_: Wordlist, Matrix View (for all four renderers)

**Lexicon Comparator**:
An explicit on-demand Contrast Sheet (`explain.contrast`) comparing 2–4
confusable Readings in the Learner's Explanation Language, short-circuiting at
$0 to a matching Authored Guide when present, cached globally by sorted Reading
keys and Knowledge fingerprint, and enriched at render time with the Visitor's
own encountered quotes. See [ADR 0059] and [ADR 0058].
_Avoid_: Synonym Diff, Auto Contrast

**Anchor Blocks**:
The Heading and Source Contexts, which stay visible across every form. See
[web ADR 0006].
_Avoid_: header, card tail content

**Workspace Persistence**:
The workspace state that survives a reload: the Panes with their Ground
lines, Covers and Decks. On load the Address wins, and the stored workspace
is taken to it. See [web ADR 0003] and [web ADR 0015].

**Address**:
The URL path that spells the Pane's Sheet Stack: its Ground line, then its
Covers, by id only. Browser Back and Forward walk it. See [web ADR 0015].
_Avoid_: route, deep link, URL state

**Occurrence Attestation**:
Textfresser's durable record for one resolved high-level occurrence in one
Sentence. See [web ADR 0001].

**Attestation Membership**:
The exclusive link from one Segment, named by its index in its Sentence, to
at most one Occurrence Attestation. See [web ADR 0001], [ADR 0035] and
[Dumgen ADR 0004].

**Stored Segment**:
One Segment of a stored Sentence, as intake's `segment.inUnits` cut it. See
[ADR 0035] and [Dumgen ADR 0004].
_Avoid_: token, word

**Stored Unit**:
One biggest unit intake stores with its Sentence. It is a hint for selection
and resolution, not linguistic identity. See [Dumgen ADR 0007].
_Avoid_: Sentence Analysis, precomputed resolution, Unit map

**Explainer**:
The reader's second way to hover and click, on while the Learner holds Cmd
(Ctrl off Apple platforms): a click explains a word instead of selecting
it. It explains pronouns so far.
_Avoid_: explain mode, inspector

**Pronoun Explanation**:
What one pronoun Stored Unit refers to: its Antecedents (Dumgen), drawn as
pen marks. It is asked once and stored for every Visitor.
_Avoid_: coreference, anaphora resolution

**Shared Demo Dictionary**:
The universal Textfresser set of Lemmas, Surfaces, Readings, and Knowledge. Visitor
identity never scopes its records.

**Supported Target Language**:
A target language for which Textfresser provides resolution and learner-facing
Notes.

**Explanation Language**:
The L1 language in which a Learner reads Authored Guides, Usage Tips, and
on-demand `explain.usage` tutoring, distinct from the Scroll's Supported Target
Language and separate from Reading translation languages. It drives L1-specific
guide ranking (`priorityByL1`) and optional L1 contrast notes. See [ADR 0058].
_Avoid_: Explainer language, UI locale, native language

**Catalog Growth Signal**:
An application-owned aggregate of equivalent Catalog Misses. It is diagnostic
evidence, not linguistic identity or Visitor history.

**Explanation Demand Signal**:
An application-owned aggregate logged when Learners invoke on-demand
`explain.usage` tutoring on uncovered or long-tail patterns, guiding which
recurring traps graduate into new Authored Guides (Dumcorpus). Like a Catalog
Growth Signal, it is diagnostic evidence rather than linguistic identity or
Visitor history. See [ADR 0058].
_Avoid_: Explainer log, Usage Event, Analytics Event

**Reviewed Grammatical Alternative**:
A reviewed authored Reading reached by Grammatical Navigation from another
reviewed member. See [ADR 0019].

**Unit Reading**:
A Reading whose Lemma family is Lexeme, Locution, Saying, or Morpheme. The
grouping adds no identity.

**Reading Note**:
The learner-facing Note for one Unit Reading, combining its Knowledge, Lemma,
and source Occurrence Attestations.

**Personal Annotation**:
A Visitor-specific freeform text about one exact Reading, kept separate from
the Reading's shared Knowledge.
_Avoid_: User Note, Knowledge Note

**Concept Annotation**:
A Visitor-specific freeform note about one Authored Guide or Grammar Reference
Category Hub (`conceptAnnotations`), kept in a sibling table separate from
Reading-scoped Personal Annotations. See [ADR 0060].
_Avoid_: Guide Note, Shared Grammar Note

**Encounter Facet**:
A bounded grammatical feature key (`visitorEncounterFacets`, at most eight per
Visitor Encounter, marked `salient` when overtly inflected) indexing a
Visitor's met sentences for Reference Sheet `"Your encounters"` queries. See
[ADR 0060].
_Avoid_: Construction Tag, Feature Blob

**Grammar Chip**:
A quiet interactive pill on a Surface, Attestation, Reading, or Valency Note
that opens the matching Authored Guide Sheet without entering Deck cue
budgets. See [ADR 0060].
_Avoid_: Feature Badge, Deck Cue

**Source Context**:
A projection of one Occurrence Attestation inside its source Sentence. It
adds no linguistic identity. See [web ADR 0004] and [web ADR 0005].
_Avoid_: clicked context, Reading identity evidence

**Definition Text**:
The hidden Scroll that holds one Reading's Knowledge definition as a single
Sentence so its Segments can be selected. The Library never lists it. See
[web ADR 0005] and [web ADR 0008].
_Avoid_: definition sentence row, synthetic text

**Lemma Note**:
A projection of one Lemma and its Readings. It adds no identity. See
[ADR 0050].

**Surface Note**:
A projection of one normalized orthographic form in one language, aggregating
its typed Lemma analyses without assigning the Note an outer Family or Kind.
See [ADR 0040].

**Crossroad Note**:
A projection of one Spelling Crossroad (Dumling): which words are spelled
this way, where the Surface Note answers what a clicked form can be. It adds
no identity.

**Active Surface Analysis**:
The analysis selected by the context that opened one Surface Note Presentation.
It belongs to that Presentation, so another Presentation may select differently.

**Attestation Note**:
A learner-facing projection of one durable Occurrence Attestation that follows
its resolved Reading route. It adds no identity.

**Shadow Note**:
A projection of an unmet Lexeme, Locution, or Saying Unit Shadow (or an unbound
homograph candidate) and the references to it, Breakdown pieces and Sources
included, carrying pending Formations (Dumrel) and explicit on-demand Citation
Lookup until resolved to a stored Lemma. Structural Morphemes and Roots open
Hub-Spoke Lenses directly rather than Shadow Notes. See [ADR 0050], [ADR 0051],
and [ADR 0059].

**Visitor**:
A stable anonymous interaction identity that owns Visitor Encounter history
and Personal Annotations. See [web ADR 0002].
_Avoid_: User, account

**Segment Selection**:
An ephemeral Visitor command that presents a stored route, or else acts on
the clicked Segment's unit: it settles a unit intake left Unresolved at once,
joins the Visitor's running Resolution Session on any of the unit's members,
or starts one. See [web ADR 0002].
_Avoid_: Resolution

**Segment Resolution State**:
The shared current outcome for an unattested Segment. See [web ADR 0004].
_Avoid_: Visitor status, Attestation state

**Resolution Step Note**:
A transient projection reached by one Resolution Session. After commit it
converges to the canonical Note subject.

**Visitor Encounter**:
The single durable association of one Visitor with one Segment after its first
selection. See [web ADR 0002] and [web ADR 0004].
_Avoid_: Click record, visitor click

**Membership Conflict**:
A rejected occurrence proposal that overlaps a committed Occurrence
Attestation without matching all and only its members. See
[web ADR 0001].

**Analysis Stripping**:
Removal of derived analysis for the Scrolls in scope while preserving those
Scrolls and their Sentences. See [web ADR 0001] and [web ADR 0005].

### Intake

These terms name what Intake takes in, keeps and produces. Textfresser runs
Intake; Dumtext's `splitText` and Dumgen's `language.detect` and
`segment.inUnits` are its last steps.

**Submission**:
What a Learner or curator hands in to become Scrolls: pasted text, a file or
a link.
_Avoid_: upload (as a noun), import, Text Record

**Original**:
The submitted material as Intake keeps it: the file, its Page Images or its
recording.
_Avoid_: source

**Medium**:
What an Original is made of: text, pages or a recording. It decides which
Modes a Scroll offers.
_Avoid_: Kind, type, format

**Intake**:
The one pipeline that turns a Submission into Scrolls, nested in Sections
when the material has structure, the same for Shelves and Learner uploads.
It runs Extraction, then `splitText`, then `language.detect` beside
`segment.inUnits`, Scroll by Scroll, or, for a book, Folio by Folio as the
Learner asks.
_Avoid_: ingestion, processing, import

**Extraction**:
The Intake step that reads the words and their structure out of an Original.
It produces an Extracted Text.
_Avoid_: transcription, OCR as the general term

**Extracted Text**:
The stored form every Extraction produces: Scrolls of Headings,
Paragraphs and Scene Breaks, nested in Sections, with Line Breaks, Inline Styles and Original
Locations, as running text not yet split into Sentences. Pasted text is the
simplest one: one Scroll, no Section, no Original Locations. Intake keeps it
so a Flag, a segmentation improvement or a curator's fix re-runs only the
cheap steps.

**Heading**:
A title in a Scroll, the Scroll's own or one inside it. A Heading Block
belongs to a Note instead.

**Paragraph**:
A stretch of running text the Original sets apart. In a Scroll it holds
Sentences, and Links into the Scroll point back to it.
_Avoid_: Block

**Line Break**:
A break inside a Paragraph that Intake keeps because it carries meaning, as
in verse, lyrics and letters.

**Scene Break**:
A break between two stretches of a Scroll that the Original marks with a
rule or a row of stars (`* * *`) rather than a Heading. It holds no text.
_Avoid_: separator, thematic break, horizontal rule

**Folio**:
A size-cut slice of a Scroll: a run of whole Paragraphs, about 3,000
characters, never splitting a Paragraph. Intake processes a book's Scroll
one Folio at a time, only when the Learner asks for that Folio; until then
its Sentences are Plain Sentences. A paste or a link has no Folios and is
processed whole. A size-cut Scroll from a book without chapters is still a
Scroll, cut further into Folios. A domain term only: Learner-facing copy
calls it a passage and never shows the word "folio".
_Avoid_: Page (a physical page, see Page Image), Leaf, chunk, batch

**Sentence**:
The unit of reading and of language detection. A Segment is located by its
Sentence and its index there. See [Dumgen ADR 0004].

**Inline Style**:
Italic, bold or quotation on a run of text, kept from the Original.
_Avoid_: formatting, markup

**Detected Language**:
The language Intake detects for one Sentence, or none when neither the
Sentence nor its surroundings tell. When detection fails, a Sentence whose
script allows the Scroll's language takes it. A foreign word inside a target-language
Sentence stays clickable as Foreign (Dumling). See [Dumgen ADR 0001] and
[ADR 0045].

**Plain Sentence**:
A Sentence whose Detected Language is not the target language, or that has
none. It is shown but not clickable.

**Original Location**:
Where a piece of an Extracted Text sits in its Original: an area of a Page
Image, a time span of a recording, or a spot in the file.
_Avoid_: anchor, offset

**Page Image**:
One page of an Original whose Medium is pages.
_Avoid_: Page, scan

**Page Region**:
An area of a Page Image that holds text: a speech balloon, a caption box, a
label.
_Avoid_: bubble, Caption, Region

[ADR 0019]: ../../docs/adr/0019-select-grammatical-alternatives-from-reviewed-members.md
[ADR 0034]: ../../docs/adr/0034-store-valency-as-e-valbu-frames-on-the-reading.md
[ADR 0035]: ../../docs/adr/0035-attest-articles-and-fused-words-segment-by-segment.md
[ADR 0040]: ../../docs/adr/0040-make-the-article-a-satellite-of-its-phrase-head.md
[ADR 0045]: ../../docs/adr/0045-give-foreign-material-a-foreign-family-and-retire-lexeme-x.md
[ADR 0050]: ../../docs/adr/0050-break-a-reading-down-into-its-constituents.md
[ADR 0052]: ../../docs/adr/0052-record-a-lexical-reflexive-on-the-reading-never-in-the-canonical-form.md
[ADR 0053]: ../../docs/adr/0053-list-each-adpositions-cases-in-an-authored-adp-case-table.md
[ADR 0058]: ../../docs/adr/0058-author-pre-made-learner-guides-and-closed-class-usage-tips.md
[ADR 0059]: ../../docs/adr/0059-enrich-knowledge-relations-and-structural-lenses.md
[ADR 0060]: ../../docs/adr/0060-build-interlinked-grammar-reference-graph.md
[Dumgen ADR 0001]: ../../battery/dumgen/docs/adr/0001-judge-each-sentence-before-conditional-stitching-and-local-segmentation.md
[Dumgen ADR 0004]: ../../battery/dumgen/docs/adr/0004-make-segment-the-one-clickable-dto-produced-at-intake.md
[Dumgen ADR 0007]: ../../battery/dumgen/docs/adr/0007-segment-text-into-biggest-units-and-break-multiword-lemmas-down-apart.md
[web ADR 0001]: ./docs/adr/0001-persist-occurrence-attestations-by-segment-membership.md
[web ADR 0002]: ./docs/adr/0002-persist-one-visitor-encounter-per-segment.md
[web ADR 0003]: ./docs/adr/0003-make-the-workspace-own-navigation.md
[web ADR 0004]: ./docs/adr/0004-share-segment-resolution-state-behind-visitor-encounters.md
[web ADR 0005]: ./docs/adr/0005-materialize-definitions-as-hidden-definition-texts.md
[web ADR 0006]: ./docs/adr/0006-render-a-note-presentation-as-one-element-of-blocks.md
[web ADR 0008]: ./docs/adr/0008-give-every-pane-a-ground-beneath-its-covers.md
[web ADR 0011]: ./docs/adr/0011-tell-a-clicks-story-in-its-deck.md
[web ADR 0015]: ./docs/adr/0015-spell-the-panes-sheet-stack-in-the-url.md
[Compass glossary]: ../../battery/compass/GLOSSARY.md
