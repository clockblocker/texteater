import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";
import { type FunctionReference, getFunctionName } from "convex/server";
import { internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import type { ActionCtx } from "../convex/_generated/server";
import { lunaAheadEnabled } from "../convex/deploymentFlags";
import { KNOWLEDGE_CHANGES_RETENTION_MS } from "../convex/knowledgeGeneration";
import { LUNA_AHEAD_RETENTION_MS } from "../convex/lunaAheadBatches";
import { resolvedGrammaticalCheckpoint } from "../convex/model/grammarCheckpoint";
import { deleteKnowledgeAttempts } from "../convex/model/knowledgeAttempts";
import { createResolutionSessionLifecycle } from "../convex/model/resolutionSessionLifecycle";
import { INSPECTION_RETENTION_MS } from "../convex/resolutionInspection";
import { createTestConvex, submitText } from "./support/convex";
import { insertAttempt, seedOccurrence } from "./support/knowledge-generation";
import { bankGrammar } from "./support/resolution-sessions";

const originalLunaAhead = process.env.TF_LUNA_AHEAD;
const FIXED_EPOCH_MS = Date.parse("2026-01-01T12:00:00Z");

beforeEach(() => {
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
	if (originalLunaAhead === undefined) delete process.env.TF_LUNA_AHEAD;
	else process.env.TF_LUNA_AHEAD = originalLunaAhead;
});

describe("#1409 orchestration, batching, and retention optimizations", () => {
	test("TF_LUNA_AHEAD=0 disables Luna Ahead scheduling at the mutation seam", async () => {
		process.env.TF_LUNA_AHEAD = "0";
		expect(lunaAheadEnabled()).toBe(false);
		const t = createTestConvex();
		await submitText(t, [["Der", " ", "Hund", " ", "bellt", "."]]);
		const scheduled = await t.run((ctx) =>
			ctx.db.system.query("_scheduled_functions").collect(),
		);
		expect(
			scheduled.filter((fn) => fn.name.includes("lunaAheadBatchActions")),
		).toEqual([]);
	});

	test("loadResolutionContext and batched sentenceUnitContexts skip neighbours and hints when segmentationFailed", async () => {
		const t = createTestConvex();
		await t.run((ctx) =>
			ctx.db.insert("lemmas", {
				lemmaKey: '["de","Lexeme","NOUN","Hund",[]]',
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Hund",
				foldedCanonicalForm: "hund",
				coreFeatures: { nounKind: "Common", gender: "Masc" },
			}),
		);
		const submitted = await submitText(t, [["Eins"], ["Hund"], ["Drei"]]);
		const okSentenceId = submitted.sentenceIds[0];
		const failedSentenceId = submitted.sentenceIds[1];
		if (!failedSentenceId || !okSentenceId)
			throw new Error("Expected seeded sentences.");
		await t.run((ctx) =>
			ctx.db.patch(failedSentenceId, { segmentationFailed: true }),
		);

		const single = await t.query(internal.resolutionContext.load, {
			requestId: "req-1",
			visitorId: "visitor-1",
			sentenceId: failedSentenceId,
			clickedSegmentIndex: 0,
		});
		expect(single.sentence?.segmentationFailed).toBe(true);
		expect(single.neighbours).toEqual({});
		expect(single.lemmaCandidates).toEqual([]);

		const batched = await t.query(
			internal.lunaAheadBatches.sentenceUnitContexts,
			{
				sentences: [
					{ sentenceId: okSentenceId, clickedSegmentIndices: [0] },
					{
						sentenceId: failedSentenceId,
						clickedSegmentIndices: [0],
					},
				],
			},
		);
		expect(batched).toHaveLength(2);
		expect(batched[0]?.neighbours).toEqual({ after: "Hund" });
		expect(batched[1]?.neighbours).toEqual({});
		expect(batched[1]?.units[0]?.lemmaCandidates).toEqual([]);
	});

	test("createResolutionSessionLifecycle serializes in-flight saveJudged before advance and drops post-advance saveJudged", async () => {
		const order: string[] = [];
		let releaseJudged!: () => void;
		const judgedGate = new Promise<void>((resolve) => {
			releaseJudged = resolve;
		});
		const fakeCtx = {
			runMutation: async (
				fn: FunctionReference<"mutation", "internal">,
			) => {
				const name = getFunctionName(fn);
				if (name === "resolutionSessions:saveJudged") {
					order.push("saveJudged:start");
					await judgedGate;
					order.push("saveJudged:end");
					return null;
				}
				if (name === "resolutionSessions:advance") {
					order.push("advance");
					return null;
				}
				throw new Error(`Unexpected mutation call: ${name}`);
			},
		} as unknown as ActionCtx;

		const lifecycle = createResolutionSessionLifecycle(fakeCtx, {
			requestId: "req-1",
			runToken: "tok-1",
			segmentId: "seg-1" as Id<"segments">,
		});
		const sampleJudged = {
			route: {
				language: "de" as const,
				family: "Lexeme" as const,
				kind: "NOUN" as const,
			},
			coreFeatures: {
				nounKind: "Common" as const,
				gender: "Fem" as const,
			},
			surfaceFeatures: null,
			spelling: { kind: "Canonical" as const },
			members: [{ segment: 0, orthography: "Standard" as const }],
			realizationCoverage: "Full" as const,
			pending: [],
		};
		const sampleGrammar = resolvedGrammaticalCheckpoint(
			bankGrammar("sent-1" as Id<"sentences">),
		);

		const judgedPromise = lifecycle.saveJudged(sampleJudged);
		const advancePromise = lifecycle.advance({
			progress: "GrammarAvailable",
			grammatical: sampleGrammar,
		});
		await Promise.resolve();
		expect(order).toEqual(["saveJudged:start"]);
		releaseJudged();
		await Promise.all([judgedPromise, advancePromise]);
		expect(order).toEqual([
			"saveJudged:start",
			"saveJudged:end",
			"advance",
		]);

		// Late saveJudged after advance is dropped without invoking runMutation.
		await lifecycle.saveJudged(sampleJudged);
		expect(order).toEqual([
			"saveJudged:start",
			"saveJudged:end",
			"advance",
		]);
	});

	test("findReadingCandidates returns stored Readings and Optional Reflexives in one query", async () => {
		const t = createTestConvex();
		const lemmaKey = '["de","Lexeme","VERB","ausruhen",[]]';
		await t.run(async (ctx) => {
			const lemmaId = await ctx.db.insert("lemmas", {
				lemmaKey,
				language: "de",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "ausruhen",
				foldedCanonicalForm: "ausruhen",
				coreFeatures: { hasSepPrefix: true },
			});
			await ctx.db.insert("dictionaryLemmas", { lemmaId });
			const readingId = await ctx.db.insert("readings", {
				readingKey: '["de","Lexeme","VERB","ausruhen",[],"🛋️"]',
				lemmaId,
				emojiDescription: "🛋️",
			});
			await ctx.db.insert("readingEntries", {
				readingId,
				record: { attestedTranslations: [], notes: "" },
			});
			await ctx.db.insert("accumulatedKnowledge", {
				ownerReadingKey: '["de","Lexeme","VERB","ausruhen",[],"🛋️"]',
				knowledge: {
					valency: [[{ kind: "Reflexive", governedCase: "Acc" }]],
				},
				status: "Full",
				updatedAt: FIXED_EPOCH_MS,
			});
		});

		const withoutReflexive = await t.query(
			internal.dumdictStorage.queries.findReadingCandidates,
			{ lemmaKey, includeOptionallyReflexive: false },
		);
		expect(withoutReflexive.readings).toHaveLength(1);
		expect(withoutReflexive.optionallyReflexive).toEqual([]);

		const withReflexive = await t.query(
			internal.dumdictStorage.queries.findReadingCandidates,
			{ lemmaKey, includeOptionallyReflexive: true },
		);
		expect(withReflexive.readings).toHaveLength(1);
		expect(withReflexive.optionallyReflexive).toEqual(["🛋️"]);
	});

	test("deleteKnowledgeAttempts handles exact budget boundary without throwing .take(0)", async () => {
		const t = createTestConvex();
		const occurrence = await seedOccurrence(t);
		await insertAttempt(t, occurrence, "att-1", {
			state: "Failed",
			createdAt: 1,
		});
		await insertAttempt(t, occurrence, "att-2", {
			state: "Failed",
			createdAt: 2,
		});
		await t.run(async (ctx) => {
			for (const attemptKey of ["att-1", "att-2"]) {
				await ctx.db.insert("knowledgeProductionRuns", {
					attemptKey,
					runNumber: 1,
					outcome: "Success",
					evidence: {
						request: {},
						operationTraces: [],
						failures: [],
					},
					createdAt: FIXED_EPOCH_MS,
				});
			}
		});

		// Budget = 2 deletes att-1's 1 run + att-1 itself, then stops cleanly before att-2.
		const result = await t.run(async (ctx) => {
			const all = await ctx.db
				.query("knowledgeGenerationAttempts")
				.collect();
			return deleteKnowledgeAttempts(ctx, all, 2);
		});
		expect(result).toEqual({ deleted: 2, complete: false });
		const remaining = await t.run((ctx) =>
			ctx.db.query("knowledgeGenerationAttempts").collect(),
		);
		expect(remaining.map((a) => a.attemptKey)).toEqual(["att-2"]);
	});

	test("retention cleanup crons delete expired rows while keeping fresh rows", async () => {
		jest.setSystemTime(FIXED_EPOCH_MS);
		const t = createTestConvex({ transactionLimits: true });
		const submitted = await submitText(t, [["Hallo"]]);

		// Insert old rows at FIXED_EPOCH_MS
		const oldBatchId = await t.run(async (ctx) => {
			const batchId = await ctx.db.insert("lunaAheadBatches", {
				scrollId: submitted.scrollId,
				unitCount: 1,
				requestCount: 1,
				stageCounts: {},
				state: "Completed",
				submittedAt: FIXED_EPOCH_MS,
				polls: 0,
			});
			await ctx.db.insert("lunaAheadAnswers", {
				requestKey: "old-key",
				batchId,
				body: "{}",
			});
			await ctx.db.insert("knowledgeChanges", {
				knowledgeChangeKey: "old:1:1:0",
				ownerReadingKey: "rk",
				change: {},
				createdAt: FIXED_EPOCH_MS,
			});
			await ctx.db.insert("inspectionClicks", {
				requestId: "old-click",
				visitorId: "visitor-1",
				selectedSegment: "Hallo",
				sentence: "Hallo",
				selectionKind: "Resolving",
				startedAt: FIXED_EPOCH_MS,
				resolutionState: "Complete",
			});
			const stepId = await ctx.db.insert("inspectionSteps", {
				requestId: "old-click",
				id: "s-old",
				name: "Root",
				owner: "app/web",
				kind: "Code",
				status: "Success",
				startedAt: FIXED_EPOCH_MS,
				durationMs: 1,
			});
			await ctx.db.insert("inspectionPayloads", {
				stepId,
				part: 0,
				text: "{}",
			});
			return batchId;
		});

		// Advance past 7-day retention and insert fresh rows
		const advanceMs =
			Math.max(
				LUNA_AHEAD_RETENTION_MS,
				KNOWLEDGE_CHANGES_RETENTION_MS,
				INSPECTION_RETENTION_MS,
			) + 60_000;
		const freshEpochMs = FIXED_EPOCH_MS + advanceMs;
		jest.setSystemTime(freshEpochMs);

		await t.run(async (ctx) => {
			await ctx.db.insert("lunaAheadAnswers", {
				requestKey: "fresh-key",
				batchId: oldBatchId,
				body: "{}",
			});
			await ctx.db.insert("knowledgeChanges", {
				knowledgeChangeKey: "fresh:1:1:0",
				ownerReadingKey: "rk",
				change: {},
				createdAt: freshEpochMs,
			});
			await ctx.db.insert("inspectionClicks", {
				requestId: "fresh-click",
				visitorId: "visitor-1",
				selectedSegment: "Hallo",
				sentence: "Hallo",
				selectionKind: "Resolving",
				startedAt: freshEpochMs,
				resolutionState: "Complete",
			});
		});

		// Run each retention cleanup (multi-table ones take one batch per table with expired rows)
		await t.mutation(internal.lunaAheadBatches.cleanupExpired, {});
		await t.mutation(internal.lunaAheadBatches.cleanupExpired, {});
		await t.mutation(
			internal.knowledgeGeneration.cleanupExpiredChanges,
			{},
		);
		await t.mutation(internal.resolutionInspection.cleanupExpired, {});
		await t.mutation(internal.resolutionInspection.cleanupExpired, {});
		await t.mutation(internal.resolutionInspection.cleanupExpired, {});

		const counts = await t.run(async (ctx) => ({
			answers: (await ctx.db.query("lunaAheadAnswers").collect()).map(
				(r) => r.requestKey,
			),
			batches: (await ctx.db.query("lunaAheadBatches").collect()).length,
			changes: (await ctx.db.query("knowledgeChanges").collect()).map(
				(r) => r.knowledgeChangeKey,
			),
			clicks: (await ctx.db.query("inspectionClicks").collect()).map(
				(r) => r.requestId,
			),
			steps: (await ctx.db.query("inspectionSteps").collect()).length,
			payloads: (await ctx.db.query("inspectionPayloads").collect())
				.length,
		}));
		expect(counts).toEqual({
			answers: ["fresh-key"],
			batches: 0,
			changes: ["fresh:1:1:0"],
			clicks: ["fresh-click"],
			steps: 0,
			payloads: 0,
		});
	});
});
