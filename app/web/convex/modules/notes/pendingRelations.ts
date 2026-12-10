import { isRecord } from "common-utils";
import { v } from "convex/values";
import type * as Dumling from "dumling/types";
import {
	directSemanticRelationValues,
	isPairedStructuralRelation,
} from "dumrel";
import type * as Dumrel from "dumrel/types";
import { foldedCanonicalForm } from "../../../server/linguisticIdentity";

import { isScrollLanguage } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
	isResolvedPendingRecord,
	parseStoredShadowDescriptor,
	type ShadowDescriptor,
	shadowIsCompatible,
	shadowKeyFor,
	structuralShadowLocatorKey,
	warnMalformedStoredRow,
} from "../../model/shadows";
import { semanticRelationValidator } from "../../model/validators";
import { projectFeaturesForPresentation } from "./featurePresentation";
import { extractLemmaGender, extractOneLineGloss } from "./knowledgeGloss";
import { collatorFor } from "./noteHelpers";
import {
	isUnitReadingFamily,
	type UnitReadingFamily,
	unitReadingEmojiDescription,
} from "./unitReadingFamilies";

const MAX_STRUCTURAL_REFERENCES = 200;
const MAX_SHADOW_CANDIDATE_LEMMAS = 100;

type UnknownRecord = Record<string, unknown>;

export const pendingRelationProjectionValidator = v.object({
	locatorKey: v.string(),
	relation: semanticRelationValidator,
	targetCanonicalForm: v.string(),
	targetFamily: v.string(),
	targetKind: v.string(),
	displayFormHint: v.optional(v.string()),
	senseGlossHint: v.optional(v.string()),
	tier: v.optional(v.union(v.literal("tier1"), v.literal("tier2"))),
	target: v.object({
		kind: v.literal("Shadow"),
		shadowId: v.id("shadows"),
	}),
});

export type PendingRelationProjection = {
	readonly locatorKey: string;
	readonly relation: Dumrel.SemanticRelation;
	readonly targetCanonicalForm: string;
	readonly targetFamily: string;
	readonly targetKind: string;
	readonly displayFormHint?: string;
	readonly senseGlossHint?: string;
	readonly tier?: "tier1" | "tier2";
	readonly target: {
		readonly kind: "Shadow";
		readonly shadowId: Id<"shadows">;
	};
};

export function projectPendingRelations(
	rows: readonly {
		locatorKey: string;
		sourceReadingKey: string;
		targetFoldedCanonicalForm: string;
		shadowId: Id<"shadows">;
		record: unknown;
	}[],
): PendingRelationProjection[] {
	return rows.flatMap((row) => {
		const { locatorKey, shadowId, record: recordValue } = row;
		const record = optionalRecord(recordValue);
		const pending = optionalRecord(record?.pending);
		const locator = optionalRecord(record?.locator);
		const target = optionalRecord(pending?.target);
		const relation = pending?.relation;
		const targetCanonicalForm = optionalNonEmptyString(
			target?.canonicalForm,
		);
		const language = target?.language;
		const targetFamily = optionalNonEmptyString(target?.family);
		const targetKind = optionalNonEmptyString(target?.kind);
		const displayFormHint = optionalNonEmptyString(
			pending?.displayFormHint,
		);
		const senseGlossHint = optionalNonEmptyString(pending?.senseGlossHint);
		// A resolved record names its Lemma through a direct claim instead
		// (system ADR 0011), so it is no pending relation.
		return !isResolvedPendingRecord(record) &&
			isSemanticRelation(relation) &&
			locator?.sourceReadingKey === row.sourceReadingKey &&
			locator.relation === relation &&
			typeof locator.targetPendingId === "string" &&
			locatorKey ===
				JSON.stringify([
					row.sourceReadingKey,
					relation,
					locator.targetPendingId,
				]) &&
			targetCanonicalForm &&
			isLanguage(language) &&
			row.targetFoldedCanonicalForm ===
				foldedCanonicalForm({
					language,
					canonicalForm: targetCanonicalForm,
				}) &&
			targetFamily &&
			targetKind
			? [
					{
						locatorKey,
						relation,
						targetCanonicalForm,
						targetFamily,
						targetKind,
						...(displayFormHint ? { displayFormHint } : {}),
						...(senseGlossHint ? { senseGlossHint } : {}),
						tier: isPairedStructuralRelation(relation)
							? ("tier1" as const)
							: ("tier2" as const),
						target: {
							kind: "Shadow" as const,
							shadowId,
						},
					},
				]
			: [];
	});
}

function isLanguage(value: unknown): value is Dumling.Language {
	return isScrollLanguage(value);
}

function isSemanticRelation(value: unknown): value is Dumrel.SemanticRelation {
	return directSemanticRelationValues.some((relation) => relation === value);
}

function optionalRecord(value: unknown): UnknownRecord | null {
	return isRecord(value) ? value : null;
}

function optionalNonEmptyString(value: unknown): string | null {
	return typeof value === "string" && value.trim().length > 0
		? value.trim()
		: null;
}

/** Counts incoming unpromoted Pending Shadows matching this Reading's Lemma not yet rejected for it (ADR 0059). */
export async function countUnpromotedIncomingShadows(
	ctx: QueryCtx,
	reading: Doc<"readings">,
	lemma: Doc<"lemmas">,
): Promise<number> {
	const shadowKey = shadowKeyFor({
		language: lemma.language,
		canonicalForm: lemma.canonicalForm,
		family: lemma.family,
		kind: lemma.kind,
	});
	const shadow = await ctx.db
		.query("shadows")
		.withIndex("by_shadow_key", (q) => q.eq("shadowKey", shadowKey))
		.unique();
	if (!shadow) return 0;
	const rows = await ctx.db
		.query("pendingSemanticRelations")
		.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadow._id))
		.take(50);
	let count = 0;
	for (const row of rows) {
		if (row.sourceReadingKey === reading.readingKey) continue;
		if (isResolvedPendingRecord(row.record)) continue;
		const pending =
			isRecord(row.record) && isRecord(row.record.pending)
				? row.record.pending
				: undefined;
		const rejected = Array.isArray(pending?.rejectedReadingKeys)
			? pending.rejectedReadingKeys
			: [];
		if (rejected.includes(reading.readingKey)) continue;
		count += 1;
	}
	return count;
}

export async function loadStructuralReferencesForReading(
	ctx: QueryCtx,
	ownerReadingKey: string,
) {
	const rows = await ctx.db
		.query("structuralShadowReferences")
		.withIndex("by_owner_reading_key", (q) =>
			q.eq("ownerReadingKey", ownerReadingKey),
		)
		.take(MAX_STRUCTURAL_REFERENCES + 1);
	if (rows.length > MAX_STRUCTURAL_REFERENCES) {
		throw new Error(
			`A Reading Note supports at most ${MAX_STRUCTURAL_REFERENCES} structural Shadow references.`,
		);
	}
	const shadows = await Promise.all(
		rows.map((reference) => ctx.db.get(reference.shadowId)),
	);
	const raw = rows.map((reference, index) => ({
		locatorKey: reference.locatorKey,
		shadow: shadows[index] ?? null,
	}));
	const projected = rows.flatMap((reference, index) => {
		const shadow = shadows[index];
		if (
			!shadow ||
			reference.locatorKey !==
				structuralShadowLocatorKey(
					ownerReadingKey,
					reference.aspect,
					reference.path,
				)
		) {
			return [];
		}
		const parsed = parseStoredShadowDescriptor(shadow);
		if (!parsed.ok) {
			warnMalformedStoredRow("shadows", shadow._id, parsed.error);
			return [];
		}
		const descriptor = parsed.value;
		if (!shadowIsCompatible(shadow, descriptor)) return [];
		return [
			{
				aspect: reference.aspect,
				path: reference.path,
				descriptor,
				target: {
					kind: "Shadow" as const,
					shadowId: shadow._id,
				},
			},
		];
	});
	return { projected, raw };
}

export async function loadShadowInspection(
	ctx: QueryCtx,
	descriptor: ShadowDescriptor,
) {
	const { family } = descriptor;
	if (!isUnitReadingFamily(family)) return { candidates: [] };
	const lemmas = await ctx.db
		.query("lemmas")
		.withIndex("by_shadow_descriptor", (q) =>
			q
				.eq("language", descriptor.language)
				.eq("foldedCanonicalForm", foldedCanonicalForm(descriptor))
				.eq("family", family)
				.eq("kind", descriptor.kind),
		)
		.take(MAX_SHADOW_CANDIDATE_LEMMAS + 1);
	if (lemmas.length > MAX_SHADOW_CANDIDATE_LEMMAS) {
		throw new Error(
			`Shadow inspection supports at most ${MAX_SHADOW_CANDIDATE_LEMMAS} matching Lemmas.`,
		);
	}
	const candidates = (
		await Promise.all(
			lemmas.map(async (lemma) => {
				const dictionaryLemma = await ctx.db
					.query("dictionaryLemmas")
					.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
					.unique();
				if (!dictionaryLemma) return null;
				const readings = await ctx.db
					.query("readings")
					.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
					.take(3);
				const lead = readings[0];
				const leadKnow = lead
					? await ctx.db
							.query("accumulatedKnowledge")
							.withIndex("by_owner_reading_key", (q) =>
								q.eq("ownerReadingKey", lead.readingKey),
							)
							.unique()
					: null;
				return {
					lemma,
					readingCount: readings.length,
					leadReading: lead,
					leadKnowledge: leadKnow?.knowledge,
				};
			}),
		)
	).flatMap(
		(
			entry,
		): {
			lemmaId: Id<"lemmas">;
			canonicalForm: string;
			family: UnitReadingFamily;
			kind: Dumling.Kind;
			gender?: string;
			gloss?: string;
			emojiDescription?: string;
			readingCount: number;
			directReadingId?: Id<"readings">;
			coreFeatures: { name: string; value: string }[];
			target: { kind: "Lemma"; lemmaId: Id<"lemmas"> };
		}[] => {
			if (!entry) return [];
			const { lemma, readingCount, leadReading, leadKnowledge } = entry;
			const gender = extractLemmaGender(lemma.coreFeatures);
			const gloss = extractOneLineGloss(leadKnowledge);
			const emojiDescription = leadReading
				? unitReadingEmojiDescription(leadReading)
				: undefined;
			return [
				{
					lemmaId: lemma._id,
					canonicalForm: lemma.canonicalForm,
					family,
					kind: descriptor.kind,
					...(gender ? { gender } : {}),
					...(gloss ? { gloss } : {}),
					...(emojiDescription ? { emojiDescription } : {}),
					readingCount,
					...(readingCount === 1 && leadReading
						? { directReadingId: leadReading._id }
						: {}),
					coreFeatures: projectFeaturesForPresentation(
						lemma.coreFeatures,
					),
					target: { kind: "Lemma", lemmaId: lemma._id },
				},
			];
		},
	);
	const collator = collatorFor(descriptor.language);
	const keyed = candidates.map((candidate) => ({
		candidate,
		key: `${candidate.canonicalForm}\0${candidate.family}\0${candidate.kind}\0${candidate.lemmaId}`,
	}));
	keyed.sort((left, right) => collator.compare(left.key, right.key));
	return { candidates: keyed.map(({ candidate }) => candidate) };
}
