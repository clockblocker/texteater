import {
	applyDumdictKnowledgeChanges,
	type ChangePrecondition,
	type PlannedChangeOp,
	type ReadingEntry,
} from "dumdict/planning";
import type * as Dumling from "dumling/types";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../server/linguisticIdentity";
import type { SupportedTargetLanguage } from "../../shared/supported-target-language";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { withAuthoredArticleKnowledge } from "./authoredKnowledge";
import {
	assembleReadingEntry,
	findCanonicalLemmaByKey,
	findCanonicalReadingByKey,
	findCanonicalSurface,
	findLemmaByKey,
	findPendingByLocatorKey,
	MAX_PATCH_OPS,
	pendingLocatorKey,
	storedReadingEntry,
} from "./storage";

export type PlannedChange<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
> = PlannedChangeOp<L>;
export type LanguageReadingEntry<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
> = ReadingEntry<L>;

function hostGraphOwnsAttestations(): Error {
	return new Error(
		"Textfresser stores occurrence Attestations in its host graph, not in Dumdict entries.",
	);
}

function assertNoAttestations(attestations: readonly unknown[]): void {
	if (attestations.length > 0) throw hostGraphOwnsAttestations();
}

/** The host graph owns occurrence cleanup, so no Dumdict plan deletes a record. */
export function hostGraphOwnsRemovals(): Error {
	return new Error(
		"Textfresser removes Readings, Surfaces and Lemmas through its host graph (app/web ADR 0001), not through Dumdict plans.",
	);
}

export function storesNoParadigms(): Error {
	return new Error(
		"Textfresser stores no Lemma Paradigms until texteater#1232 migrates it.",
	);
}

export function divergedFromPreflight(): Error {
	return new Error("Dumdict preflight and transactional apply diverged.");
}

export type CachedLemma = {
	readonly canonical: Doc<"lemmas"> | null;
	readonly dictionary: Doc<"dictionaryLemmas"> | null;
};

export type CachedReading = {
	readonly canonical: Doc<"readings"> | null;
	readonly entry: Doc<"readingEntries"> | null;
	readonly lemma: Doc<"lemmas"> | null;
};

export type CachedSurface = {
	readonly canonical: Doc<"surfaces"> | null;
	readonly owned: Doc<"ownedSurfaces"> | null;
	readonly lemma: Doc<"lemmas"> | null;
};

export type PreflightState<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
> = {
	// Virtual existence during preflight simulation:
	lemmas: Map<string, boolean>;
	readings: Map<string, boolean>;
	readingEntries: Map<string, LanguageReadingEntry<L> | null>;
	surfaces: Map<string, boolean>;
	pendingRelations: Map<string, boolean>;
	// Actual DB documents loaded during preflight and maintained during apply:
	lemmaDocs: Map<string, CachedLemma>;
	readingDocs: Map<string, CachedReading>;
	surfaceDocs: Map<string, CachedSurface>;
	pendingDocs: Map<string, Doc<"pendingSemanticRelations"> | null>;
	/** Authored-enriched Reading entries computed in preflight for createReading. */
	createdEntries: Map<PlannedChange<L>, LanguageReadingEntry<L>>;
	/** Each Reading patch's entry before and after the preflight applied it. */
	patchedEntries: Map<PlannedChange<L>, PatchedEntry<L>>;
	/** Reading keys mutated mid-plan by moveLinksToStoredLemma (forces reload in applyPatchReading). */
	mutatedReadingKeys: Set<string>;
	/** Canonical reading IDs created/adopted during apply (avoids re-querying). */
	createdReadingIds: Map<string, Id<"readings">>;
};

type PatchedEntry<L extends SupportedTargetLanguage = SupportedTargetLanguage> =
	{
		readonly from: LanguageReadingEntry<L>;
		readonly to: LanguageReadingEntry<L>;
	};

export function createPreflightState<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
>(): PreflightState<L> {
	return {
		lemmas: new Map(),
		readings: new Map(),
		readingEntries: new Map(),
		surfaces: new Map(),
		pendingRelations: new Map(),
		lemmaDocs: new Map(),
		readingDocs: new Map(),
		surfaceDocs: new Map(),
		pendingDocs: new Map(),
		createdEntries: new Map(),
		patchedEntries: new Map(),
		mutatedReadingKeys: new Set(),
		createdReadingIds: new Map(),
	};
}

export async function resolveStoredLemmaForApply<
	L extends SupportedTargetLanguage,
>(ctx: MutationCtx, lemmaKey: string, preflight?: PreflightState<L>) {
	const cached = preflight?.lemmaDocs.get(lemmaKey);
	if (cached !== undefined) {
		return cached.canonical && cached.dictionary
			? { canonical: cached.canonical, dictionary: cached.dictionary }
			: null;
	}
	return findLemmaByKey(ctx, lemmaKey);
}

export async function assertAdoptableCanonicalReading(
	ctx: MutationCtx,
	canonicalReading: Doc<"readings">,
	lemmaId: Doc<"lemmas">["_id"],
	emojiDescription: string | undefined,
	cached: CachedReading | undefined,
): Promise<void> {
	const existingEntry =
		cached !== undefined
			? cached.entry
			: await ctx.db
					.query("readingEntries")
					.withIndex("by_reading_id", (q) =>
						q.eq("readingId", canonicalReading._id),
					)
					.unique();
	const hasParentLemma =
		canonicalReading.lemmaId === lemmaId ||
		(cached !== undefined
			? cached.lemma !== null
			: (await ctx.db.get(canonicalReading.lemmaId)) !== null);
	if (existingEntry && hasParentLemma) throw divergedFromPreflight();
	if (
		canonicalReading.lemmaId !== lemmaId ||
		canonicalReading.emojiDescription !== emojiDescription
	) {
		throw new Error(
			"Canonical Reading does not match its dictionary proposal.",
		);
	}
}

export async function assertAdoptableCanonicalSurface(
	ctx: MutationCtx,
	canonicalSurface: Doc<"surfaces">,
	lemmaId: Doc<"lemmas">["_id"],
	cached: CachedSurface | undefined,
): Promise<void> {
	const existingOwned =
		cached !== undefined
			? cached.owned
			: await ctx.db
					.query("ownedSurfaces")
					.withIndex("by_surface_id", (q) =>
						q.eq("surfaceId", canonicalSurface._id),
					)
					.unique();
	const hasParentLemma =
		canonicalSurface.lemmaId === lemmaId ||
		(cached !== undefined
			? cached.lemma !== null
			: (await ctx.db.get(canonicalSurface.lemmaId)) !== null);
	if (existingOwned && hasParentLemma) throw divergedFromPreflight();
}

async function loadCachedLemma<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	key: string,
	shadow: PreflightState<L>,
): Promise<CachedLemma> {
	const existing = shadow.lemmaDocs.get(key);
	if (existing !== undefined) return existing;
	const canonical = await findCanonicalLemmaByKey(ctx, key);
	const dictionary = canonical
		? await ctx.db
				.query("dictionaryLemmas")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", canonical._id))
				.unique()
		: null;
	const loaded: CachedLemma = { canonical, dictionary };
	shadow.lemmaDocs.set(key, loaded);
	return loaded;
}

async function loadCachedReading<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	key: string,
	shadow: PreflightState<L>,
): Promise<CachedReading> {
	const existing = shadow.readingDocs.get(key);
	if (existing !== undefined) return existing;
	const canonical = await findCanonicalReadingByKey(ctx, key);
	if (!canonical) {
		const missing: CachedReading = {
			canonical: null,
			entry: null,
			lemma: null,
		};
		shadow.readingDocs.set(key, missing);
		return missing;
	}
	const [entry, lemma] = await Promise.all([
		ctx.db
			.query("readingEntries")
			.withIndex("by_reading_id", (q) => q.eq("readingId", canonical._id))
			.unique(),
		ctx.db.get(canonical.lemmaId),
	]);
	const loaded: CachedReading = { canonical, entry, lemma };
	shadow.readingDocs.set(key, loaded);
	return loaded;
}

async function loadCachedSurface<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	surfaceId: string,
	shadow: PreflightState<L>,
): Promise<CachedSurface> {
	const existing = shadow.surfaceDocs.get(surfaceId);
	if (existing !== undefined) return existing;
	const canonical = await findCanonicalSurface(ctx, surfaceId);
	if (!canonical) {
		const missing: CachedSurface = {
			canonical: null,
			owned: null,
			lemma: null,
		};
		shadow.surfaceDocs.set(surfaceId, missing);
		return missing;
	}
	const [owned, lemma] = await Promise.all([
		ctx.db
			.query("ownedSurfaces")
			.withIndex("by_surface_id", (q) => q.eq("surfaceId", canonical._id))
			.unique(),
		ctx.db.get(canonical.lemmaId),
	]);
	const loaded: CachedSurface = { canonical, owned, lemma };
	shadow.surfaceDocs.set(surfaceId, loaded);
	return loaded;
}

async function loadCachedPending<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	locatorKey: string,
	shadow: PreflightState<L>,
): Promise<Doc<"pendingSemanticRelations"> | null> {
	if (shadow.pendingDocs.has(locatorKey)) {
		return shadow.pendingDocs.get(locatorKey) ?? null;
	}
	const row = await findPendingByLocatorKey(ctx, locatorKey);
	shadow.pendingDocs.set(locatorKey, row);
	return row;
}

async function preflightReadingEntry<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	reading: Dumling.Reading<L>,
	shadow: PreflightState<L>,
): Promise<LanguageReadingEntry<L> | null> {
	const key = readingIdentityKey(reading);
	if (shadow.readingEntries.has(key)) {
		return shadow.readingEntries.get(key) ?? null;
	}
	const cached = await loadCachedReading(ctx, key, shadow);
	const stored =
		cached.canonical && cached.entry && cached.lemma
			? await assembleReadingEntry(
					ctx,
					cached.canonical,
					cached.entry,
					cached.lemma,
				)
			: null;
	const entry = stored ? storedReadingEntry<L>(stored) : null;
	shadow.readingEntries.set(key, entry);
	shadow.readings.set(key, entry !== null);
	return entry;
}

async function cachedPresence(
	cache: Map<string, boolean>,
	key: string,
	load: () => Promise<boolean>,
): Promise<boolean> {
	const cached = cache.get(key);
	if (cached !== undefined) return cached;
	const exists = await load();
	cache.set(key, exists);
	return exists;
}

export async function preconditionFails<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	precondition: ChangePrecondition<L>,
	shadow: PreflightState<L>,
): Promise<boolean> {
	switch (precondition.kind) {
		// The transaction's own reads guard a plan, so no revision can be stale.
		case "revisionMatches":
			return false;
		case "lemmaExists":
		case "lemmaMissing": {
			const key = lemmaIdentityKey(precondition.lemma);
			const exists = await cachedPresence(
				shadow.lemmas,
				key,
				async () => {
					const loaded = await loadCachedLemma(ctx, key, shadow);
					return loaded.dictionary !== null;
				},
			);
			return precondition.kind === "lemmaExists" ? !exists : exists;
		}
		case "readingExists":
		case "readingMissing": {
			const key = readingIdentityKey(precondition.reading);
			const exists = await cachedPresence(
				shadow.readings,
				key,
				async () => {
					const loaded = await loadCachedReading(ctx, key, shadow);
					return Boolean(loaded.entry && loaded.lemma);
				},
			);
			return precondition.kind === "readingExists" ? !exists : exists;
		}
		case "surfaceExists":
		case "surfaceMissing": {
			const { surfaceId } = precondition;
			const exists = await cachedPresence(
				shadow.surfaces,
				surfaceId,
				async () => {
					const loaded = await loadCachedSurface(
						ctx,
						surfaceId,
						shadow,
					);
					return Boolean(loaded.owned && loaded.lemma);
				},
			);
			return precondition.kind === "surfaceExists" ? !exists : exists;
		}
		case "pendingRelationExists":
		case "pendingRelationMissing": {
			const locatorKey = pendingLocatorKey(precondition.record);
			const exists = await cachedPresence(
				shadow.pendingRelations,
				locatorKey,
				async () =>
					(await loadCachedPending(ctx, locatorKey, shadow)) !== null,
			);
			return precondition.kind === "pendingRelationExists"
				? !exists
				: exists;
		}
		case "attestationMissing":
		case "attestationLinkExists":
			throw hostGraphOwnsAttestations();
	}
}

/**
 * Applies a Reading patch's Knowledge Changes to its entry in one Dumdict
 * call, so the Knowledge is parsed once going in and once coming out. An
 * Attestation op throws, after the changes before it apply as they would one
 * by one.
 */
export function applyPatchOps<L extends SupportedTargetLanguage>(
	entry: LanguageReadingEntry<L>,
	ops: Extract<PlannedChange<L>, { type: "patchReading" }>["ops"],
): LanguageReadingEntry<L> {
	const attestationAt = ops.findIndex(
		(operation) => operation.kind !== "applyKnowledgeChange",
	);
	const applied = applyDumdictKnowledgeChanges(
		entry,
		ops
			.slice(0, attestationAt === -1 ? undefined : attestationAt)
			.flatMap((operation) =>
				operation.kind === "applyKnowledgeChange"
					? [operation.envelope]
					: [],
			),
	);
	if (attestationAt !== -1) throw hostGraphOwnsAttestations();
	return applied;
}

export async function advancePreflightState<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	change: PlannedChange<L>,
	shadow: PreflightState<L>,
): Promise<void> {
	switch (change.type) {
		case "createLemma":
			if (change.record.paradigm !== undefined) throw storesNoParadigms();
			shadow.lemmas.set(lemmaIdentityKey(change.record.lemma), true);
			return;
		case "setLemmaParadigm":
			throw storesNoParadigms();
		case "deleteReading":
		case "deleteOwnedSurface":
		case "deleteLemma":
			throw hostGraphOwnsRemovals();
		case "createReading": {
			assertNoAttestations(change.entry.attestationLinks);
			const entry = await withAuthoredArticleKnowledge(ctx, change.entry);
			const key = readingIdentityKey(entry.reading);
			shadow.createdEntries.set(change, entry);
			shadow.readings.set(key, true);
			shadow.readingEntries.set(key, structuredClone(entry));
			return;
		}
		case "createOwnedSurface":
			assertNoAttestations(change.entry.attestations);
			shadow.surfaces.set(change.entry.id, true);
			return;
		case "createPendingSemanticRelation":
			shadow.pendingRelations.set(pendingLocatorKey(change.record), true);
			return;
		case "deletePendingSemanticRelation":
			shadow.pendingRelations.set(
				pendingLocatorKey(change.record),
				false,
			);
			return;
		case "patchReading": {
			if (change.ops.length > MAX_PATCH_OPS) {
				throw new Error(
					`A Reading patch supports at most ${MAX_PATCH_OPS} operations.`,
				);
			}
			const entry = await preflightReadingEntry(
				ctx,
				change.reading,
				shadow,
			);
			if (!entry) throw divergedFromPreflight();
			const patched = applyPatchOps(entry, change.ops);
			shadow.patchedEntries.set(change, { from: entry, to: patched });
			shadow.readingEntries.set(
				readingIdentityKey(change.reading),
				patched,
			);
			return;
		}
	}
}
