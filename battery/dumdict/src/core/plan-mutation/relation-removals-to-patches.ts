import { readingIdentityKey, sameLemma, sameReading } from "dumling";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import type {
	PlannedChangeOp,
	ReadingEntry,
	ReadingKnowledgeChange,
	StoreRevision,
} from "../../domain-types";
import type { PlannedRelationRemoval } from "../plan-relation-maintenance";
import {
	isReadingTargetRelation,
	type LanguageSemanticRelations,
} from "../relation-targets.js";

type ReadingPatch<L extends Dumling.Language> = Extract<
	PlannedChangeOp<L>,
	{ type: "patchReading" }
>;

function matchesRemoval<L extends Dumling.Language>(
	target: Dumling.Lemma<L> | Dumling.Reading<L>,
	removal: PlannedRelationRemoval<L>,
): boolean {
	if (target.unitKind === "Reading") {
		return (
			removal.targetKind === "reading" &&
			sameReading(removal.targetReading, target)
		);
	}
	return (
		removal.targetKind !== "reading" &&
		sameLemma(removal.targetLemma, target)
	);
}

function buildRemovalChange<L extends Dumling.Language>(
	relations: LanguageSemanticRelations<L> | undefined,
	relation: Dumrel.DirectSemanticRelation,
	removals: readonly PlannedRelationRemoval<L>[],
): ReadingKnowledgeChange<L>["change"] {
	if (
		relations?.targetKind === "reading" &&
		isReadingTargetRelation(relation)
	) {
		const remaining = (relations[relation] ?? []).filter(
			(target) => !removals.some((r) => matchesRemoval(target, r)),
		);
		return remaining.length === 0
			? {
					kind: "Retract",
					aspect: "semanticRelations",
					relation,
					targetKind: "reading",
				}
			: {
					kind: "Correct",
					aspect: "semanticRelations",
					relation,
					targetKind: "reading",
					value: remaining,
				};
	}
	if (
		relations?.targetKind === "mixed" &&
		isReadingTargetRelation(relation)
	) {
		const remaining = (relations[relation] ?? []).filter(
			(target) => !removals.some((r) => matchesRemoval(target, r)),
		);
		return remaining.length === 0
			? {
					kind: "Retract",
					aspect: "semanticRelations",
					relation,
					targetKind: "mixed",
				}
			: {
					kind: "Correct",
					aspect: "semanticRelations",
					relation,
					targetKind: "mixed",
					value: remaining,
				};
	}
	const existingLemmas: readonly Dumling.Lemma<L>[] =
		relation === "endonym"
			? (relations?.endonym ?? [])
			: relations?.targetKind === "reading" ||
					relations?.targetKind === "mixed"
				? []
				: (relations?.[relation] ?? []);
	const remaining = existingLemmas.filter(
		(target) => !removals.some((r) => matchesRemoval(target, r)),
	);
	return remaining.length === 0
		? {
				kind: "Retract",
				aspect: "semanticRelations",
				relation,
				targetKind: "lemma",
			}
		: {
				kind: "Correct",
				aspect: "semanticRelations",
				relation,
				targetKind: "lemma",
				value: remaining,
			};
}

export function relationRemovalsToPatches<L extends Dumling.Language>(
	removals: readonly PlannedRelationRemoval<L>[],
	readings: readonly ReadingEntry<L>[],
	revision: StoreRevision,
): ReadingPatch<L>[] {
	const readingByKey = new Map(
		readings.map((entry) => [readingIdentityKey(entry.reading), entry]),
	);
	const grouped = new Map<
		string,
		{
			entry: ReadingEntry<L>;
			relation: Dumrel.DirectSemanticRelation;
			removals: PlannedRelationRemoval<L>[];
		}
	>();
	for (const removal of removals) {
		const readingKey = readingIdentityKey(removal.reading);
		const entry = readingByKey.get(readingKey);
		if (!entry) continue;
		const key = `${readingKey}\0${removal.relation}`;
		const bucket = grouped.get(key);
		if (bucket) bucket.removals.push(removal);
		else
			grouped.set(key, {
				entry,
				relation: removal.relation,
				removals: [removal],
			});
	}

	return [...grouped.values()].map(({ entry, relation, removals }) => {
		const change = buildRemovalChange(
			entry.knowledge?.semanticRelations,
			relation,
			removals,
		);
		return {
			type: "patchReading",
			reading: entry.reading,
			ops: [
				{
					kind: "applyKnowledgeChange",
					envelope: { reading: entry.reading, change },
				},
			],
			preconditions: [
				{ kind: "revisionMatches", revision },
				{ kind: "readingExists", reading: entry.reading },
			],
		};
	});
}
