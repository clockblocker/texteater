import { isRecord } from "common-utils";
import { checkApplyGeneratedKnowledgeRequest } from "dumdict/planning";
import { readingIdentityKey } from "../../server/linguisticIdentity";
import { parseSupportedReading } from "../../server/operationalParsing";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { convexAuthoredCatalogPort } from "./authoredCatalog";
import { createDumdictTransaction } from "./dumdictTransaction";
import { findAccumulatedKnowledge } from "./knowledgeCoverage";
import {
	loadOccurrenceAttestation,
	readingValue,
} from "./occurrenceAttestations";

export type KnownAccumulationTarget = {
	readonly reading: Doc<"readings">;
	readonly lemma: Doc<"lemmas">;
	readonly isFirstAttestation: boolean;
	readonly isAuthored?: boolean;
};

/** The Reading's stored Knowledge: its note's, else its accumulated row's. */
export function storedKnowledge(
	record: unknown,
	accumulated: { readonly knowledge?: unknown } | null,
): unknown {
	return isRecord(record) && record.knowledge !== undefined
		? record.knowledge
		: accumulated?.knowledge;
}

/** Loads an occurrence together with its Reading's stored Knowledge. */
export async function loadOccurrenceKnowledge(
	ctx: QueryCtx,
	attestationId: Id<"attestations">,
) {
	const occurrence = await loadOccurrenceAttestation(ctx, attestationId);
	if (!occurrence) return null;
	const [entry, accumulated] = await Promise.all([
		ctx.db
			.query("readingEntries")
			.withIndex("by_reading_id", (q) =>
				q.eq("readingId", occurrence.reading._id),
			)
			.unique(),
		findAccumulatedKnowledge(ctx, occurrence.reading.readingKey),
	]);
	return {
		occurrence,
		knowledge: storedKnowledge(entry?.record, accumulated),
	};
}

/**
 * Resolves whether an occurrence is eligible for post-click accumulation:
 * reused occurrences always qualify; a Reading's very first occurrence
 * qualifies only when the Reading is authored (unauthored first occurrences
 * are populated by Knowledge generation itself).
 */
export async function shouldScheduleAccumulation(
	ctx: MutationCtx,
	input: {
		readonly attestationId: Id<"attestations">;
		readonly known?: KnownAccumulationTarget;
	},
): Promise<boolean> {
	if (input.known) {
		if (!input.known.isFirstAttestation) return true;
		return (
			input.known.isAuthored ??
			convexAuthoredCatalogPort(ctx).hasAuthoredReading(
				readingValue(input.known.reading, input.known.lemma),
			)
		);
	}
	const attestation = await ctx.db.get(input.attestationId);
	if (!attestation) return false;
	const [first, reading] = await Promise.all([
		ctx.db
			.query("attestations")
			.withIndex("by_reading_id", (q) =>
				q.eq("readingId", attestation.readingId),
			)
			.first(),
		ctx.db.get(attestation.readingId),
	]);
	if (first?._id !== input.attestationId) return true;
	const lemma = reading ? await ctx.db.get(reading.lemmaId) : null;
	if (!reading || !lemma) return false;
	return convexAuthoredCatalogPort(ctx).hasAuthoredReading(
		readingValue(reading, lemma),
	);
}

/**
 * Validates and commits accumulated Knowledge Contributes through Dumdict.
 * `applyGeneratedKnowledge` -> `applyPatchReading` already keeps
 * `accumulatedKnowledge` in step within the same transaction, so no secondary
 * write or coverage patch is needed.
 */
export async function publishAccumulatedContribution(
	ctx: MutationCtx,
	input: {
		readonly readingId: Id<"readings">;
		readonly reading: unknown;
		readonly changes: readonly unknown[];
		readonly aspect: "translations" | "valency";
		readonly requireNonEmpty: boolean;
		readonly invalidChangesMessage: string;
		readonly rejectedMessage: string;
	},
): Promise<
	| { readonly status: "Committed" }
	| { readonly status: "Rejected"; readonly message: string }
> {
	if (
		(input.requireNonEmpty && input.changes.length === 0) ||
		input.changes.some(
			(change) =>
				!isRecord(change) ||
				change.kind !== "Contribute" ||
				change.aspect !== input.aspect,
		)
	) {
		throw new Error(input.invalidChangesMessage);
	}
	const stored = await ctx.db.get(input.readingId);
	if (!stored) return { status: "Rejected", message: "No such Reading." };
	const reading = parseSupportedReading(input.reading);
	if (readingIdentityKey(reading) !== stored.readingKey) {
		throw new Error("The Reading does not match its stored identity.");
	}
	if (input.changes.length === 0) return { status: "Committed" };
	const language = reading.lemma.language;
	const request = checkApplyGeneratedKnowledgeRequest(language, {
		reading,
		changes: [...input.changes],
		pendingRelations: [],
	});
	const dictionary =
		request.status === "ok"
			? await createDumdictTransaction(ctx, {
					language,
				}).applyGeneratedKnowledge(request.request)
			: request;
	if (dictionary.status !== "committed") {
		return {
			status: "Rejected",
			message:
				("message" in dictionary ? dictionary.message : undefined) ??
				input.rejectedMessage,
		};
	}
	return { status: "Committed" };
}
