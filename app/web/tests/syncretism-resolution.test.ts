import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { makeSurfaceId } from "dumdict";
import { syncretize } from "dumling";
import type * as Dumling from "dumling/types";
import { api, internal } from "../convex/_generated/api";
import { resolvedGrammaticalActionResult } from "../convex/model/grammarCheckpoint";
import {
	lemmaValue,
	readingValue,
	surfaceValue,
} from "../convex/model/occurrenceAttestations";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../server/linguisticIdentity";
import { projectResolutionGrammar } from "../server/resolutionSessionProjection";
import { createTestConvex, submitText } from "./support/convex";
import { enableDeploymentFlags } from "./support/deploymentFlags";
import { type Selection, startSession } from "./support/occurrences";

enableDeploymentFlags();

beforeEach(() => {
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
});

function einemSyncretism() {
	const masc = {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "PRON",
		canonicalForm: "einem",
		coreFeatures: {
			case: "Dat",
			number: "Sing",
			person: null,
			polite: null,
			poss: null,
			pronType: "Ind",
			gender: "Masc",
		},
	} as const satisfies Dumling.Lemma<"de", "Lexeme", "PRON">;
	const neut = {
		...masc,
		coreFeatures: { ...masc.coreFeatures, gender: "Neut" },
	} as const satisfies Dumling.Lemma<"de", "Lexeme", "PRON">;
	const lemma = syncretize([masc, neut]);
	const surface = {
		unitKind: "Surface",
		language: "de",
		lemma,
		normalizedSurface: "einem",
		spelling: { kind: "Canonical" },
		surfaceFeatures: null,
		inflectionalFeatures: null,
	} as const satisfies Dumling.Surface<"de", "Lexeme", "PRON">;
	const reading = {
		unitKind: "Reading",
		lemma,
		emojiDescription: "1⃣",
	} as const satisfies Dumling.Reading<"de", "Lexeme", "PRON">;
	const attestation = {
		unitKind: "Attestation",
		surface,
		members: [{ attested: "einem", orthography: "Standard" }],
		realizationCoverage: "Full",
		articleEvidence: null,
	} as const satisfies Dumling.Attestation<"de">;
	return { lemma, surface, reading, attestation };
}

function jedemSurfaceSyncretism() {
	const jeder = {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "PRON",
		canonicalForm: "jeder",
		coreFeatures: {
			case: null,
			number: null,
			person: null,
			polite: null,
			poss: null,
			pronType: "Tot",
			gender: null,
		},
	} as const satisfies Dumling.Lemma<"de", "Lexeme", "PRON">;
	const stem = (gender: "Masc" | "Neut") =>
		({
			unitKind: "Surface",
			language: "de",
			lemma: jeder,
			normalizedSurface: "jedem",
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			inflectionalFeatures: {
				case: "Dat",
				gender,
				number: "Sing",
				"gender[psor]": null,
				"number[psor]": null,
			},
		}) as const satisfies Dumling.Surface<"de", "Lexeme", "PRON">;
	const surface = syncretize([stem("Masc"), stem("Neut")]);
	const reading = {
		unitKind: "Reading",
		lemma: jeder,
		emojiDescription: "👥",
	} as const satisfies Dumling.Reading<"de", "Lexeme", "PRON">;
	const attestation = {
		unitKind: "Attestation",
		surface,
		members: [{ attested: "jedem", orthography: "Standard" }],
		realizationCoverage: "Full",
		articleEvidence: null,
	} as const satisfies Dumling.Attestation<"de">;
	return { lemma: jeder, surface, reading, attestation };
}

test("Lemma Syncretism (einem) survives checkpoint advance, restore, commit, reuse, facets, and Reading Note", async () => {
	const t = createTestConvex();
	const visitorId = "visitor-syncretism-lemma";
	const { sentenceIds } = await submitText(t, [
		["ChatGPT", " ", "bietet", " ", "einem", " ", "an", "."],
	]);
	const sentenceId = sentenceIds[0];
	if (!sentenceId) throw new Error("Expected sentence");

	const segments = await t.run((ctx) =>
		ctx.db
			.query("segments")
			.withIndex("by_sentence_id_and_index", (q) =>
				q.eq("sentenceId", sentenceId),
			)
			.collect(),
	);
	const clickedSegment = segments.find((segment) => segment.text === "einem");
	if (!clickedSegment) throw new Error("Expected einem segment");

	const selection: Selection = {
		requestId: "req-einem-syncretism",
		visitorId,
		sentenceId,
		clickedSegmentIndex: clickedSegment.index,
	};
	const guard = await startSession(t, selection);

	const { lemma, surface, reading, attestation } = einemSyncretism();
	const grammatical = {
		decision: "Resolved" as const,
		language: "de" as const,
		encounter: {
			sentence: {
				id: sentenceId,
				language: "de" as const,
				segments: segments
					.sort((a, b) => a.index - b.index)
					.map(({ kind, text }) => ({ kind, text })),
			},
			target: {
				family: "Lexeme" as const,
				kind: "PRON" as const,
				memberSegmentIndices: [clickedSegment.index],
			},
		},
		attestation,
	};

	const started = await t.mutation(internal.resolutionSessions.beginRun, {
		guard,
	});
	expect(started).not.toBeNull();

	// 1. Save GrammarAvailable with Lemma Syncretism checkpoint (previously threw ArgumentValidationError).
	const advanced = await t.mutation(internal.resolutionSessions.advance, {
		guard,
		progress: "GrammarAvailable",
		grammar: projectResolutionGrammar(grammatical),
		grammaticalCheckpoint: resolvedGrammaticalActionResult(grammatical),
	});
	expect(advanced).toBe(true);

	// Verify checkpoint restores intact with syncretic & syncretized.
	const storedSession = await t.run((ctx) =>
		ctx.db
			.query("resolutionSessions")
			.withIndex("by_request_id", (q) =>
				q.eq("requestId", selection.requestId),
			)
			.unique(),
	);
	expect(
		storedSession?.grammaticalCheckpoint?.attestation.surface.lemma
			.syncretic,
	).toEqual(["gender"]);
	expect(
		storedSession?.grammaticalCheckpoint?.attestation.surface.lemma
			.syncretized,
	).toHaveLength(2);

	// 2. Commit resolved click.
	const committed = await t.mutation(
		internal.persistence.persistResolvedClick,
		{
			...selection,
			sessionGuard: guard,
			reading: readingValue(reading, lemma),
			readingKey: readingIdentityKey(reading),
			readingDecision: "New",
			occurrence: {
				memberSegmentIndices: [clickedSegment.index],
				attestation: {
					...attestation,
					members: attestation.members.map((m) => ({ ...m })),
					surface: surfaceValue(surface, lemma),
				},
				surfaceKey: makeSurfaceId("de", surface),
				lemmaKey: lemmaIdentityKey(lemma),
			},
		},
	);
	expect(committed.status).toBe("Committed");
	if (committed.status !== "Committed") throw new Error("Expected Committed");

	// 3. Verify lemmas table stored syncretic & syncretized, and encounter facets excluded PRON.syncretic.
	const [storedLemma, facets] = await t.run(async (ctx) => {
		const lemmaDoc = await ctx.db
			.query("lemmas")
			.withIndex("by_lemma_key", (q) =>
				q.eq("lemmaKey", lemmaIdentityKey(lemma)),
			)
			.unique();
		const facetDocs = await ctx.db
			.query("visitorEncounterFacets")
			.collect();
		return [lemmaDoc, facetDocs] as const;
	});
	expect(storedLemma?.syncretic).toEqual(["gender"]);
	expect(storedLemma?.syncretized).toHaveLength(2);
	expect(facets).toEqual([]);

	// 4. Verify resolutionContext.load returns reusable attestation & lemma candidates with syncretism intact.
	const context = await t.query(internal.resolutionContext.load, {
		requestId: "req-einem-reuse",
		visitorId,
		sentenceId,
		clickedSegmentIndex: clickedSegment.index,
	});
	const reusedLemma = context.reusable?.grammatical.attestation.surface.lemma;
	expect(
		reusedLemma && "syncretic" in reusedLemma
			? reusedLemma.syncretic
			: undefined,
	).toEqual(["gender"]);
	expect(
		reusedLemma && "syncretized" in reusedLemma
			? reusedLemma.syncretized
			: undefined,
	).toHaveLength(2);

	// 5. Verify Reading Note query passes Convex returns validation with syncretic Lemma identity.
	const note = await t.query(api.readingNotes.get, {
		readingId: committed.readingId,
		visitorId,
	});
	expect(note?.kind).toBe("Reading");
	if (note?.kind !== "Reading") throw new Error("Expected Reading Note");
	expect(note.reading.lemma.canonicalForm).toBe("einem");
	expect(
		"syncretic" in note.reading.lemma ? note.reading.lemma.syncretic : null,
	).toEqual(["gender"]);
});

test("Surface Syncretism (jedem) survives checkpoint advance, commit, reuse, facets, and Reading Note", async () => {
	const t = createTestConvex();
	const visitorId = "visitor-syncretism-surface";
	const { sentenceIds } = await submitText(t, [
		["Das", " ", "hilft", " ", "jedem", "."],
	]);
	const sentenceId = sentenceIds[0];
	if (!sentenceId) throw new Error("Expected sentence");

	const segments = await t.run((ctx) =>
		ctx.db
			.query("segments")
			.withIndex("by_sentence_id_and_index", (q) =>
				q.eq("sentenceId", sentenceId),
			)
			.collect(),
	);
	const clickedSegment = segments.find((segment) => segment.text === "jedem");
	if (!clickedSegment) throw new Error("Expected jedem segment");

	const selection: Selection = {
		requestId: "req-jedem-syncretism",
		visitorId,
		sentenceId,
		clickedSegmentIndex: clickedSegment.index,
	};
	const guard = await startSession(t, selection);

	const { lemma, surface, reading, attestation } = jedemSurfaceSyncretism();
	const grammatical = {
		decision: "Resolved" as const,
		language: "de" as const,
		encounter: {
			sentence: {
				id: sentenceId,
				language: "de" as const,
				segments: segments
					.sort((a, b) => a.index - b.index)
					.map(({ kind, text }) => ({ kind, text })),
			},
			target: {
				family: "Lexeme" as const,
				kind: "PRON" as const,
				memberSegmentIndices: [clickedSegment.index],
			},
		},
		attestation,
	};

	await t.mutation(internal.resolutionSessions.beginRun, { guard });

	const advanced = await t.mutation(internal.resolutionSessions.advance, {
		guard,
		progress: "GrammarAvailable",
		grammar: projectResolutionGrammar(grammatical),
		grammaticalCheckpoint: resolvedGrammaticalActionResult(grammatical),
	});
	expect(advanced).toBe(true);

	const committed = await t.mutation(
		internal.persistence.persistResolvedClick,
		{
			...selection,
			sessionGuard: guard,
			reading: readingValue(reading, lemma),
			readingKey: readingIdentityKey(reading),
			readingDecision: "New",
			occurrence: {
				memberSegmentIndices: [clickedSegment.index],
				attestation: {
					...attestation,
					members: attestation.members.map((m) => ({ ...m })),
					surface: surfaceValue(surface, lemma),
				},
				surfaceKey: makeSurfaceId("de", surface),
				lemmaKey: lemmaIdentityKey(lemma),
			},
		},
	);
	expect(committed.status).toBe("Committed");
	if (committed.status !== "Committed") throw new Error("Expected Committed");

	const [storedSurface, facets] = await t.run(async (ctx) => {
		const surfaceDoc = await ctx.db
			.query("surfaces")
			.withIndex("by_surface_key", (q) =>
				q.eq("surfaceKey", makeSurfaceId("de", surface)),
			)
			.unique();
		const facetDocs = await ctx.db
			.query("visitorEncounterFacets")
			.collect();
		return [surfaceDoc, facetDocs] as const;
	});
	expect(storedSurface?.syncretic).toEqual(["gender"]);
	expect(storedSurface?.syncretized).toHaveLength(2);
	expect(facets).toEqual([]);

	const context = await t.query(internal.resolutionContext.load, {
		requestId: "req-jedem-reuse",
		visitorId,
		sentenceId,
		clickedSegmentIndex: clickedSegment.index,
	});
	const reusedSurface = context.reusable?.grammatical.attestation.surface;
	expect(
		reusedSurface && "syncretic" in reusedSurface
			? reusedSurface.syncretic
			: undefined,
	).toEqual(["gender"]);
	expect(
		reusedSurface && "syncretized" in reusedSurface
			? reusedSurface.syncretized
			: undefined,
	).toHaveLength(2);

	const note = await t.query(api.readingNotes.get, {
		readingId: committed.readingId,
		visitorId,
	});
	expect(note?.kind).toBe("Reading");
});

test("materializeAuthoredLensReading persists syncretic and syncretized on authored Lemma Syncretisms", async () => {
	const t = createTestConvex();
	const visitorId = "visitor-syncretism-lens";
	const { lemma, reading } = einemSyncretism();
	const readingKey = readingIdentityKey(reading);
	const lemmaKey = lemmaIdentityKey(lemma);

	await t.run(async (ctx) => {
		await ctx.db.insert("authoredCatalogReadings", {
			readingKey,
			lemmaKey,
			language: "de",
			isArticle: false,
			readingJson: JSON.stringify(readingValue(reading, lemma)),
			lemmaJson: JSON.stringify(lemmaValue(lemma)),
			knowledgeJson: JSON.stringify({
				definition: "Dativ von man.",
				translations: {
					en: [[{ kind: "Text", text: "one; someone" }]],
				},
			}),
		});
	});

	const readingId = await t.mutation(
		api.lenses.materializeAuthoredLensReading,
		{ readingKey, visitorId },
	);
	expect(readingId).not.toBeNull();
	if (!readingId) throw new Error("Expected materialized readingId");

	const storedLemma = await t.run((ctx) =>
		ctx.db
			.query("lemmas")
			.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", lemmaKey))
			.unique(),
	);
	expect(storedLemma?.syncretic).toEqual(["gender"]);
	expect(storedLemma?.syncretized).toHaveLength(2);

	const note = await t.query(api.readingNotes.get, { readingId, visitorId });
	expect(note?.kind).toBe("Reading");
});
