import { canonicalJson } from "common-utils";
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
import type { MutationCtx } from "../_generated/server";
import { withAuthoredArticleKnowledge } from "./authoredKnowledge";
import {
	findLemma,
	findPending,
	findReading,
	MAX_PATCH_OPS,
	ownedSurfaceExists,
	pendingLocatorKey,
	readingEntryExists,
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

export type PreflightState<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
> = {
	lemmas: Map<string, boolean>;
	readings: Map<string, boolean>;
	readingEntries: Map<string, LanguageReadingEntry<L> | null>;
	surfaces: Map<string, boolean>;
	pendingRelations: Map<string, boolean>;
	/** Each Reading patch's entry before and after the preflight applied it. */
	patchedEntries: Map<PlannedChange<L>, PatchedEntry<L>>;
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
		patchedEntries: new Map(),
	};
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
	const stored = await findReading(ctx, reading);
	const entry = stored ? storedReadingEntry<L>(stored) : null;
	shadow.readingEntries.set(key, entry);
	shadow.readings.set(key, entry !== null);
	return entry;
}

async function cachedPresence(
	cache: Map<string, boolean>,
	key: string,
	load: () => Promise<unknown>,
): Promise<boolean> {
	const cached = cache.get(key);
	if (cached !== undefined) return cached;
	const exists = Boolean(await load());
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
			const exists = await cachedPresence(
				shadow.lemmas,
				lemmaIdentityKey(precondition.lemma),
				() => findLemma(ctx, precondition.lemma),
			);
			return precondition.kind === "lemmaExists" ? !exists : exists;
		}
		case "readingExists":
		case "readingMissing": {
			const exists = await cachedPresence(
				shadow.readings,
				readingIdentityKey(precondition.reading),
				() => readingEntryExists(ctx, precondition.reading),
			);
			return precondition.kind === "readingExists" ? !exists : exists;
		}
		case "surfaceExists":
		case "surfaceMissing": {
			const { surfaceId } = precondition;
			const exists = await cachedPresence(
				shadow.surfaces,
				surfaceId,
				() => ownedSurfaceExists(ctx, surfaceId),
			);
			return precondition.kind === "surfaceExists" ? !exists : exists;
		}
		case "pendingRelationExists":
		case "pendingRelationMissing": {
			const exists = await cachedPresence(
				shadow.pendingRelations,
				pendingLocatorKey(precondition.record),
				() => findPending(ctx, precondition.record),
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
function applyPatchOps<L extends SupportedTargetLanguage>(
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

/**
 * The entry a Reading patch writes. When the stored entry is the one the
 * preflight patched, the preflight's result is it: the same changes applied
 * to the same entry, already parsed by Dumrel on the way out. Otherwise the
 * patch applies again to what is stored.
 */
export function patchedEntry<L extends SupportedTargetLanguage>(
	stored: LanguageReadingEntry<L>,
	change: Extract<PlannedChange<L>, { type: "patchReading" }>,
	preflighted: PatchedEntry<L> | undefined,
): LanguageReadingEntry<L> {
	return preflighted &&
		canonicalJson(preflighted.from) === canonicalJson(stored)
		? preflighted.to
		: applyPatchOps(stored, change.ops);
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
