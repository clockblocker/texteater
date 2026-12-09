import { expect, test } from "bun:test";
import type { FunctionReturnType } from "convex/server";
import { renderToStaticMarkup } from "react-dom/server";

import type { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import { renderNote } from "../src/notes";

type ReadingNote = Extract<
	NonNullable<FunctionReturnType<typeof api.readingNotes.get>>,
	{ readonly kind: "Reading" }
>;
type ReadingPresentationCapabilities = NonNullable<
	Extract<
		Parameters<typeof renderNote>[0],
		{ readonly noteData: { readonly kind: "Reading" } }
	>["capabilities"]
>;

const BREAKDOWN_SENTENCE: NonNullable<ReadingNote["breakdownText"]> = {
	sentenceId: "sentences-breakdown" as Id<"sentences">,
	position: 0,
	paragraph: 0,
	language: "de",
	stitchedText: "eine Rolle spielen",
	segments: [
		{
			index: 0,
			kind: "ResolvableText",
			text: "eine",
			encountered: false,
			unit: {
				segments: [0, 2],
				route: { language: "de", family: "Lexeme", kind: "NOUN" },
			},
		},
		{ index: 1, kind: "Whitespace", text: " ", encountered: false },
		{
			index: 2,
			kind: "ResolvableText",
			text: "Rolle",
			encountered: false,
			unit: {
				segments: [0, 2],
				route: { language: "de", family: "Lexeme", kind: "NOUN" },
			},
		},
		{ index: 3, kind: "Whitespace", text: " ", encountered: false },
		{
			index: 4,
			kind: "ResolvableText",
			text: "spielen",
			encountered: false,
			unit: {
				segments: [4],
				route: { language: "de", family: "Lexeme", kind: "VERB" },
			},
		},
	],
};

function renderLocutionNote(
	presentation: "Sheet" | "Card",
	options: {
		readonly breakdownText?: ReadingNote["breakdownText"];
		readonly sourceContexts?: ReadingNote["sourceContexts"]["page"];
	} = {},
) {
	const note = {
		kind: "Reading",
		target: { kind: "Reading", readingId: "readings-locution" },
		reading: {
			unitKind: "Reading",
			ownerKind: "Reading",
			ownerKey: "reading:eine-rolle-spielen",
			readingId: "readings-locution",
			emojiDescription: "🎭",
			lemma: {
				unitKind: "Lemma",
				ownerKind: "Lemma",
				ownerKey: "lemma:eine-rolle-spielen",
				lemmaId: "lemmas-locution",
				language: "de",
				family: "Locution",
				kind: "VERB",
				canonicalForm: "eine Rolle spielen",
				coreFeatures: {},
			},
		},
		knowledgeState: { status: "Full", activity: "Idle" },
		personalAnnotation: "",
		knowledge: {},
		knowledgeUpdatedAt: null,
		definitionText: { state: "Absent" },
		relations: [],
		relationsTruncated: false,
		grammaticalAlternatives: [],
		pendingRelations: [],
		structuralReferences: [],
		breakdown: {
			constituents: [
				{
					letters: "eine Rolle",
					target: {
						canonicalForm: "Rolle",
						family: "Lexeme",
						kind: "NOUN",
						link: {
							kind: "Shadow",
							shadowId: "shadows-rolle" as Id<"shadows">,
						},
					},
				},
				{ letters: " " },
				{
					letters: "spielen",
					target: {
						canonicalForm: "spielen",
						family: "Lexeme",
						kind: "VERB",
						link: {
							kind: "Lemma",
							lemmaId: "lemmas-spielen" as Id<"lemmas">,
						},
					},
				},
			],
		},
		...(options.breakdownText
			? { breakdownText: options.breakdownText }
			: {}),
		sourceContexts: {
			page: options.sourceContexts ?? [],
			continueCursor: "",
			isDone: true,
		},
	} as unknown as ReadingNote;

	const capabilities: ReadingPresentationCapabilities = {
		presentation,
		knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
		sourceContexts: {
			items: options.sourceContexts ?? [],
			hasMore: false,
			isLoading: false,
			error: null,
			loadMore: null,
		},
		personalAnnotation: { isSaving: false, error: null, save: null },
		...(presentation === "Sheet"
			? {
					breakdown: {
						selectedSegmentKey: null,
						error: null,
						selectSegment: async () => {},
					},
				}
			: {}),
		follow: () => {},
	};

	return renderToStaticMarkup(renderNote({ noteData: note, capabilities }));
}

test("a Sheet with a Breakdown Text renders clickable ReaderSegments separated by a middot between units", () => {
	const html = renderLocutionNote("Sheet", {
		breakdownText: BREAKDOWN_SENTENCE,
	});
	expect(html).toContain('data-slot="breakdown-sentence"');
	expect(html).toContain('data-segment="0"');
	expect(html).toContain('data-segment-group="0,2"');
	expect(html).toContain('data-segment="4"');
	expect(html).toContain(">eine<");
	expect(html).toContain(">Rolle<");
	expect(html).toContain("> · <");
	expect(html).toContain(">spielen<");
	expect(html).not.toContain('data-slot="link-button"');
});

test("a Card keeps the static ConstituentsLine links", () => {
	const html = renderLocutionNote("Card", {
		breakdownText: BREAKDOWN_SENTENCE,
	});
	expect(html).not.toContain('data-slot="breakdown-sentence"');
	expect(html).toContain('data-breakdown-line="constituents"');
	expect(html).toContain(">eine Rolle<");
});

test("a Breakdown Source Context quote prefixes the phraseme emoji without repeating its wording", () => {
	const html = renderLocutionNote("Sheet", {
		sourceContexts: [
			{
				attestationId: "attestations-rolle" as Id<"attestations">,
				scrollId: "scrolls-breakdown" as Id<"scrolls">,
				sentencePosition: 0,
				sentenceSnippet: "eine Rolle spielen",
				segments: [
					{ kind: "ResolvableText", text: "eine", gender: "Fem" },
					{ kind: "Whitespace", text: " " },
					{ kind: "ResolvableText", text: "Rolle", gender: "Fem" },
					{ kind: "Whitespace", text: " " },
					{ kind: "ResolvableText", text: "spielen" },
				],
				memberSegmentIndices: [0, 2],
				memberTexts: ["eine", "Rolle"],
				origin: {
					kind: "Breakdown",
					readingId: "readings-locution" as Id<"readings">,
					emojiDescription: "🎭",
					canonicalForm: "eine Rolle spielen",
					reflexive: null,
				},
				target: {
					kind: "Reading",
					readingId: "readings-locution" as Id<"readings">,
				},
			},
		],
	});
	expect(html).toContain('data-origin="Breakdown"');
	expect(html).toContain(">🎭<");
	// Does not duplicate "eine Rolle spielen: eine Rolle spielen".
	expect(html).not.toContain("eine Rolle spielen:");
});
