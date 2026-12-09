import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import { resolveShadow } from "../../src/core/link-target";
import {
	createPendingSemanticRelationRecord,
	unitShadowOf,
} from "../../src/core/pending";
import { planRelationMaintenance } from "../../src/core/plan-relation-maintenance";
import type { PlannedChangeOp } from "../../src/domain-types";
import {
	parseAsCommitChangesRequest,
	unwrapDumdictParse,
} from "../../src/parsing/lightweight-parsers";
import {
	createDumdictPlanner,
	type DumdictPlanOutcome,
} from "../../src/planner/planner";
import {
	createLemma,
	createReading,
	derSee,
	dieSee,
	meer,
	meerReading,
	readingEntry,
} from "../../src/testing/storage-conformance/fixtures";
import { createInMemoryTestStorage } from "../support/in-memory-store";

const planner = createDumdictPlanner("de");
type Storage = ReturnType<typeof createInMemoryTestStorage<"de">>;

const legenLemma: Dumling.Lemma<"de", "Lexeme", "VERB"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "legen",
	coreFeatures: {
		hasSepPrefix: null,
	},
};

const liegenLemma: Dumling.Lemma<"de", "Lexeme", "VERB"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "liegen",
	coreFeatures: {
		hasSepPrefix: null,
	},
};

const haengenLemma: Dumling.Lemma<"de", "Lexeme", "VERB"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "hängen",
	coreFeatures: {
		hasSepPrefix: null,
	},
};

const legenReading: Dumling.Reading<"de", "Lexeme", "VERB"> = {
	unitKind: "Reading",
	lemma: legenLemma,
	emojiDescription: "📥",
};

const liegenReading: Dumling.Reading<"de", "Lexeme", "VERB"> = {
	unitKind: "Reading",
	lemma: liegenLemma,
	emojiDescription: "🛋",
};

const liegenMergedReading: Dumling.Reading<"de", "Lexeme", "VERB"> = {
	unitKind: "Reading",
	lemma: liegenLemma,
	emojiDescription: "📍",
};

const haengenTransReading: Dumling.Reading<"de", "Lexeme", "VERB"> = {
	unitKind: "Reading",
	lemma: haengenLemma,
	emojiDescription: "🖼",
};

const haengenIntransReading: Dumling.Reading<"de", "Lexeme", "VERB"> = {
	unitKind: "Reading",
	lemma: haengenLemma,
	emojiDescription: "🪝",
};

function storeWith(changes: PlannedChangeOp<"de">[]): Storage {
	const storage = createInMemoryTestStorage("de");
	const result = storage.commitChanges({
		baseRevision: storage.revision(),
		changes,
	});
	if (result.status !== "committed")
		throw new Error(`Seed failed: ${JSON.stringify(result)}`);
	return storage;
}

function commit(storage: Storage, outcome: DumdictPlanOutcome<"de">) {
	if (outcome.status !== "planned")
		throw new Error(`Expected a plan, got ${JSON.stringify(outcome)}`);
	expect(
		storage.commitChanges(
			unwrapDumdictParse(parseAsCommitChangesRequest(outcome.plan, "de")),
		),
	).toMatchObject({ status: "committed" });
}

const knowledgeOf = (storage: Storage, reading: Dumling.Reading<"de">) =>
	storage
		.loadAll()
		.flatMap(({ readingEntries }) => readingEntries)
		.find(
			(entry) =>
				JSON.stringify(entry.reading) === JSON.stringify(reading),
		)?.knowledge;

describe("ADR 0059: Dumdict Reading/Mixed relations, coreFeaturesFilter, and split Reading removal", () => {
	test("supports Reading Target Mode for causativeOf including same-Lemma distinct Readings", () => {
		const storage = storeWith([
			createLemma(haengenLemma),
			createReading(readingEntry(haengenTransReading)),
			createReading(readingEntry(haengenIntransReading)),
		]);
		const request = {
			reading: haengenTransReading,
			changes: [
				{
					kind: "Contribute" as const,
					aspect: "semanticRelations" as const,
					relation: "causativeOf" as const,
					targetKind: "reading" as const,
					value: [haengenIntransReading],
				},
			],
			pendingRelations: [],
		};
		const context = storage.loadReadingEntryContext(
			planner.contextRequest({
				intent: "applyGeneratedKnowledge",
				request,
			}),
		);
		if (context.intent !== "applyGeneratedKnowledge")
			throw new Error("Expected applyGeneratedKnowledge context.");
		const outcome = planner.applyGeneratedKnowledge(context, request);
		commit(storage, outcome);
		expect(
			knowledgeOf(storage, haengenTransReading)?.semanticRelations,
		).toEqual({
			targetKind: "reading",
			causativeOf: [haengenIntransReading],
		});
	});

	test("supports mixed target lists combining Lemma and Reading targets on one Reading", () => {
		const storage = storeWith([
			createLemma(legenLemma),
			createLemma(liegenLemma),
			createLemma(haengenLemma),
			createReading(readingEntry(legenReading)),
			createReading(readingEntry(liegenReading)),
			createReading(readingEntry(haengenIntransReading)),
		]);
		const request = {
			reading: legenReading,
			changes: [
				{
					kind: "Contribute" as const,
					aspect: "semanticRelations" as const,
					relation: "causativeOf" as const,
					targetKind: "mixed" as const,
					value: [liegenReading, haengenLemma],
				},
			],
			pendingRelations: [],
		};
		const context = storage.loadReadingEntryContext(
			planner.contextRequest({
				intent: "applyGeneratedKnowledge",
				request,
			}),
		);
		if (context.intent !== "applyGeneratedKnowledge")
			throw new Error("Expected applyGeneratedKnowledge context.");
		const outcome = planner.applyGeneratedKnowledge(context, request);
		commit(storage, outcome);
		expect(knowledgeOf(storage, legenReading)?.semanticRelations).toEqual({
			targetKind: "mixed",
			causativeOf: [liegenReading, haengenLemma],
		});
	});

	test("filters homograph Shadow candidates via coreFeaturesFilter", () => {
		const shadow = unitShadowOf(derSee);
		expect(resolveShadow(shadow, [derSee, dieSee]).kind).toBe("Spelling");
		expect(
			resolveShadow(shadow, [derSee, dieSee], { gender: "Fem" }),
		).toEqual({ kind: "Lemma", lemma: dieSee });

		const pendingRecord = createPendingSemanticRelationRecord(meerReading, {
			relation: "synonym",
			target: shadow,
			coreFeaturesFilter: { gender: "Fem" },
			displayFormHint: "die See",
		});
		const plan = planRelationMaintenance({
			lemmas: [{ lemma: meer }, { lemma: derSee }, { lemma: dieSee }],
			readings: [readingEntry(meerReading)],
			requests: [
				{
					sourceReading: meerReading,
					relation: "synonym",
					target: {
						kind: "shadow",
						pendingRecord,
						mode: "propose",
					},
				},
			],
		});
		expect(plan.status).toBe("planned");
		if (plan.status !== "planned") return;
		expect(plan.additions).toEqual([
			{
				reading: meerReading,
				relation: "synonym",
				targetLemma: dieSee,
			},
		]);
	});

	test("Merge/Relabel Move re-targets incoming Reading-mode claims and dedupes self-edges", () => {
		const storage = storeWith([
			createLemma(legenLemma),
			createLemma(liegenLemma),
			createReading(readingEntry(liegenReading)),
			createReading(
				readingEntry(legenReading, {
					knowledge: {
						semanticRelations: {
							targetKind: "reading",
							causativeOf: [liegenReading],
						},
					},
				}),
			),
			createReading(
				readingEntry(liegenMergedReading, {
					knowledge: {
						semanticRelations: {
							targetKind: "reading",
							synonym: [liegenReading],
						},
					},
				}),
			),
		]);
		const request = {
			reading: liegenReading,
			replacementReading: liegenMergedReading,
		};
		const slice = storage.loadOccurrenceSlice(
			planner.occurrenceSliceRequest({ reading: liegenReading }),
		);
		const outcome = planner.removeReading(slice, request);
		commit(storage, outcome);

		expect(knowledgeOf(storage, legenReading)?.semanticRelations).toEqual({
			targetKind: "reading",
			causativeOf: [liegenMergedReading],
		});
		// Self-edge from liegenMergedReading -> liegenReading is dropped, not turned into B -> B.
		expect(
			knowledgeOf(storage, liegenMergedReading)?.semanticRelations,
		).toEqual({
			targetKind: "reading",
		});
	});

	test("Pure Deletion downgrades paired structural Reading claims back to enriched pending Shadows", () => {
		const storage = storeWith([
			createLemma(legenLemma),
			createLemma(liegenLemma),
			createReading(readingEntry(liegenReading)),
			createReading(
				readingEntry(legenReading, {
					knowledge: {
						semanticRelations: {
							targetKind: "reading",
							causativeOf: [liegenReading],
						},
					},
				}),
			),
		]);
		const slice = storage.loadOccurrenceSlice(
			planner.occurrenceSliceRequest({ reading: liegenReading }),
		);
		const outcome = planner.removeReading(slice, {
			reading: liegenReading,
		});
		commit(storage, outcome);

		expect(knowledgeOf(storage, legenReading)?.semanticRelations).toEqual({
			targetKind: "reading",
		});
		const pending = storage
			.loadAll()
			.flatMap(({ pendingRelations }) => pendingRelations);
		expect(pending).toHaveLength(1);
		expect(pending[0]?.pending).toEqual({
			relation: "causativeOf",
			target: unitShadowOf(liegenLemma),
		});
		expect(pending[0]?.resolvedLemma).toBeUndefined();
	});
});
