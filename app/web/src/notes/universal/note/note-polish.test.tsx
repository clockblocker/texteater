import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { Id } from "../../../../convex/_generated/dataModel";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../../../../shared/knowledge-preferences";
import { renderNote, renderNoteParts } from "../../render-note";
import { bareCitation } from "../blocks/citation";
import { FormationsSection } from "../blocks/renderers/common/formations";
import {
	formatAttestationMetadata,
	formatLemmaClassLine,
	formatLemmaMetadata,
	formatShadowMetadata,
} from "../caption/metadata";
import type { NoteDataFor } from "./data";

function readingFixture(
	overrides: Partial<NoteDataFor<"Reading">> = {},
): NoteDataFor<"Reading"> {
	return {
		kind: "Reading",
		target: { kind: "Reading", readingId: "reading-1" as Id<"readings"> },
		reading: {
			unitKind: "Reading",
			ownerKind: "Reading",
			ownerKey: "reading:marktplatz",
			readingId: "reading-1" as Id<"readings">,
			emojiDescription: "🏛️",
			lemma: {
				unitKind: "Lemma",
				ownerKind: "Lemma",
				ownerKey: "lemma:marktplatz",
				lemmaId: "lemma-1" as Id<"lemmas">,
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Marktplatz",
				coreFeatures: { gender: "Masc" },
			},
		},
		knowledgeState: { status: "Full", activity: "Idle" },
		personalAnnotation: "",
		knowledge: {
			transcription: "ˈmaʁktˌplats",
			translations: {
				en: [[{ kind: "Text", text: "marketplace" }]],
			},
			definition: "Ein öffentlicher Platz für Handel.",
		},
		knowledgeUpdatedAt: null,
		definitionText: { state: "Plain" },
		breakdown: {
			constituents: [
				{
					letters: "Markt",
					target: {
						canonicalForm: "Markt",
						link: {
							kind: "Lemma",
							lemmaId: "lemma-markt" as Id<"lemmas">,
						},
					},
				},
				{
					letters: "platz",
					target: {
						canonicalForm: "Platz",
						link: {
							kind: "Lemma",
							lemmaId: "lemma-platz" as Id<"lemmas">,
						},
					},
				},
			],
			morphemes: [
				{
					letters: "Markt",
					kind: "Root",
					target: {
						canonicalForm: "Markt",
						link: {
							kind: "Lemma",
							lemmaId: "lemma-markt" as Id<"lemmas">,
						},
					},
				},
				{
					letters: "platz",
					kind: "Root",
					target: {
						canonicalForm: "Platz",
						link: {
							kind: "Lemma",
							lemmaId: "lemma-platz" as Id<"lemmas">,
						},
					},
				},
				{
					letters: "",
					kind: "Ending",
					target: null,
				},
			],
		},
		relations: [],
		relationsTruncated: false,
		grammaticalAlternatives: [],
		pendingRelations: [],
		structuralReferences: [],
		sourceLinks: [
			{
				meaning: "Drifted",
				targetCanonicalForm: "handeln",
				target: {
					kind: "Shadow",
					shadowId: "shadow-handeln" as Id<"shadows">,
				},
			},
		],
		sourceContexts: {
			page: [
				{
					attestationId: "att-1" as Id<"attestations">,
					scrollId: "scroll-1" as Id<"scrolls">,
					sentencePosition: 0,
					sentenceSnippet: "Der Marktplatz ist belebt.",
					segments: [
						{ kind: "ResolvableText", text: "Der" },
						{ kind: "Whitespace", text: " " },
						{
							kind: "ResolvableText",
							text: "Marktplatz",
							gender: "Masc",
						},
						{ kind: "Punctuation", text: "." },
					],
					memberSegmentIndices: [2],
					memberTexts: ["Marktplatz"],
					origin: { kind: "Scroll" },
					target: {
						kind: "Scroll",
						scrollId: "scroll-1" as Id<"scrolls">,
						focusAttestationId: "att-1" as Id<"attestations">,
						title: "Der Marktplatz ist belebt.",
					},
				},
			],
			continueCursor: "",
			isDone: false,
		},
		...overrides,
	} as unknown as NoteDataFor<"Reading">;
}

test("formats plain learner metadata across families, kinds, and Note types", () => {
	expect(
		formatLemmaMetadata({
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
			coreFeatures: { gender: "Masc" },
		}),
	).toEqual(["Noun", "masculine (der)"]);
	expect(
		formatLemmaMetadata({
			language: "de",
			family: "Lexeme",
			kind: "VERB",
			coreFeatures: { hasSepPrefix: null },
		}),
	).toEqual(["Verb"]);
	expect(
		formatLemmaMetadata({
			language: "de",
			family: "Lexeme",
			kind: "PART",
			coreFeatures: { partType: "Mod", polarity: null },
		}),
	).toEqual(["Particle", "modal"]);
	expect(
		formatLemmaMetadata({
			language: "de",
			family: "Lexeme",
			kind: "PART",
			coreFeatures: { partType: "Inf", polarity: null },
		}),
	).toEqual(["Particle", "infinitive"]);
	expect(
		formatLemmaMetadata({
			language: "de",
			family: "Lexeme",
			kind: "PART",
			coreFeatures: { partType: null, polarity: "Neg" },
		}),
	).toEqual(["Particle", "negative"]);
	expect(
		formatLemmaMetadata({
			language: "de",
			family: "Lexeme",
			kind: "INTJ",
			coreFeatures: { partType: "Res" },
		}),
	).toEqual(["Interjection", "answer"]);
	expect(
		formatLemmaMetadata({
			language: "de",
			family: "Locution",
			kind: "VERB",
			coreFeatures: {},
		}),
	).toEqual(["Phrase", "verb"]);
	expect(
		formatLemmaMetadata({
			language: "de",
			family: "Saying",
			kind: "Saying",
			coreFeatures: {},
		}),
	).toEqual(["Saying"]);
	expect(
		formatLemmaMetadata({
			language: "de",
			family: "Morpheme",
			kind: "Prefix",
			coreFeatures: {},
		}),
	).toEqual(["Prefix"]);
	expect(formatLemmaClassLine("Locution", "NOUN")).toBe("Phrase · noun");
	expect(
		formatAttestationMetadata({
			members: [{ orthography: "Standard" }],
			realizationCoverage: "Full",
		}),
	).toEqual(["In text"]);
	expect(formatShadowMetadata({ family: "Lexeme", kind: "NOUN" })).toEqual([
		"Not yet in dictionary",
		"Noun",
	]);
});

test("Reading Note renders in lookup priority order with humanized labels, A11y semantics, and MorphemesLine polish", () => {
	const note = readingFixture();
	const capabilities = {
		presentation: "Sheet" as const,
		knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
		sourceContexts: {
			items: note.sourceContexts.page,
			hasMore: true,
			isLoading: false,
			error: null,
			loadMore: async () => {},
		},
		personalAnnotation: {
			isSaving: false,
			error: "Network error",
			save: async () => {},
		},
		follow: () => {},
	};
	const markup = renderToStaticMarkup(
		renderNote({ noteData: note, capabilities }),
	);

	// Reading Note section order: heading -> sub-header -> Seen in -> Translations -> Definition -> Built from -> Margin note
	const positions = [
		markup.indexOf('data-reading-title=""'),
		markup.indexOf('data-slot="reading-subheader"'),
		markup.indexOf(">Seen in</h2>"),
		markup.indexOf('data-block-kind="translations"'),
		markup.indexOf('data-block-kind="definition"'),
		markup.indexOf(">Built from</h2>"),
		markup.indexOf('data-block-kind="personal-annotation"'),
	];
	for (let i = 1; i < positions.length; i++) {
		const previous = positions[i - 1] ?? -1;
		expect(previous).toBeGreaterThan(-1);
		expect(positions[i]).toBeGreaterThan(previous);
	}

	// Heading sense glyph silenced & framed in a quiet tile rather than whitespace-pre hack
	expect(markup).toContain('data-slot="reading-sense-glyph"');
	expect(markup).toContain(">🏛️</span>");
	expect(markup).not.toContain("whitespace-pre");

	// Target language attributes on German containers
	expect(markup).toMatch(/data-reading-title=""[^>]*lang="de"/);
	expect(markup).toMatch(/<div data-slot="note-prose"[^>]*lang="de"/);
	expect(markup).toMatch(/<blockquote data-slot="quote"[^>]*lang="de"/);
	expect(markup).toMatch(
		/data-breakdown-line="constituents"[^>]*lang="de"[^>]*dir="ltr"/,
	);

	// 1-to-1 redundant MorphemesLine is suppressed when Constituents already show Markt + platz;
	// non-redundant MorphemesLine renders directly in Sheet (zero morph wrapper) with accessible toolbar.
	expect(markup).not.toContain('data-slot="note-morph-reveal"');
	expect(markup).not.toContain('data-breakdown-line="morphemes"');
	const morphemeNote = readingFixture({
		breakdown: {
			constituents: undefined,
			morphemes: note.breakdown?.morphemes,
		},
	});
	const morphemeMarkup = renderToStaticMarkup(
		renderNote({ noteData: morphemeNote, capabilities }),
	);
	const morphemesSlice =
		morphemeMarkup.match(
			/data-breakdown-line="morphemes"[\s\S]*?<\/section>/,
		)?.[0] ?? "";
	expect(morphemesSlice).toContain(
		'data-breakdown-line="morphemes" lang="de" dir="ltr"',
	);
	expect(morphemesSlice).toContain('data-slot="morphemes-toolbar"');
	expect(morphemesSlice).toContain("focus-visible:outline-link");
	expect(morphemesSlice).not.toContain("outline-none");

	// ConstituentsLine: tactile pill chips separated by `+`, omits redundant `, shown as`
	expect(markup).toContain('data-constituent-chip=""');
	expect(markup).toContain(">+</span>");
	expect(markup).not.toContain("Markt, shown as Markt");

	// SourceLine: no faux italic, leads aria-label with visible word
	const sourceLineHtml =
		markup.match(/data-breakdown-line="source".*?<\/div>/)?.[0] ?? "";
	expect(sourceLineHtml).toContain("font-normal text-ink-soft");
	expect(sourceLineHtml).not.toContain("italic");
	expect(sourceLineHtml).toContain('aria-label="handeln, look up word"');

	// Calm copy & form semantics (headless Margin note keeps sr-only label + aria-label)
	expect(markup).toContain("Load more passages");
	expect(markup).toContain('name="personal-annotation"');
	expect(markup).toContain('aria-invalid="true"');
	expect(markup).toContain("field-sizing-content");
	expect(markup).toContain(
		'placeholder="Margin note — memory hook, nuance, or own example…"',
	);
	expect(markup).toContain('<p role="status" class="sr-only"></p>');
	expect(markup).toContain("Try again");

	// Grammatical metadata sits in ReadingSubHeader in plain learner language (no bottom footer tags)
	expect(markup).toContain('data-slot="reading-metadata"');
	expect(markup).toContain("<span>Noun</span><span>masculine (der)</span>");
	expect(markup).not.toContain('data-slot="note-tags"');

	// Labeled sections wire aria-labelledby without duplicate aria-label; headless blocks keep aria-label landmarks
	expect(markup).not.toContain('aria-label="Parts"');
	expect(markup).not.toContain('aria-label="Seen in"');
	expect(markup).toContain('aria-label="Translations"');
	expect(markup).toContain('aria-label="Definition"');
	expect(markup).toContain('aria-label="Margin note"');
});

test("Breakdown section omits morphemes-only Parts on Card and renders it on Sheet, and split Body uses div frame", () => {
	const morphemesOnly = readingFixture({
		breakdown: {
			morphemes: [
				{ letters: "schick", kind: "Root", target: null },
				{ letters: "en", kind: "Ending", target: null },
			],
		},
		sourceLinks: [],
	});
	const baseCaps = {
		knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
		sourceContexts: {
			items: [],
			hasMore: false,
			isLoading: false,
			error: null,
			loadMore: null,
		},
		personalAnnotation: { isSaving: false, error: null, save: null },
		follow: () => {},
	};
	const cardBodyMarkup = renderToStaticMarkup(
		renderNoteParts({
			noteData: morphemesOnly,
			capabilities: { ...baseCaps, presentation: "Card" },
		}).body,
	);
	expect(cardBodyMarkup).toContain('<div data-slot="note-frame"');
	expect(cardBodyMarkup).not.toContain("<article");
	expect(cardBodyMarkup).not.toContain(">Morphemes</h2>");

	const sheetBodyMarkup = renderToStaticMarkup(
		renderNoteParts({
			noteData: morphemesOnly,
			capabilities: { ...baseCaps, presentation: "Sheet" },
		}).body,
	);
	expect(sheetBodyMarkup).toMatch(
		/<section data-slot="note-section" data-visibility="sheet"[^>]*>[\s\S]*?>Morphemes<\/h2>/,
	);
});

test("Formations toggle uses verb-first copy with tabular-nums", () => {
	const formation = (id: string, canonicalForm: string) => ({
		readingId: id as Id<"readings">,
		canonicalForm,
		emojiDescription: "🔹",
		kind: "VERB",
		reflexive: null,
		target: { kind: "Reading" as const, readingId: id as Id<"readings"> },
	});
	const markup = renderToStaticMarkup(
		<FormationsSection
			formations={[
				{
					group: "Prefixed",
					formations: [
						formation("r1", "abkaufen"),
						formation("r2", "einkaufen"),
						formation("r3", "verkaufen"),
						formation("r4", "ankaufen"),
						formation("r5", "aufkaufen"),
					],
				},
			]}
			follow={() => {}}
			cite={bareCitation}
		/>,
	);
	expect(markup).toContain("Show 2 more");
	expect(markup).toContain("tabular-nums");
	expect(markup).not.toContain('aria-label="Formations"');
});

test("Editorial Index Reading Card keeps primary Seen in quote visible, folds encounter summary / overflow contexts / closed-class Definition to sheet, and never duplicates PronounExplainTrigger", () => {
	const secondContext = {
		attestationId: "att-2" as Id<"attestations">,
		scrollId: "scroll-2" as Id<"scrolls">,
		sentencePosition: 1,
		sentenceSnippet: "Auf dem Marktplatz duftet es nach Brot.",
		segments: [
			{ kind: "ResolvableText", text: "Auf" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "dem" },
			{ kind: "Whitespace", text: " " },
			{
				kind: "ResolvableText",
				text: "Marktplatz",
				gender: "Masc",
			},
			{ kind: "Punctuation", text: "." },
		],
		memberSegmentIndices: [4],
		memberTexts: ["Marktplatz"],
		origin: { kind: "Scroll" },
		target: {
			kind: "Scroll",
			scrollId: "scroll-2" as Id<"scrolls">,
			focusAttestationId: "att-2" as Id<"attestations">,
			title: "Auf dem Marktplatz duftet es nach Brot.",
		},
	};
	const base = readingFixture({
		encounterSummary: { count: 3, scrollCount: 2, capped: false },
		usageTip: {
			tip: "Replaces 'an' + a thing.",
			locale: "en",
			seeGuideId: "de/correlates",
			seeGuideTitle: "Clausal correlates",
			seeGuideSubtitle: "es / da- + dass / zu",
		},
	});
	const twoContexts = [
		...base.sourceContexts.page,
		secondContext,
	] as typeof base.sourceContexts.page;
	const caps = {
		presentation: "Card" as const,
		knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
		sourceContexts: {
			items: twoContexts,
			hasMore: true,
			isLoading: false,
			error: null,
			loadMore: async () => {},
		},
		personalAnnotation: { isSaving: false, error: null, save: null },
		follow: () => {},
	};

	const closedMarkup = renderToStaticMarkup(
		renderNote({ noteData: base, capabilities: caps }),
	);
	expect(closedMarkup).toContain('data-slot="reading-encounter-whisper"');
	expect(closedMarkup).toContain(">3×</span>");
	// Reading Card keeps Seen in section visible with items[0] shown directly, omitting Sheet-only summary/overflow/load-more.
	expect(closedMarkup).toContain('data-block-kind="source-contexts"');
	expect(closedMarkup).toContain("Der");
	expect(closedMarkup).toContain("Marktplatz");
	expect(closedMarkup).not.toContain('data-encounter-summary=""');
	expect(closedMarkup).not.toContain("Auf");
	expect(closedMarkup).not.toContain("Load more passages");
	// Closed-class Definition is omitted on Card when usageTip is present.
	expect(closedMarkup).not.toContain('data-block-kind="definition"');
	expect(closedMarkup).toContain('data-slot="guide-usage-strip"');
	expect(closedMarkup).toContain('data-deck-interactive="true"');

	// Sheet form renders encounter summary, overflow contexts, Load more passages, and closed-class Definition.
	const closedSheetMarkup = renderToStaticMarkup(
		renderNote({
			noteData: base,
			capabilities: { ...caps, presentation: "Sheet" },
		}),
	);
	expect(closedSheetMarkup).not.toContain(
		'data-slot="reading-encounter-whisper"',
	);
	expect(closedSheetMarkup).toContain('data-encounter-summary=""');
	expect(closedSheetMarkup).toContain("Auf");
	expect(closedSheetMarkup).toContain("Load more passages");
	expect(closedSheetMarkup).toMatch(
		/<section[^>]*data-visibility="sheet"[^>]*data-block-kind="definition"/,
	);

	// Open-class Reading without usageTip keeps both Seen in and Definition visible on Card.
	const openMarkup = renderToStaticMarkup(
		renderNote({
			noteData: readingFixture({ usageTip: undefined }),
			capabilities: caps,
		}),
	);
	expect(openMarkup).not.toMatch(
		/<section[^>]*data-visibility="sheet"[^>]*data-block-kind="source-contexts"/,
	);
	expect(openMarkup).not.toMatch(
		/<section[^>]*data-visibility="sheet"[^>]*data-block-kind="definition"/,
	);
	expect(openMarkup).toMatch(
		/<section[^>]*data-card-band="utility"[^>]*data-block-kind="breakdown"/,
	);

	// PRON Reading Card renders PronounExplainTrigger cleanly once under items[0] (no duplicate card-only trigger).
	const pronBase = readingFixture();
	const firstPronContext = pronBase.sourceContexts.page[0];
	if (!firstPronContext) throw new Error("Expected primary source context");
	const pronNote = readingFixture({
		reading: {
			...pronBase.reading,
			lemma: {
				unitKind: "Lemma",
				ownerKind: "Lemma",
				ownerKey: "lemma:sie",
				lemmaId: pronBase.reading.lemma.lemmaId,
				language: "de",
				family: "Lexeme",
				kind: "PRON",
				canonicalForm: "sie",
				coreFeatures: {
					person: null,
					polite: null,
					poss: null,
					pronType: "Prs",
					case: null,
					number: null,
					gender: null,
				},
			},
		},
		sourceContexts: {
			...pronBase.sourceContexts,
			page: [
				{
					...firstPronContext,
					sentenceId: "sentence-1" as Id<"sentences">,
				},
			],
		},
	});
	const pronCardMarkup = renderToStaticMarkup(
		renderNote({
			noteData: pronNote,
			capabilities: {
				...caps,
				sourceContexts: {
					...caps.sourceContexts,
					items: pronNote.sourceContexts.page,
					hasMore: false,
				},
				explainPronoun: () => {},
			},
		}),
	);
	expect(
		pronCardMarkup.match(/data-slot="pronoun-explain-trigger"/g),
	).toHaveLength(1);
});

test("Card surfaces quiet PragmaticPills for non-neutral Readings and omits them for neutral ones", () => {
	const base = readingFixture();
	const caps = {
		presentation: "Card" as const,
		knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
		sourceContexts: {
			items: base.sourceContexts.page,
			hasMore: false,
			isLoading: false,
			error: null,
			loadMore: null,
		},
		personalAnnotation: { isSaving: false, error: null, save: null },
		follow: () => {},
	};

	const markedMarkup = renderToStaticMarkup(
		renderNote({
			noteData: readingFixture({
				knowledge: {
					...base.knowledge,
					register: "Vulgar",
					attitude: "Pejorative",
				},
			}),
			capabilities: caps,
		}),
	);
	expect(markedMarkup).toContain('data-slot="reading-card-pragmatics"');
	expect(markedMarkup).toMatch(
		/data-slot="reading-card-pragmatics"[\s\S]*vulgar[\s\S]*pejorative/,
	);

	const markedSheetMarkup = renderToStaticMarkup(
		renderNote({
			noteData: readingFixture({
				knowledge: {
					...base.knowledge,
					register: "Vulgar",
					attitude: "Pejorative",
				},
			}),
			capabilities: { ...caps, presentation: "Sheet" },
		}),
	);
	expect(markedSheetMarkup).not.toContain(
		'data-slot="reading-card-pragmatics"',
	);

	const neutralMarkup = renderToStaticMarkup(
		renderNote({
			noteData: readingFixture({
				knowledge: {
					...base.knowledge,
					register: "Neutral",
					attitude: undefined,
					variety: undefined,
				},
			}),
			capabilities: caps,
		}),
	);
	expect(neutralMarkup).not.toContain('data-slot="reading-card-pragmatics"');
});
