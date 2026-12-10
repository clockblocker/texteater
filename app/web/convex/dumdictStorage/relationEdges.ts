import { isRecord } from "common-utils";
import type { ReadingEntry, ReadingKnowledgeChange } from "dumdict/planning";

import type * as Dumrel from "dumrel/types";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../server/linguisticIdentity";
import type { SupportedTargetLanguage } from "../../shared/supported-target-language";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import {
	edgeTargetKind,
	findLemmaByKey,
	findReadingRowByKey,
	MAX_RELATIONS_PER_READING,
} from "./storage";

/*
 * A Reading's direct Semantic Relation claims, stored as edge rows: what a
 * Dumdict plan's relation Knowledge writes besides the Reading Entry row.
 */

export type SemanticRelationChange<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
> = Extract<
	ReadingKnowledgeChange<L>["change"],
	{ aspect: "semanticRelations" }
>;

/** One edit to a source Reading's direct Semantic Relation edges. */
type RelationEdgeEdit = {
	readonly kind: SemanticRelationChange["kind"];
	readonly relation: Dumrel.DirectSemanticRelation;
	readonly targetKind: "lemma" | "reading" | "mixed";
	readonly targets: readonly unknown[];
};

type ResolvedEdgeTarget =
	| {
			readonly kind: "reading";
			readonly id: Id<"readings">;
			readonly key: string;
	  }
	| {
			readonly kind: "lemma";
			readonly id: Id<"lemmas">;
			readonly key: string;
	  };

function isReadingUnit(target: unknown): boolean {
	return isRecord(target) && target.unitKind === "Reading";
}

/** Resolves direct relation targets to their row IDs, deduplicated in order. */
async function resolveEdgeTargets(
	ctx: MutationCtx,
	edit: RelationEdgeEdit,
	source: { readingId: Id<"readings">; lemmaId: Id<"lemmas"> },
): Promise<ResolvedEdgeTarget[]> {
	const seen = new Set<string>();
	const resolved: ResolvedEdgeTarget[] = [];
	for (const target of edit.targets) {
		const targetIsReading =
			edit.targetKind === "reading" ||
			(edit.targetKind === "mixed" && isReadingUnit(target));
		if (targetIsReading) {
			if (edit.relation === "endonym") {
				throw new Error("Endonym direct claims must target a Lemma.");
			}
			const readingKey = readingIdentityKey(target);
			const dedupeKey = `reading:${readingKey}`;
			if (seen.has(dedupeKey)) continue;
			seen.add(dedupeKey);
			const row = await findReadingRowByKey(ctx, readingKey);
			if (!row) {
				throw new Error(
					"A Semantic Relation target Reading is missing.",
				);
			}
			if (row.canonical._id === source.readingId) {
				throw new Error("A Reading cannot relate directly to itself.");
			}
			resolved.push({
				kind: "reading",
				id: row.canonical._id,
				key: `reading:${row.canonical._id}`,
			});
			continue;
		}
		const lemmaKey = lemmaIdentityKey(target);
		const dedupeKey = `lemma:${lemmaKey}`;
		if (seen.has(dedupeKey)) continue;
		seen.add(dedupeKey);
		const row = await findLemmaByKey(ctx, lemmaKey);
		if (!row) {
			throw new Error("A Semantic Relation target Lemma is missing.");
		}
		if (row.canonical._id === source.lemmaId) {
			throw new Error(
				"A Reading cannot relate directly to its own Lemma.",
			);
		}
		resolved.push({
			kind: "lemma",
			id: row.canonical._id,
			key: `lemma:${row.canonical._id}`,
		});
	}
	return resolved;
}

function existingEdgeKey(edge: {
	readonly targetKind?: "lemma" | "reading";
	readonly targetReadingId?: Id<"readings">;
	readonly targetLemmaId?: Id<"lemmas">;
}): string | null {
	if (edgeTargetKind(edge) === "reading") {
		return edge.targetReadingId ? `reading:${edge.targetReadingId}` : null;
	}
	return edge.targetLemmaId ? `lemma:${edge.targetLemmaId}` : null;
}

/**
 * Stores one relation edit as edges whose creation order is the relation's
 * target order: Contribute appends the targets it lacks, Correct replaces
 * the targets in its own order, and Retract removes the relation.
 * Supports Lemma, Reading, and Mixed target modes (ADR 0011, ADR 0059).
 */
export async function syncRelationEdges(
	ctx: MutationCtx,
	source: { readingId: Id<"readings">; lemmaId: Id<"lemmas"> },
	edit: RelationEdgeEdit,
): Promise<void> {
	if (edit.targetKind === "reading" && edit.relation === "endonym") {
		throw new Error("Endonym direct claims must target a Lemma.");
	}
	const existing = await ctx.db
		.query("semanticRelationEdges")
		.withIndex("by_source_reading_id_and_relation", (q) =>
			q
				.eq("sourceReadingId", source.readingId)
				.eq("relation", edit.relation),
		)
		.take(MAX_RELATIONS_PER_READING + 1);
	if (existing.length > MAX_RELATIONS_PER_READING) {
		throw new Error(
			`A Reading supports at most ${MAX_RELATIONS_PER_READING} Semantic Relation edges.`,
		);
	}
	if (edit.kind === "Retract") {
		await Promise.all(existing.map((edge) => ctx.db.delete(edge._id)));
		return;
	}
	const targetEntries = await resolveEdgeTargets(ctx, edit, source);
	const storedKeys = existing.map(existingEdgeKey);
	let inserted: readonly ResolvedEdgeTarget[];
	if (edit.kind === "Correct") {
		if (
			storedKeys.length === targetEntries.length &&
			storedKeys.every((key, index) => key === targetEntries[index]?.key)
		)
			return;
		await Promise.all(existing.map((edge) => ctx.db.delete(edge._id)));
		inserted = targetEntries;
	} else {
		const stored = new Set<string | null>(storedKeys);
		inserted = targetEntries.filter((entry) => !stored.has(entry.key));
	}
	// Sequential inserts give the edges their target order (read by creation time).
	for (const entry of inserted) {
		await ctx.db.insert(
			"semanticRelationEdges",
			entry.kind === "reading"
				? {
						sourceReadingId: source.readingId,
						targetKind: "reading",
						targetReadingId: entry.id,
						relation: edit.relation,
					}
				: {
						sourceReadingId: source.readingId,
						targetKind: "lemma",
						targetLemmaId: entry.id,
						relation: edit.relation,
					},
		);
	}
}

export function relationEdgeEdit(change: {
	readonly kind: SemanticRelationChange["kind"];
	readonly relation: Dumrel.DirectSemanticRelation;
	readonly targetKind?: "lemma" | "reading" | "mixed";
	readonly value?: readonly unknown[];
}): RelationEdgeEdit {
	return {
		kind: change.kind,
		relation: change.relation,
		targetKind:
			change.targetKind === "reading" || change.targetKind === "mixed"
				? change.targetKind
				: "lemma",
		targets: change.value ?? [],
	};
}

/** The edges a new Reading's Knowledge names, as Contribute edits. */
export function knowledgeRelationEdits<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
>(knowledge: ReadingEntry<L>["knowledge"]): RelationEdgeEdit[] {
	const relations = knowledge?.semanticRelations;
	if (!relations) return [];
	const targetKind: "lemma" | "reading" | "mixed" =
		relations.targetKind === "reading" || relations.targetKind === "mixed"
			? relations.targetKind
			: "lemma";
	return Object.entries(relations).flatMap(([relation, targets]) =>
		relation === "targetKind" || !Array.isArray(targets)
			? []
			: [
					{
						kind: "Contribute" as const,
						// Every key beside targetKind names a direct relation.
						relation: relation as Dumrel.DirectSemanticRelation,
						targetKind,
						targets,
					},
				],
	);
}
