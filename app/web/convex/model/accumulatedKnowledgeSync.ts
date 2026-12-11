import { canonicalJson, isRecord } from "common-utils";
import type * as Dumrel from "dumrel/types";
import { foldedCanonicalForm } from "../../server/linguisticIdentity";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { syncBreakdownText } from "./breakdownTexts";
import { syncDefinitionText } from "./definitionTexts";
import { syncGovernmentEdges } from "./governmentEdges";
import {
	collectStructuralShadowReferences,
	isShadowRowCompatible,
	MAX_STRUCTURAL_REFERENCES_PER_READING,
	type ShadowDescriptor,
	type StructuralShadowReference,
	shadowKeyWithFolded,
	sourceLemmaKeyOf,
	structuralShadowLocatorKey,
} from "./shadows";

type UniqueShadowEntry = {
	readonly descriptor: ShadowDescriptor;
	readonly folded: string;
};

async function resolveInternedShadowIds(
	ctx: MutationCtx,
	shadowEntries: ReadonlyArray<readonly [string, UniqueShadowEntry]>,
	existingShadows: ReadonlyArray<{ readonly _id: Id<"shadows"> } | null>,
): Promise<Map<string, Id<"shadows">>> {
	const byKey = new Map<string, Id<"shadows">>();
	const missing: Array<{
		readonly shadowKey: string;
		readonly descriptor: ShadowDescriptor;
	}> = [];
	for (const [
		index,
		[shadowKey, { descriptor, folded }],
	] of shadowEntries.entries()) {
		const stored = existingShadows[index];
		if (!stored) {
			missing.push({ shadowKey, descriptor });
			continue;
		}
		if (!isShadowRowCompatible(stored, descriptor, shadowKey, folded)) {
			throw new Error(
				"Shadow fingerprint collides with another descriptor.",
			);
		}
		byKey.set(shadowKey, stored._id);
	}
	if (missing.length > 0) {
		const ids = await Promise.all(
			missing.map(({ shadowKey, descriptor }) =>
				ctx.db.insert("shadows", { shadowKey, ...descriptor }),
			),
		);
		missing.forEach(({ shadowKey }, index) => {
			const id = ids[index];
			if (id) byKey.set(shadowKey, id);
		});
	}
	return byKey;
}

async function syncStructuralShadowReferences(
	ctx: MutationCtx,
	ownerReadingKey: string,
	desired: readonly StructuralShadowReference[],
): Promise<void> {
	const uniqueShadows = new Map<string, UniqueShadowEntry>();
	const desiredWithKeys = desired.map((reference) => {
		const folded = foldedCanonicalForm(reference.descriptor);
		const shadowKey = shadowKeyWithFolded(reference.descriptor, folded);
		if (!uniqueShadows.has(shadowKey)) {
			uniqueShadows.set(shadowKey, {
				descriptor: reference.descriptor,
				folded,
			});
		}
		return { reference, shadowKey };
	});
	const shadowEntries = [...uniqueShadows.entries()];
	const [existing, existingShadows] = await Promise.all([
		ctx.db
			.query("structuralShadowReferences")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", ownerReadingKey),
			)
			.take(MAX_STRUCTURAL_REFERENCES_PER_READING + 1),
		Promise.all(
			shadowEntries.map(([shadowKey]) =>
				ctx.db
					.query("shadows")
					.withIndex("by_shadow_key", (q) =>
						q.eq("shadowKey", shadowKey),
					)
					.unique(),
			),
		),
	]);
	if (existing.length > MAX_STRUCTURAL_REFERENCES_PER_READING) {
		throw new Error(
			`Stored Reading exceeds ${MAX_STRUCTURAL_REFERENCES_PER_READING} structural Shadow references.`,
		);
	}
	const shadowIdByKey = await resolveInternedShadowIds(
		ctx,
		shadowEntries,
		existingShadows,
	);
	const existingByLocator = new Map<string, (typeof existing)[number]>();
	const writes: Promise<unknown>[] = [];
	for (const ref of existing) {
		if (existingByLocator.has(ref.locatorKey))
			writes.push(ctx.db.delete(ref._id));
		else existingByLocator.set(ref.locatorKey, ref);
	}
	for (const { reference, shadowKey } of desiredWithKeys) {
		const locatorKey = structuralShadowLocatorKey(
			ownerReadingKey,
			reference.aspect,
			reference.path,
		);
		const shadowId = shadowIdByKey.get(shadowKey);
		if (!shadowId) throw new Error("Interned Shadow ID is missing.");
		const stored = existingByLocator.get(locatorKey);
		if (stored) {
			existingByLocator.delete(locatorKey);
			if (stored.shadowId !== shadowId)
				writes.push(ctx.db.patch(stored._id, { shadowId }));
			continue;
		}
		writes.push(
			ctx.db.insert("structuralShadowReferences", {
				shadowId,
				ownerReadingKey,
				aspect: reference.aspect,
				path: reference.path,
				locatorKey,
			}),
		);
	}
	for (const obs of existingByLocator.values())
		writes.push(ctx.db.delete(obs._id));
	if (writes.length > 0) await Promise.all(writes);
}

function hasBreakdownPayload(content: unknown): boolean {
	return (
		isRecord(content) &&
		isRecord(content.breakdown) &&
		(Array.isArray(content.breakdown.morphemes) ||
			Array.isArray(content.breakdown.constituents))
	);
}

function sameStringArray(
	left: readonly string[] | undefined,
	right: readonly string[] | undefined,
): boolean {
	if (left === right) return true;
	if (!left || !right || left.length !== right.length) return false;
	return left.every((value, index) => value === right[index]);
}

function findAccumulatedByKey(ctx: MutationCtx, ownerReadingKey: string) {
	return ctx.db
		.query("accumulatedKnowledge")
		.withIndex("by_owner_reading_key", (q) =>
			q.eq("ownerReadingKey", ownerReadingKey),
		)
		.unique();
}

function shouldScheduleMorphemeSync(
	existing: Doc<"accumulatedKnowledge"> | null,
	content: unknown,
	sameKnowledge: boolean,
): boolean {
	if (sameKnowledge) return false;
	return (
		hasBreakdownPayload(content) || hasBreakdownPayload(existing?.knowledge)
	);
}

/** Sole accumulated-Knowledge replacement seam (with structural Shadow sync). */
export async function replaceAccumulatedKnowledge(
	ctx: MutationCtx,
	ownerReadingKey: string,
	knowledge: unknown,
	options: {
		readonly status?: "Partial" | "Full";
		readonly pendingOccurrenceValency?: boolean;
		readonly inspectRequestId?: string;
		readonly existing?: Doc<"accumulatedKnowledge"> | null;
		readonly coverage?: {
			readonly coveredTranslationLanguages?: Dumrel.TranslationLanguage[];
			readonly checkedRelationKinds?: Dumrel.DirectSemanticRelation[];
		};
	} = {},
): Promise<Id<"accumulatedKnowledge"> | null> {
	const existing =
		"existing" in options
			? (options.existing ?? null)
			: await findAccumulatedByKey(ctx, ownerReadingKey);
	const status = options.status ?? existing?.status ?? "Partial";
	if (knowledge === undefined && !existing) return null;
	const content = knowledge ?? {};
	const desired = collectStructuralShadowReferences(content);
	const sourceLemmaKey = sourceLemmaKeyOf(content);
	const sameKnowledge =
		existing !== null &&
		canonicalJson(existing.knowledge) === canonicalJson(content);
	const sideEffects: Promise<unknown>[] = [
		syncStructuralShadowReferences(ctx, ownerReadingKey, desired),
		syncGovernmentEdges(ctx, ownerReadingKey, content),
		syncDefinitionText(
			ctx,
			ownerReadingKey,
			content,
			options.inspectRequestId
				? { inspectRequestId: options.inspectRequestId }
				: undefined,
		),
		syncBreakdownText(ctx, ownerReadingKey, content),
	];
	if (shouldScheduleMorphemeSync(existing, content, sameKnowledge)) {
		sideEffects.push(
			ctx.scheduler.runAfter(
				0,
				internal.visitorMorphemeFormations.syncForReading,
				{ ownerReadingKey },
			),
		);
	}
	await Promise.all(sideEffects);
	const cov = options.coverage;
	const coveragePatch = {
		...(cov?.coveredTranslationLanguages !== undefined
			? { coveredTranslationLanguages: cov.coveredTranslationLanguages }
			: {}),
		...(cov?.checkedRelationKinds !== undefined
			? { checkedRelationKinds: cov.checkedRelationKinds }
			: {}),
	};
	const sameCov =
		(!cov?.coveredTranslationLanguages ||
			sameStringArray(
				existing?.coveredTranslationLanguages,
				cov.coveredTranslationLanguages,
			)) &&
		(!cov?.checkedRelationKinds ||
			sameStringArray(
				existing?.checkedRelationKinds,
				cov.checkedRelationKinds,
			));
	const nextPendingValency =
		options.pendingOccurrenceValency !== undefined
			? options.pendingOccurrenceValency
			: existing?.pendingOccurrenceValency;
	if (existing) {
		if (
			sameKnowledge &&
			sameCov &&
			existing.status === status &&
			existing.sourceLemmaKey === sourceLemmaKey &&
			existing.pendingOccurrenceValency === nextPendingValency
		)
			return existing._id;
		await ctx.db.patch(existing._id, {
			...(sameKnowledge ? {} : { knowledge: content }),
			...coveragePatch,
			status,
			sourceLemmaKey,
			...(options.pendingOccurrenceValency !== undefined
				? { pendingOccurrenceValency: options.pendingOccurrenceValency }
				: {}),
			updatedAt: Date.now(),
		});
		return existing._id;
	}
	return ctx.db.insert("accumulatedKnowledge", {
		ownerReadingKey,
		knowledge: content,
		...coveragePatch,
		status,
		...(sourceLemmaKey ? { sourceLemmaKey } : {}),
		...(options.pendingOccurrenceValency !== undefined
			? { pendingOccurrenceValency: options.pendingOccurrenceValency }
			: {}),
		updatedAt: Date.now(),
	});
}

export async function ensureAccumulatedKnowledgeStatus(
	ctx: MutationCtx,
	ownerReadingKey: string,
	requestedStatus: "Partial" | "Full" = "Partial",
): Promise<Id<"accumulatedKnowledge">> {
	const existing = await findAccumulatedByKey(ctx, ownerReadingKey);
	if (existing) {
		if (existing.status !== "Full" && requestedStatus === "Full") {
			await ctx.db.patch(existing._id, {
				status: "Full",
				updatedAt: Date.now(),
			});
		}
		return existing._id;
	}
	return ctx.db.insert("accumulatedKnowledge", {
		ownerReadingKey,
		knowledge: {},
		status: requestedStatus,
		updatedAt: Date.now(),
	});
}
