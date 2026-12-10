import { afterEach, expect, jest, test } from "bun:test";
import { makeSurfaceId } from "dumdict";
import type * as Dumling from "dumling/types";
import { internal } from "../convex/_generated/api";
import {
	resolvedGrammaticalActionResult,
	restoreGrammaticalCheckpoint,
} from "../convex/model/grammarCheckpoint";
import {
	attestationValue,
	loadOccurrenceAttestation,
} from "../convex/model/occurrenceAttestations";
import { loadResolutionContext } from "../convex/resolutionContext";
import { clickSentenceOf } from "../server/clickGrammarInput";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../server/linguisticIdentity";
import type { ResolvedGrammar } from "../server/resolutionGrammar";
import { projectResolutionGrammar } from "../server/resolutionSessionProjection";
import { createTestConvex, submitText } from "./support/convex";
import { enableDeploymentFlags } from "./support/deploymentFlags";
import { startSession } from "./support/occurrences";

enableDeploymentFlags();

afterEach(() => {
	jest.useRealTimers();
});

test("reconstructs mixed, discontinuous occurrence evidence in source order", async () => {
	const t = createTestConvex();
	const occurrence = await t.run(async (ctx) => {
		const lemmaId = await ctx.db.insert("lemmas", {
			lemmaKey: "lemma-key-1",
			language: "de",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "aufmachen",
			foldedCanonicalForm: "aufmachen",
			coreFeatures: {
				hasSepPrefix: "Yes",
			},
		});
		const attestationId = await ctx.db.insert("attestations", {
			surfaceId: await ctx.db.insert("surfaces", {
				surfaceKey: "surface-key-1",
				lemmaId,
				language: "de",
				normalizedSurface: "aufmachen",
				inflectionalFeatures: null,
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
			}),
			readingId: await ctx.db.insert("readings", {
				lemmaId,
				readingKey: "reading-key-1",
				emojiDescription: "🚪",
			}),
			realizationCoverage: "Partial",
			expletiveEvidence: null,
			valencyEvidence: [],
		});
		const sentenceId = await ctx.db.insert("sentences", {
			segmentedSentenceId: "segmented-1",
			scrollId: await ctx.db.insert("scrolls", {
				submissionKey: "text-1",
				sourceText: "Macht die <Tür> & auf&",
			}),
			position: 0,
			paragraph: 0,
			language: "de",
			stitchedText: "Macht die <Tür> & auf&",
		});
		// The later member is stored first, so the membership index returns
		// members out of source order.
		for (const [index, kind, text, orthography] of [
			[4, "ResolvableText", "auf&", "Standard"],
			[0, "ResolvableText", "Macht", "Typo"],
			[1, "Whitespace", " ", null],
			[2, "ResolvableText", "die <Tür> &", null],
			[3, "Whitespace", " ", null],
		] as const) {
			await ctx.db.insert("segments", {
				sentenceId,
				index,
				kind,
				text,
				...(orthography
					? { attestationMembership: { attestationId, orthography } }
					: {}),
			});
		}
		return loadOccurrenceAttestation(ctx, attestationId);
	});

	expect(occurrence?.memberSegmentIndices).toEqual([0, 4]);
	expect(occurrence?.encounter.sentence.id).toBe(occurrence?.sentence._id);
	expect(occurrence?.encounter.target.memberSegmentIndices).toEqual([0, 4]);
	expect(occurrence?.publicAttestation).toMatchObject({
		unitKind: "Attestation",
		members: [
			{ attested: "Macht", orthography: "Typo" },
			{ attested: "auf&", orthography: "Standard" },
		],
		realizationCoverage: "Partial",
		surface: { lemma: { canonicalForm: "aufmachen" } },
	});
});

test("encounter.sentence.id uses the bounded Convex sentenceId rather than raw paste text in segmentedSentenceId", async () => {
	const t = createTestConvex();
	const rawPaste = `text:v1:${"Langer eingefügter Text. ".repeat(120)}`;
	const result = await t.run(async (ctx) => {
		const scrollId = await ctx.db.insert("scrolls", {
			submissionKey: rawPaste,
			sourceText: "Die Banken.",
		});
		const sentenceId = await ctx.db.insert("sentences", {
			segmentedSentenceId: `${rawPaste}#0`,
			scrollId,
			position: 0,
			paragraph: 0,
			language: "de",
			stitchedText: "Die Banken.",
		});
		for (const [index, kind, text] of [
			[0, "ResolvableText", "Die"],
			[1, "Whitespace", " "],
			[2, "ResolvableText", "Banken"],
			[3, "Punctuation", "."],
		] as const) {
			await ctx.db.insert("segments", { sentenceId, index, kind, text });
		}
		const context = await loadResolutionContext(ctx, {
			sentenceId,
			clickedSegmentIndex: 2,
		});
		return { sentenceId, context };
	});

	expect(result.context.sentence).not.toBeNull();
	expect(JSON.stringify(result.context)).not.toContain("text:v1:");
	if (!result.context.sentence) throw new Error("Expected a Sentence.");
	expect(clickSentenceOf(result.context.sentence).id).toBe(result.sentenceId);
});

test("preserves German auxiliaryEvidence through GrammarAvailable checkpoint, commit, and reload", async () => {
	jest.useFakeTimers();
	const t = createTestConvex();
	const segments = [
		{ kind: "ResolvableText" as const, text: "Ich" },
		{ kind: "Whitespace" as const, text: " " },
		{ kind: "ResolvableText" as const, text: "habe" },
		{ kind: "Whitespace" as const, text: " " },
		{ kind: "ResolvableText" as const, text: "einen" },
		{ kind: "Whitespace" as const, text: " " },
		{ kind: "ResolvableText" as const, text: "reingeorgelt" },
		{ kind: "Punctuation" as const, text: "." },
	];
	const { sentenceIds } = await submitText(t, [segments], {
		units: [
			[
				{
					segments: [0],
					route: { language: "de", family: "Lexeme", kind: "PRON" },
				},
				{
					segments: [2, 4, 6],
					route: {
						language: "de",
						family: "Locution",
						kind: "VERB",
					},
				},
			],
		],
	});
	const sentenceId = sentenceIds[0];
	if (!sentenceId) throw new Error("Expected a submitted Sentence.");

	const lemma = {
		unitKind: "Lemma",
		language: "de",
		family: "Locution",
		kind: "VERB",
		canonicalForm: "einen reinorgeln",
		coreFeatures: {},
	} as const;
	const surface = {
		unitKind: "Surface",
		language: "de",
		normalizedSurface: "einen reingeorgelt habe",
		spelling: { kind: "Canonical" },
		surfaceFeatures: null,
		inflectionalFeatures: {
			expletive: null,
			future: null,
			mood: "Ind",
			number: "Sing",
			passive: null,
			perfect: "Yes",
			person: "1",
			tense: "Pres",
			verbForm: "Fin",
			voice: null,
		},
		lemma,
	} as const;
	const auxiliaryEvidence = [
		{ canonicalForm: "haben", emojiDescription: "🏁" },
	] as const;
	const attestation: Dumling.Attestation<"de"> = {
		unitKind: "Attestation",
		members: [
			{ attested: "habe", orthography: "Standard" },
			{ attested: "einen", orthography: "Standard" },
			{ attested: "reingeorgelt", orthography: "Standard" },
		],
		realizationCoverage: "Full",
		expletiveEvidence: null,
		valencyEvidence: [],
		auxiliaryEvidence: [...auxiliaryEvidence],
		surface,
	};
	const grammatical: ResolvedGrammar = {
		decision: "Resolved",
		language: "de",
		encounter: {
			sentence: {
				id: sentenceId,
				language: "de",
				segments,
			},
			target: {
				family: "Locution",
				kind: "VERB",
				memberSegmentIndices: [2, 4, 6],
			},
		},
		attestation,
	};
	const reading = {
		unitKind: "Reading" as const,
		lemma,
		emojiDescription: "🍺",
	};

	const selection = {
		requestId: "aux-evidence-roundtrip",
		visitorId: "visitor-aux",
		sentenceId,
		clickedSegmentIndex: 6,
	};
	const guard = await startSession(t, selection);
	await t.mutation(internal.resolutionSessions.beginRun, { guard });

	// 1. Save GrammarAvailable checkpoint (previously failed Convex argument validation).
	await t.mutation(internal.resolutionSessions.advance, {
		guard,
		progress: "GrammarAvailable",
		grammar: projectResolutionGrammar(grammatical),
		grammaticalCheckpoint: resolvedGrammaticalActionResult(grammatical),
	});

	// 2. Restore the stored Grammar checkpoint and verify auxiliaryEvidence survives.
	const storedSession = await t.run((ctx) =>
		ctx.db
			.query("resolutionSessions")
			.withIndex("by_request_id", (q) =>
				q.eq("requestId", selection.requestId),
			)
			.unique(),
	);
	expect(storedSession?.grammaticalCheckpoint?.attestation).toMatchObject({
		auxiliaryEvidence: [...auxiliaryEvidence],
	});
	const restored = storedSession
		? restoreGrammaticalCheckpoint(storedSession)
		: undefined;
	expect(restored?.attestation.auxiliaryEvidence).toEqual([
		...auxiliaryEvidence,
	]);

	// 3. Commit the resolved click and verify DB row, commit return, and reloaded occurrence.
	const committed = await t.mutation(
		internal.persistence.persistResolvedClick,
		{
			...selection,
			sessionGuard: guard,
			reading,
			readingKey: readingIdentityKey(reading),
			readingDecision: "New",
			occurrence: {
				memberSegmentIndices: [2, 4, 6],
				attestation: attestationValue(attestation),
				surfaceKey: makeSurfaceId("de", surface),
				lemmaKey: lemmaIdentityKey(lemma),
			},
		},
	);
	expect(committed.status).toBe("Committed");
	if (committed.status !== "Committed") return;

	expect(committed.occurrence.grammatical.attestation).toMatchObject({
		auxiliaryEvidence: [...auxiliaryEvidence],
	});

	const { storedAttestation, reloaded } = await t.run(async (ctx) => ({
		storedAttestation: await ctx.db.get(committed.attestationId),
		reloaded: await loadOccurrenceAttestation(ctx, committed.attestationId),
	}));
	expect(storedAttestation?.auxiliaryEvidence).toEqual([
		...auxiliaryEvidence,
	]);
	expect(reloaded?.publicAttestation).toMatchObject({
		auxiliaryEvidence: [...auxiliaryEvidence],
	});
});
