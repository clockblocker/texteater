import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import {
	isPrimaryMeaningPending,
	type NoteDataFor,
	renderNote,
} from "../src/notes";

type ReadingNote = NoteDataFor<"Reading">;

function baseReading(overrides: Partial<ReadingNote> = {}): ReadingNote {
	return {
		kind: "Reading",
		target: { kind: "Reading", readingId: "reading-1" as never },
		reading: {
			unitKind: "Reading",
			ownerKind: "Reading",
			ownerKey: "reading:frau",
			readingId: "reading-1" as never,
			emojiDescription: "👩",
			lemma: {
				unitKind: "Lemma",
				ownerKind: "Lemma",
				ownerKey: "lemma:frau",
				lemmaId: "lemma-1" as never,
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Frau",
				coreFeatures: { gender: "Fem" },
			},
		},
		knowledgeState: { status: "Full", activity: "Idle" },
		personalAnnotation: "",
		knowledge: {
			translations: {
				en: [[{ kind: "Text", text: "woman" }]],
				ru: [[{ kind: "Text", text: "женщина" }]],
			},
			definition: "Eine erwachsene weibliche Person.",
		},
		knowledgeUpdatedAt: null,
		definitionText: { state: "Absent" },
		relations: [],
		relationsTruncated: false,
		grammaticalAlternatives: [],
		pendingRelations: [],
		structuralReferences: [],
		sourceContexts: {
			page: [
				{
					attestationId: "att-1" as never,
					scrollId: "scroll-1" as never,
					sentencePosition: 0,
					sentenceSnippet: "Die Frau spricht.",
					segments: [
						{ kind: "ResolvableText", text: "Die" },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "Frau" },
					],
					memberSegmentIndices: [2],
					memberTexts: ["Frau"],
					origin: { kind: "Scroll" },
					target: { kind: "Scroll", scrollId: "scroll-1" as never },
				},
			],
			continueCursor: "",
			isDone: true,
		},
		...overrides,
	} as unknown as ReadingNote;
}

describe("isPrimaryMeaningPending (Decision A3 Beat 2)", () => {
	test("holds pending while Loading and any enabled primary aspect is missing", () => {
		expect(
			isPrimaryMeaningPending(
				{
					knowledge: {
						translations: {
							en: [[{ kind: "Text", text: "woman" }]],
						},
					},
					knowledgeState: { status: "Partial", activity: "Loading" },
				},
				DEFAULT_KNOWLEDGE_SETTINGS,
			),
		).toBe(true);

		expect(
			isPrimaryMeaningPending(
				{
					knowledge: {
						translations: {
							en: [[{ kind: "Text", text: "woman" }]],
							ru: [[{ kind: "Text", text: "женщина" }]],
						},
					},
					knowledgeState: { status: "Partial", activity: "Loading" },
				},
				DEFAULT_KNOWLEDGE_SETTINGS,
			),
		).toBe(true);
	});

	test("releases as soon as all enabled aspects arrive even if secondary blocks are still Loading", () => {
		expect(
			isPrimaryMeaningPending(
				{
					knowledge: {
						translations: {
							en: [[{ kind: "Text", text: "woman" }]],
							ru: [[{ kind: "Text", text: "женщина" }]],
						},
						definition: "Eine erwachsene weibliche Person.",
					},
					knowledgeState: { status: "Partial", activity: "Loading" },
				},
				DEFAULT_KNOWLEDGE_SETTINGS,
			),
		).toBe(false);
	});

	test("releases when activity stops Loading so partial results never stall", () => {
		expect(
			isPrimaryMeaningPending(
				{
					knowledge: {
						translations: {
							en: [[{ kind: "Text", text: "woman" }]],
						},
					},
					knowledgeState: { status: "Partial", activity: "Idle" },
				},
				DEFAULT_KNOWLEDGE_SETTINGS,
			),
		).toBe(false);
	});
});

describe("Two-beat Reading presentation", () => {
	test("Frame-0 resolving Reading shows calm text-ink-soft clicked words, zero word-sheen, zero emoji bone, and real SourceQuote", () => {
		const pendingNote = baseReading({
			reading: {
				...baseReading().reading,
				emojiDescription: "",
				lemma: {
					...baseReading().reading.lemma,
					kind: "ADV",
					canonicalForm: "Frau",
					coreFeatures: {},
				},
			} as ReadingNote["reading"],
			knowledgeState: { status: "Absent", activity: "Loading" },
			knowledge: {},
			pending: {
				identity: true,
				routeUnknown: true,
				emojiDescription: true,
				headword: { words: "Frau", resolving: true },
			},
		});

		const html = renderToStaticMarkup(
			renderNote({
				noteData: pendingNote,
			}),
		);
		expect(html).toContain("text-ink-soft");
		expect(html).toContain("<bdi>Frau</bdi>");
		expect(html).toContain("Die");
		expect(html).not.toContain("word-sheen");
		expect(html).not.toContain("bg-clip-text");
		expect(html).not.toContain("Loading icon");
		expect(html).not.toContain("data-gender");
		expect(html).not.toContain("Adverb");
	});

	test("Beat 2 holds both Translations and Definition in placeholders until Definition lands, then fades both together", () => {
		const partialNote = baseReading({
			knowledgeState: { status: "Partial", activity: "Loading" },
			knowledge: {
				translations: {
					en: [[{ kind: "Text", text: "woman" }]],
					ru: [[{ kind: "Text", text: "женщина" }]],
				},
			},
		});
		const partialHtml = renderToStaticMarkup(
			renderNote({ noteData: partialNote }),
		);
		expect(partialHtml).not.toContain("woman");
		expect(partialHtml).not.toContain("женщина");
		expect(partialHtml.match(/aria-busy="true"/g)).toHaveLength(2);

		const readyHtml = renderToStaticMarkup(
			renderNote({
				noteData: baseReading(),
				capabilities: {
					knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
					sourceContexts: {
						items: baseReading().sourceContexts.page,
						hasMore: false,
						isLoading: false,
						error: null,
						loadMore: null,
					},
					personalAnnotation: {
						isSaving: false,
						error: null,
						save: null,
					},
					arrival: { meaning: true },
					follow: () => {},
				},
			}),
		);
		expect(readyHtml).toContain("woman");
		expect(readyHtml).toContain("женщина");
		expect(readyHtml).toContain("Eine erwachsene weibliche Person.");
		expect(readyHtml.match(/note-arrival/g)).toHaveLength(2);
	});

	test("Available Reading Frame 0 renders zero note-arrival classes and zero aria-busy", () => {
		const html = renderToStaticMarkup(
			renderNote({ noteData: baseReading() }),
		);
		expect(html).not.toContain("note-arrival");
		expect(html).not.toContain('aria-busy="true"');
	});
});
