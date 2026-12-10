import { expect, test } from "bun:test";
import type { FunctionReturnType } from "convex/server";
import { renderToStaticMarkup } from "react-dom/server";

import type { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { renderNote } from "../src/notes";
import { createPaginatedNoteLoader } from "../src/views/paginated-note-loading";

type NoteData = NonNullable<FunctionReturnType<typeof api.routeNotes.get>>;
type NoteDataFor<Kind extends NoteData["kind"]> = Extract<
	NoteData,
	{ readonly kind: Kind }
>;

test("routes Lemma and Attestation subjects through the universal pipeline", () => {
	const lemma = {
		kind: "Lemma",
		target: { kind: "Lemma", lemmaId: "lemma-1" },
		presented: presentedLemma("Bank", "NOUN"),
		participialAdjectives: [],
		formations: [],
		connections: {
			surfaces: [],
			readings: [
				{
					readingId: "reading-1",
					emojiDescription: "🏦",
					target: { kind: "Reading", readingId: "reading-1" },
				},
			],
			sameWrittenForm: [],
			continueCursor: "",
			isDone: true,
		},
	} as unknown as NoteDataFor<"Lemma">;
	const attestation = {
		kind: "Attestation",
		target: { kind: "Attestation", attestationId: "attestation-1" },
		source: {
			scrollId: "text-1",
			sentencePosition: 0,
			sentenceSnippet: "Er steht auf.",
			segments: [
				{ kind: "ResolvableText", text: "Er" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "steht" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "auf" },
				{ kind: "Punctuation", text: "." },
			],
			memberSegmentIndices: [2, 4],
			origin: { kind: "Scroll" },
			target: {
				kind: "Scroll",
				scrollId: "text-1",
				focusAttestationId: "attestation-1",
				title: "Er steht auf.",
			},
		},
		presented: {
			unitKind: "Attestation",
			members: [
				{ attested: "steht", orthography: "Standard" },
				{ attested: "auf", orthography: "Standard" },
			],
			valencyMembers: [],
			realizationCoverage: "Full",
			surface: presentedSurface("steht auf", "aufstehen", "VERB"),
			fusions: [],
		},
		surfaceTarget: {
			kind: "Surface",
			language: "de",
			normalizedSurface: "steht auf",
		},
		reading: {
			emojiDescription: "🧍",
			target: { kind: "Reading", readingId: "reading-1" },
		},
	} as unknown as NoteDataFor<"Attestation">;

	const lemmaMarkup = renderToStaticMarkup(renderNote({ noteData: lemma }));
	const attestationMarkup = renderToStaticMarkup(
		renderNote({ noteData: attestation }),
	);
	expect(lemmaMarkup).not.toContain('role="alert"');
	// One Reading: the Lemma's Heading has no caption.
	expect(lemmaMarkup).not.toContain("data-heading-caption");
	const twoReadings = {
		...lemma,
		connections: {
			...lemma.connections,
			readings: [
				...lemma.connections.readings,
				{
					readingId: "reading-2",
					emojiDescription: "🪑",
					target: { kind: "Reading", readingId: "reading-2" },
				},
			],
		},
	} as unknown as NoteDataFor<"Lemma">;
	const marked = renderToStaticMarkup(
		renderNote({
			noteData: twoReadings,
			capabilities: {
				follow: () => {},
				pagination: {
					hasMore: false,
					isLoading: false,
					error: null,
					loadMore: null,
				},
				activeReadingId: "reading-2" as Id<"readings">,
			},
		}),
	);
	expect(marked.replaceAll(/<[^>]+>/g, "")).toContain(
		"Bank·2 readings: 🏦 🪑",
	);
	expect(marked).toMatch(/aria-current="true"[^>]*>🪑</);
	expect(marked).not.toMatch(/aria-current="true"[^>]*>🏦</);
	expect(attestationMarkup).not.toContain('role="alert"');
});

test("an Attestation holding a piece of a fused word reaches its Fusion", () => {
	const fusion = {
		spelling: "im",
		components: [
			{ span: "i", surface: "in" },
			{ span: "m", surface: "dem" },
		],
	};
	const wald = {
		...presentedSurface("Wald", "Wald", "NOUN"),
		lemma: {
			...presentedLemma("Wald", "NOUN"),
			coreFeatures: { gender: "Masc" },
		},
		inflectionalFeatures: {
			case: "Dat",
			gender: "Masc",
			number: "Sing",
		},
	};
	const attestation = {
		kind: "Attestation",
		target: { kind: "Attestation", attestationId: "attestation-1" },
		source: {
			scrollId: "text-1",
			sentencePosition: 0,
			sentenceSnippet: "Ich bin im Wald.",
			segments: [
				{ kind: "ResolvableText", text: "Ich" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "bin" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "i" },
				{ kind: "ResolvableText", text: "m" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "Wald" },
				{ kind: "Punctuation", text: "." },
			],
			memberSegmentIndices: [5, 7],
			origin: { kind: "Scroll" },
			target: {
				kind: "Scroll",
				scrollId: "text-1",
				focusAttestationId: "attestation-1",
				title: "Ich bin im Wald.",
			},
		},
		presented: {
			members: [
				{ attested: "m", orthography: "Fused", fusion, component: 1 },
				{ attested: "Wald", orthography: "Standard" },
			],
			valencyMembers: [],
			realizationCoverage: "Full",
			surface: wald,
			fusions: [
				{
					...fusion,
					realized: [1],
					oneLiner: "„im“ ist „in dem“.",
				},
			],
		},
		surfaceTarget: {
			kind: "Surface",
			language: "de",
			normalizedSurface: "Wald",
		},
		reading: {
			emojiDescription: "🌲",
			target: { kind: "Reading", readingId: "reading-1" },
		},
	} as unknown as NoteDataFor<"Attestation">;
	const markup = renderToStaticMarkup(renderNote({ noteData: attestation }));
	expect(markup).not.toContain('role="alert"');
	expect(markup).toContain(">Fusion</h2>");
	expect(markup.replaceAll(/<[^>]+>/g, "")).toContain("im = in + dem");
	expect(markup).toContain('data-realized="true"');
	expect(markup).toContain("„im“ ist „in dem“.");
	// The Heading spells the fused word whole and says what it stands for.
	expect(markup.replaceAll(/<[^>]+>/g, "")).toContain("im Wald·im = in dem");
	// A click on the article piece emphasises that piece.
	const clicked = renderToStaticMarkup(
		renderNote({
			noteData: attestation,
			capabilities: {
				follow: () => {},
				pagination: {
					hasMore: false,
					isLoading: false,
					error: null,
					loadMore: null,
				},
				clickedSegmentIndex: 5,
			},
		}),
	);
	expect(clicked).toContain('data-clicked-piece="true">m</span>');
	expect(clicked).toMatch(/text-ink-muted">i<\/span>/);
	const bare = {
		...attestation,
		presented: { ...attestation.presented, fusions: [] },
	} as NoteDataFor<"Attestation">;
	expect(renderToStaticMarkup(renderNote({ noteData: bare }))).not.toContain(
		">Fusion</h2>",
	);
});

test("Surface Notes use the universal pipeline without an outer route", () => {
	const surface = surfaceNote();
	const markup = renderToStaticMarkup(renderNote({ noteData: surface }));
	expect(markup).not.toContain('role="alert"');
});

test("Surface Note pages merge every analysis without replacing the aggregate", async () => {
	const first = {
		...surfaceNote(),
		analyses: surfaceNote().analyses.slice(0, 1),
		continueCursor: "surface-page-2",
		isDone: false,
	};
	const second = {
		analyses: surfaceNote().analyses.slice(1),
		continueCursor: "",
		isDone: true,
	};
	const loader = createPaginatedNoteLoader(first, async (cursor) => {
		expect(cursor).toBe("surface-page-2");
		return second;
	});
	await loader.loadMore();
	expect(loader.current().note.analyses).toHaveLength(2);
	expect(loader.current().hasMore).toBe(false);
});

test("Surface capability objects remain accepted at the public seam", () => {
	const surface = surfaceNote();
	const card = renderToStaticMarkup(
		renderNote({
			noteData: surface,
			capabilities: {
				presentation: "Card",
				activeAnalysisKey: "surface-verb" as Id<"surfaces">,
				follow: () => {},
			},
		}),
	);
	const sheet = renderToStaticMarkup(
		renderNote({
			noteData: surface,
			capabilities: {
				presentation: "Sheet",
				activeAnalysisKey: "surface-noun" as Id<"surfaces">,
				follow: () => {},
			},
		}),
	);
	expect(card).not.toContain('role="alert"');
	expect(sheet).not.toContain('role="alert"');
});

test("Surface Note Direction B renders clean 2-beat sub-header, drops 'Also met', collapses single-analysis Routes, and uses headless 'Seen in' quote", () => {
	const enriched = {
		kind: "Surface",
		target: {
			kind: "Surface",
			language: "de",
			normalizedSurface: "unterschiedlichen",
		},
		analyses: [
			{
				analysisKey: "surface-adj",
				surfaceId: "surface-adj",
				lemmaId: "lemma-adj",
				presented: {
					...presentedSurface(
						"unterschiedlichen",
						"unterschiedlich",
						"ADJ",
					),
					inflectionalFeatures: {
						case: "Dat",
						gender: null,
						number: "Plur",
						degree: "Pos",
					},
				},
				lemmaTarget: { kind: "Lemma", lemmaId: "lemma-adj" },
				concepts: [
					{
						guideId: "de/case-dat",
						title: "Dative",
						shortLabel: "Dative",
						reason: "surface:case:Dat",
					},
					{
						guideId: "de/adj-declension",
						title: "Adjective endings",
						shortLabel: "Adjective endings",
						reason: "surface:adj-declension",
					},
				],
			},
		],
		anchorStrip: {
			baseForm: "unterschiedlich",
			currentForm: "unterschiedlichen",
			stemDiff: { stem: "unterschiedlich", ending: "en" },
		},
		sourceContexts: [
			{
				attestationId: "att-1",
				scrollId: "scroll-1",
				sentencePosition: 0,
				sentenceSnippet: "Mit unterschiedlichen Meinungen.",
				segments: [
					{ kind: "ResolvableText", text: "Mit" },
					{ kind: "Whitespace", text: " " },
					{ kind: "ResolvableText", text: "unterschiedlichen" },
					{ kind: "Whitespace", text: " " },
					{ kind: "ResolvableText", text: "Meinungen" },
					{ kind: "Punctuation", text: "." },
				],
				memberSegmentIndices: [2],
				origin: { kind: "Scroll" },
				target: {
					kind: "Scroll",
					scrollId: "scroll-1",
					focusAttestationId: "att-1",
					title: "Mit unterschiedlichen Meinungen.",
				},
			},
		],
		continueCursor: "",
		isDone: true,
	} as unknown as NoteDataFor<"Surface">;

	const markup = renderToStaticMarkup(
		renderNote({
			noteData: enriched,
			capabilities: {
				presentation: "Sheet",
				activeAnalysisKey: "surface-adj" as Id<"surfaces">,
				follow: () => {},
			},
		}),
	);
	// Beat 1: clickable Lemma link · inflection description · bare mono ending (Geist Sans, no serif anchor box, no "Also met")
	expect(markup).toContain('data-slot="surface-identity"');
	expect(markup).toContain(">unterschiedlich</bdi></button>");
	expect(markup).toContain(">dative plural</span>");
	expect(markup).toContain('data-slot="surface-ending"');
	expect(markup).toContain(">-en</span>");
	expect(markup).not.toContain('data-slot="surface-anchor-strip"');
	expect(markup).not.toContain("Also met");
	expect(markup).not.toContain('data-slot="note-tags"');

	// Beat 2: Whisper-Chrome concept chips
	expect(markup).toContain('data-slot="surface-concept-chips"');
	expect(markup).not.toContain('data-slot="surface-analysis-concepts"');
	expect(markup).toContain(">Dative</span>");
	expect(markup).toContain(">Adjective endings</span>");

	// Single-analysis Sheet collapses duplicate Routes section and renders headless "Seen in" quote
	expect(markup).not.toContain(">Form of</h2>");
	expect(markup).not.toContain(">Analyses</h2>");
	expect(markup).toContain('data-slot="surface-source-contexts"');
	expect(markup).toContain('aria-label="Seen in"');
	expect(markup).toContain('data-headless="true"');
	expect(markup).not.toContain("Your encounters");

	// Multi-analysis Surface Sheet keeps "Form of" and explicit "Seen in" headings
	const multi = {
		...enriched,
		analyses: [
			...enriched.analyses,
			{
				analysisKey: "surface-other",
				surfaceId: "surface-other",
				lemmaId: "lemma-other",
				presented: presentedSurface(
					"unterschiedlichen",
					"unterschiedlichen",
					"VERB",
				),
				lemmaTarget: { kind: "Lemma", lemmaId: "lemma-other" },
			},
		],
	} as unknown as NoteDataFor<"Surface">;
	const multiMarkup = renderToStaticMarkup(
		renderNote({
			noteData: multi,
			capabilities: {
				presentation: "Sheet",
				activeAnalysisKey: "surface-adj" as Id<"surfaces">,
				follow: () => {},
			},
		}),
	);
	expect(multiMarkup).toContain(">Form of</h2>");
	expect(multiMarkup).toContain(">Seen in</h2>");

	// Surface Card renders Editorial Index 2-beat layout: route + mono ending above 1 hairline, live deck-interactive chips below
	const cardMarkup = renderToStaticMarkup(
		renderNote({
			noteData: enriched,
			capabilities: {
				presentation: "Card",
				activeAnalysisKey: "surface-adj" as Id<"surfaces">,
				follow: () => {},
			},
		}),
	);
	expect(cardMarkup).toContain('data-slot="surface-card-ending"');
	expect(cardMarkup).toContain(">-en</span>");
	expect(cardMarkup).toContain('data-slot="surface-card-concept-chips"');
	expect(cardMarkup).toContain('data-deck-interactive="true"');
});

test("Attestation Notes weave concepts into AttestationSubHeader and Fusion block without duplicating or showing raw UD soup", () => {
	const fusion = {
		spelling: "im",
		components: [
			{ span: "i", surface: "in" },
			{ span: "m", surface: "dem" },
		],
	};
	const attestation = {
		kind: "Attestation",
		target: { kind: "Attestation", attestationId: "attestation-1" },
		source: {
			scrollId: "text-1",
			sentencePosition: 0,
			sentenceSnippet: "Ich bin im Wald.",
			segments: [
				{ kind: "ResolvableText", text: "Ich" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "bin" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "i" },
				{ kind: "ResolvableText", text: "m" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "Wald" },
				{ kind: "Punctuation", text: "." },
			],
			memberSegmentIndices: [5, 7],
			origin: { kind: "Scroll" },
			target: {
				kind: "Scroll",
				scrollId: "text-1",
				focusAttestationId: "attestation-1",
				title: "Ich bin im Wald.",
			},
		},
		presented: {
			members: [
				{ attested: "m", orthography: "Fused", fusion, component: 1 },
				{ attested: "Wald", orthography: "Standard" },
			],
			valencyMembers: [],
			realizationCoverage: "Full",
			surface: {
				...presentedSurface("Wald", "Wald", "NOUN"),
				inflectionalFeatures: {
					case: "Dat",
					gender: "Masc",
					number: "Sing",
				},
			},
			fusions: [
				{
					...fusion,
					realized: [1],
					oneLiner: "„im“ ist „in dem“.",
				},
			],
		},
		concepts: [
			{
				guideId: "de/case-dat",
				title: "Dative (Dativ)",
				shortLabel: "Dat",
				reason: "inflection",
			},
			{
				guideId: "de/preposition-article-fusions",
				title: "Preposition + article fusions",
				shortLabel: "Preposition + article fusions",
				reason: "fusion",
			},
		],
		surfaceTarget: {
			kind: "Surface",
			language: "de",
			normalizedSurface: "Wald",
		},
		reading: {
			emojiDescription: "🌲",
			target: { kind: "Reading", readingId: "reading-1" },
		},
	} as unknown as NoteDataFor<"Attestation">;

	const markup = renderToStaticMarkup(renderNote({ noteData: attestation }));
	expect(markup).toContain('data-slot="attestation-subheader"');
	expect(markup).toContain('data-slot="attestation-concept-chips"');
	expect(markup).toContain('data-slot="fusion-concept-chips"');
	expect(markup).toContain("Preposition + article fusions");
	// Fusion chip appears once (inside the Fusion block), not duplicated in AttestationSubHeader
	expect(
		markup.split("Preposition + article fusions").length - 1,
	).toBeLessThanOrEqual(2);
	// Raw UD inflection soup ("Dat · Masc · Sing") is suppressed when concepts are rendered
	expect(markup).not.toContain("Dat · Masc · Sing");
	// Renamed "Dictionary entry" route section with RouteMark outside LinkButton
	expect(markup).toContain(">Dictionary entry</h2>");
	expect(markup).not.toMatch(
		/<button[^>]*data-slot="link-button"[^>]*>[^<]*<span[^>]*data-slot="mark"/,
	);
});

test("Lemma Notes render LemmaSubHeader with quiet metadata and clickable concept chips, weaving participle concepts into Participial adjectives", () => {
	const lemma = {
		kind: "Lemma",
		target: { kind: "Lemma", lemmaId: "lemma-sep" },
		presented: {
			...presentedLemma("aufstehen", "VERB"),
			coreFeatures: { hasSepPrefix: "auf" },
		},
		participialAdjectives: [
			{
				readingId: "reading-part",
				canonicalForm: "aufgestanden",
				emojiDescription: "🧍",
				target: { kind: "Reading", readingId: "reading-part" },
			},
		],
		formations: [],
		concepts: [
			{
				guideId: "de/separable-verbs",
				title: "Separable Verbs (Trennbare Verben)",
				shortLabel: "Separable Verbs",
				reason: "core",
			},
			{
				guideId: "de/participles",
				title: "Participles (Partizip I & II)",
				shortLabel: "Participles",
				reason: "participle",
			},
		],
		connections: {
			surfaces: [],
			readings: [
				{
					readingId: "reading-1",
					emojiDescription: "🌅",
					target: { kind: "Reading", readingId: "reading-1" },
				},
			],
			sameWrittenForm: [],
			continueCursor: "",
			isDone: true,
		},
	} as unknown as NoteDataFor<"Lemma">;

	const markup = renderToStaticMarkup(renderNote({ noteData: lemma }));
	expect(markup).toContain('data-slot="lemma-subheader"');
	expect(markup).toContain('data-slot="lemma-metadata"');
	expect(markup).toContain("separable (auf-)");
	expect(markup).toContain('data-slot="lemma-concept-chips"');
	expect(markup).toContain("Separable Verbs");
	expect(markup).toContain('data-slot="lemma-participle-concepts"');
	expect(markup).toContain("Participles");
	// Lemma metadata sits in LemmaSubHeader, not duplicated in a bottom NoteTags footer
	expect(markup).not.toContain('data-slot="note-tags"');
});

function surfaceNote(): NoteDataFor<"Surface"> {
	return {
		kind: "Surface",
		target: { kind: "Surface", language: "de", normalizedSurface: "Bank" },
		analyses: [
			{
				analysisKey: "surface-noun",
				surfaceId: "surface-noun",
				lemmaId: "lemma-noun",
				presented: presentedSurface("Bank", "Bank", "NOUN"),
				lemmaTarget: { kind: "Lemma", lemmaId: "lemma-noun" },
			},
			{
				analysisKey: "surface-verb",
				surfaceId: "surface-verb",
				lemmaId: "lemma-verb",
				presented: {
					...presentedSurface("Bank", "banken", "VERB"),
					inflectionalFeatures: { Mood: "Ind" },
				},
				lemmaTarget: { kind: "Lemma", lemmaId: "lemma-verb" },
			},
		],
		continueCursor: "",
		isDone: true,
	} as unknown as NoteDataFor<"Surface">;
}

function presentedLemma(canonicalForm: string, kind: string) {
	return {
		unitKind: "Lemma",
		language: "de",
		canonicalForm,
		family: "Lexeme",
		kind,
		coreFeatures: {},
	};
}

function presentedSurface(
	normalizedSurface: string,
	canonicalForm: string,
	kind: string,
) {
	return {
		unitKind: "Surface",
		language: "de",
		normalizedSurface,
		spelling: { kind: "Canonical" },

		surfaceFeatures: {},
		lemma: presentedLemma(canonicalForm, kind),
		inflectionalFeatures: {},
	};
}
