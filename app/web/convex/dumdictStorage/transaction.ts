import {
	impliedChangePreconditions,
	makeSurfaceId,
	ParsingError,
	parseAsPlannedChangeOp,
} from "dumdict/planning";
import {
	emojiDescriptionOf,
	foldedCanonicalForm,
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../server/linguisticIdentity";
import { parseUnitAs } from "../../server/operationalParsing";
import {
	SCROLL_TARGET_LANGUAGE,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import type { MutationCtx } from "../_generated/server";
import {
	type AuthoredGrammaticalComponent,
	convexAuthoredCatalogPort,
} from "../model/authoredCatalog";
import { moveLinksToStoredLemma } from "../model/pendingLinks";
import type { AnyRecord } from "../model/readingKnowledge";
import {
	attachPendingShadowReference,
	ensureAccumulatedKnowledgeStatus,
	pendingShadowDescriptor,
	replaceAccumulatedKnowledge,
} from "../model/shadows";
import {
	completeAuthoredComponentKnowledge,
	withAuthoredArticleKnowledge,
} from "./authoredKnowledge";
import {
	advancePreflightState,
	createPreflightState,
	divergedFromPreflight,
	hostGraphOwnsRemovals,
	type LanguageReadingEntry,
	type PlannedChange,
	type PreflightState,
	patchedEntry,
	preconditionFails,
	storesNoParadigms,
} from "./preflight";
import {
	knowledgeRelationEdits,
	relationEdgeEdit,
	syncRelationEdges,
} from "./relationEdges";
import {
	DICTIONARY_REVISION,
	findCanonicalLemma,
	findCanonicalReading,
	findCanonicalSurface,
	findLemma,
	findPending,
	findReading,
	MAX_PLANNED_CHANGES,
	ownedSurfaceExists,
	pendingLocatorKey,
	readingEntryExists,
	storedReadingEntry,
	withoutSemanticRelationTargets,
} from "./storage";

/**
 * Parses one planned change at the write boundary. The Convex schema stores
 * Dumdict payloads as `v.any()`, so this is where they become typed; every
 * step after it reads the typed union.
 */
function parsePlannedChange<L extends SupportedTargetLanguage>(
	value: unknown,
	language: L,
): PlannedChange<L> {
	const parsed = parseAsPlannedChangeOp(value, language);
	if (parsed instanceof ParsingError) throw parsed;
	return parsed;
}

/** The Reading Entry row's record: content, with relation targets kept as edges. */
function readingEntryRecord<L extends SupportedTargetLanguage>(
	entry: LanguageReadingEntry<L>,
): AnyRecord {
	const {
		reading: _reading,
		attestationLinks: _attestationLinks,
		knowledge,
		...content
	} = entry;
	const base = withoutSemanticRelationTargets(knowledge);
	return base === undefined ? content : { ...content, knowledge: base };
}

async function applyCreateLemma<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	change: Extract<PlannedChange<L>, { type: "createLemma" }>,
): Promise<void> {
	const { lemma } = change.record;
	const canonical = await findCanonicalLemma(ctx, lemma);
	if (canonical) {
		const existing = await ctx.db
			.query("dictionaryLemmas")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", canonical._id))
			.unique();
		if (existing) throw divergedFromPreflight();
	}
	const lemmaId =
		canonical?._id ??
		(await ctx.db.insert("lemmas", {
			lemmaKey: lemmaIdentityKey(lemma),
			language: lemma.language,
			family: lemma.family,
			kind: lemma.kind,
			canonicalForm: lemma.canonicalForm,
			foldedCanonicalForm: foldedCanonicalForm(lemma),
			coreFeatures: lemma.coreFeatures,
		}));
	await ctx.db.insert("dictionaryLemmas", { lemmaId });
	await moveLinksToStoredLemma(ctx, lemma);
}

type ApplyPlanOptions<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
> = {
	readonly language?: L;
	readonly inspectRequestId?: string;
};

async function applyCreateReading<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	change: Extract<PlannedChange<L>, { type: "createReading" }>,
	language: L,
	options?: ApplyPlanOptions<L>,
): Promise<void> {
	const entry = await withAuthoredArticleKnowledge(ctx, change.entry);
	// Stored and compared as Dumling parses it (ADR 0031).
	const reading = parseUnitAs(entry.reading, "Reading", language);
	const emojiDescription = emojiDescriptionOf(reading);
	const [storedLemma, canonical] = await Promise.all([
		findLemma(ctx, reading.lemma),
		findCanonicalReading(ctx, reading),
	]);
	if (!storedLemma) throw divergedFromPreflight();
	if (canonical) {
		const existingEntry = await ctx.db
			.query("readingEntries")
			.withIndex("by_reading_id", (q) => q.eq("readingId", canonical._id))
			.unique();
		if (
			existingEntry &&
			(canonical.lemmaId === storedLemma.canonical._id ||
				(await ctx.db.get(canonical.lemmaId)))
		) {
			throw divergedFromPreflight();
		}
		if (
			canonical.lemmaId !== storedLemma.canonical._id ||
			canonical.emojiDescription !== emojiDescription
		) {
			throw new Error(
				"Canonical Reading does not match its dictionary proposal.",
			);
		}
	}
	const readingKey = readingIdentityKey(reading);
	const readingId =
		canonical?._id ??
		(await ctx.db.insert("readings", {
			readingKey,
			lemmaId: storedLemma.canonical._id,
			...(emojiDescription === undefined ? {} : { emojiDescription }),
		}));
	await ctx.db.insert("readingEntries", {
		readingId,
		record: readingEntryRecord(entry),
	});
	const source = { readingId, lemmaId: storedLemma.canonical._id };
	for (const edit of knowledgeRelationEdits(entry.knowledge))
		await syncRelationEdges(ctx, source, edit);
	const baseKnowledge = withoutSemanticRelationTargets(entry.knowledge);
	if (baseKnowledge !== undefined) {
		await replaceAccumulatedKnowledge(
			ctx,
			readingKey,
			baseKnowledge,
			options,
		);
	} else if (entry.knowledge !== undefined) {
		await ensureAccumulatedKnowledgeStatus(ctx, readingKey);
	}
}

async function applyCreateOwnedSurface<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	change: Extract<PlannedChange<L>, { type: "createOwnedSurface" }>,
	language: L,
	options?: ApplyPlanOptions<L>,
): Promise<void> {
	const { entry } = change;
	const [storedLemma, canonical] = await Promise.all([
		findLemma(ctx, entry.ownerLemma),
		findCanonicalSurface(ctx, entry.id),
	]);
	if (!storedLemma) throw divergedFromPreflight();
	if (canonical) {
		const existingOwned = await ctx.db
			.query("ownedSurfaces")
			.withIndex("by_surface_id", (q) => q.eq("surfaceId", canonical._id))
			.unique();
		if (
			existingOwned &&
			(canonical.lemmaId === storedLemma.canonical._id ||
				(await ctx.db.get(canonical.lemmaId)))
		) {
			throw divergedFromPreflight();
		}
	}
	const surface = parseUnitAs(entry.surface, "Surface", language);
	if (entry.id !== makeSurfaceId(surface.language, surface))
		throw new Error("Surface Entry key does not match its current value");
	const reference =
		await convexAuthoredCatalogPort(ctx).deriveGrammaticalComponent(
			surface,
		);
	if (reference)
		await materializeGrammaticalComponent(ctx, reference, options);
	if (canonical && canonical.lemmaId !== storedLemma.canonical._id) {
		throw new Error(
			"Canonical Surface does not match its dictionary proposal.",
		);
	}
	const surfaceId =
		canonical?._id ??
		(await ctx.db.insert("surfaces", {
			surfaceKey: entry.id,
			lemmaId: storedLemma.canonical._id,
			language: surface.language,
			normalizedSurface: surface.normalizedSurface,
			spelling: surface.spelling,
			surfaceFeatures: surface.surfaceFeatures,
			...("inflectionalFeatures" in surface &&
			surface.inflectionalFeatures !== undefined
				? { inflectionalFeatures: surface.inflectionalFeatures }
				: {}),
		}));
	const {
		id: _id,
		ownerLemma: _ownerLemma,
		surface: _surface,
		attestations: _attestations,
		...record
	} = entry;
	await ctx.db.insert("ownedSurfaces", { surfaceId, record });
}

async function applyPatchReading<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	change: Extract<PlannedChange<L>, { type: "patchReading" }>,
	preflight?: PreflightState<L>,
	options?: ApplyPlanOptions<L>,
): Promise<void> {
	const stored = await findReading(ctx, change.reading);
	if (!stored) throw divergedFromPreflight();
	const source = { readingId: stored._id, lemmaId: stored.lemmaId };
	const knowledgeChanges = change.ops.flatMap((operation) =>
		operation.kind === "applyKnowledgeChange"
			? [operation.envelope.change]
			: [],
	);
	for (const knowledgeChange of knowledgeChanges)
		if (knowledgeChange.aspect === "semanticRelations")
			await syncRelationEdges(
				ctx,
				source,
				relationEdgeEdit(knowledgeChange),
			);
	const entry = patchedEntry(
		storedReadingEntry<L>(stored),
		change,
		preflight?.patchedEntries.get(change),
	);
	await ctx.db.patch(stored.entryId, {
		record: readingEntryRecord(entry),
	});
	const baseKnowledge = withoutSemanticRelationTargets(entry.knowledge);
	if (baseKnowledge !== undefined) {
		await replaceAccumulatedKnowledge(
			ctx,
			stored.readingKey,
			baseKnowledge,
			options,
		);
	} else if (
		knowledgeChanges.some(
			(knowledgeChange) => knowledgeChange.aspect !== "semanticRelations",
		)
	) {
		const replaced = await replaceAccumulatedKnowledge(
			ctx,
			stored.readingKey,
			undefined,
			options,
		);
		if (!replaced) {
			await ensureAccumulatedKnowledgeStatus(ctx, stored.readingKey);
		}
	} else if (knowledgeChanges.length > 0) {
		await ensureAccumulatedKnowledgeStatus(ctx, stored.readingKey);
	}
}

async function applyCreatePendingSemanticRelation<
	L extends SupportedTargetLanguage,
>(
	ctx: MutationCtx,
	change: Extract<
		PlannedChange<L>,
		{ type: "createPendingSemanticRelation" }
	>,
): Promise<void> {
	const { record } = change;
	const [existingPending, hasSourceReading] = await Promise.all([
		findPending(ctx, record),
		readingEntryExists(ctx, record.sourceReading),
	]);
	if (existingPending || !hasSourceReading) throw divergedFromPreflight();
	const shadowId = await attachPendingShadowReference(ctx, record);
	await ctx.db.insert("pendingSemanticRelations", {
		locatorKey: pendingLocatorKey(record),
		sourceReadingKey: record.locator.sourceReadingKey,
		targetFoldedCanonicalForm: foldedCanonicalForm(
			pendingShadowDescriptor(record),
		),
		shadowId,
		record,
	});
	await ensureAccumulatedKnowledgeStatus(
		ctx,
		record.locator.sourceReadingKey,
	);
}

async function applyDeletePendingSemanticRelation<
	L extends SupportedTargetLanguage,
>(
	ctx: MutationCtx,
	change: Extract<
		PlannedChange<L>,
		{ type: "deletePendingSemanticRelation" }
	>,
): Promise<void> {
	const stored = await findPending(ctx, change.record);
	if (!stored) throw divergedFromPreflight();
	await ctx.db.delete(stored._id);
}

async function applyChange<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	change: PlannedChange<L>,
	language: L,
	preflight?: PreflightState<L>,
	options?: ApplyPlanOptions<L>,
): Promise<void> {
	switch (change.type) {
		case "createLemma":
			return applyCreateLemma(ctx, change);
		case "createReading":
			return applyCreateReading(ctx, change, language, options);
		case "createOwnedSurface":
			return applyCreateOwnedSurface(ctx, change, language, options);
		case "patchReading":
			return applyPatchReading(ctx, change, preflight, options);
		case "createPendingSemanticRelation":
			return applyCreatePendingSemanticRelation(ctx, change);
		case "deletePendingSemanticRelation":
			return applyDeletePendingSemanticRelation(ctx, change);
		case "setLemmaParadigm":
			throw storesNoParadigms();
		case "deleteReading":
		case "deleteOwnedSurface":
		case "deleteLemma":
			throw hostGraphOwnsRemovals();
	}
}

async function applyDumdictPlanInLanguage<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	args: { readonly changes: readonly unknown[] },
	language: L,
	options?: { readonly inspectRequestId?: string },
) {
	if (args.changes.length > MAX_PLANNED_CHANGES) {
		throw new Error(
			`A commit supports at most ${MAX_PLANNED_CHANGES} planned changes.`,
		);
	}
	const changes = args.changes.map((value) =>
		parsePlannedChange(value, language),
	);
	const shadow = createPreflightState<L>();
	for (const change of changes) {
		for (const precondition of [
			...change.preconditions,
			...impliedChangePreconditions(change),
		]) {
			if (await preconditionFails(ctx, precondition, shadow)) {
				return {
					status: "conflict" as const,
					code: "semanticPreconditionFailed" as const,
				};
			}
		}
		await advancePreflightState(ctx, change, shadow);
	}
	for (const change of changes)
		await applyChange(ctx, change, language, shadow, options);

	return { status: "committed" as const, nextRevision: DICTIONARY_REVISION };
}

/**
 * Applies one Dumdict plan inside the caller's transaction. Each change is
 * parsed once, then a preflight checks its stated and implied preconditions
 * against the transaction's reads and the changes before it, so a conflict
 * returns before any write and the writes that follow cannot fail on state.
 */
export function applyDumdictPlanInTransaction(
	ctx: MutationCtx,
	args: { readonly changes: readonly unknown[] },
	options?: {
		readonly inspectRequestId?: string;
		readonly language?: undefined;
	},
): ReturnType<typeof applyDumdictPlanInLanguage<typeof SCROLL_TARGET_LANGUAGE>>;
export function applyDumdictPlanInTransaction<
	L extends SupportedTargetLanguage,
>(
	ctx: MutationCtx,
	args: { readonly changes: readonly unknown[] },
	options: { readonly language: L; readonly inspectRequestId?: string },
): ReturnType<typeof applyDumdictPlanInLanguage<L>>;
export function applyDumdictPlanInTransaction(
	ctx: MutationCtx,
	args: { readonly changes: readonly unknown[] },
	options?: ApplyPlanOptions,
) {
	return applyDumdictPlanInLanguage(
		ctx,
		args,
		options?.language ?? SCROLL_TARGET_LANGUAGE,
		options,
	);
}

/** Materializes the grammatical component without creating another occurrence. */
export async function materializeGrammaticalComponent(
	ctx: MutationCtx,
	reference: AuthoredGrammaticalComponent,
	options?: ApplyPlanOptions,
) {
	const { reading, surface } = reference;
	const language = surface.language;
	const note = { notes: "", attestedTranslations: [] };
	if (!(await findLemma(ctx, reading.lemma)))
		await applyChange(
			ctx,
			{
				type: "createLemma",
				record: { lemma: reading.lemma },
				preconditions: [],
			},
			language,
		);
	if (!(await readingEntryExists(ctx, reading)))
		await applyChange(
			ctx,
			{
				type: "createReading",
				entry: { reading, ...note, attestationLinks: [] },
				preconditions: [],
			},
			language,
			undefined,
			options,
		);
	await completeAuthoredComponentKnowledge(ctx, reading, options);
	const id = makeSurfaceId(language, surface);
	if (!(await ownedSurfaceExists(ctx, id)))
		await applyChange(
			ctx,
			{
				type: "createOwnedSurface",
				entry: {
					id,
					ownerLemma: surface.lemma,
					surface,
					...note,
					attestations: [],
				},
				preconditions: [],
			},
			language,
		);
}
