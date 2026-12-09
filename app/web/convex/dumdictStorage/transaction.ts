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
import type { Doc } from "../_generated/dataModel";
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
	applyPatchOps,
	assertAdoptableCanonicalReading,
	assertAdoptableCanonicalSurface,
	createPreflightState,
	divergedFromPreflight,
	hostGraphOwnsRemovals,
	type LanguageReadingEntry,
	type PlannedChange,
	type PreflightState,
	preconditionFails,
	resolveStoredLemmaForApply,
	storesNoParadigms,
} from "./preflight";
import {
	knowledgeRelationEdits,
	relationEdgeEdit,
	syncRelationEdges,
} from "./relationEdges";
import {
	DICTIONARY_REVISION,
	findCanonicalLemmaByKey,
	findCanonicalReadingByKey,
	findCanonicalSurface,
	findLemmaByKey,
	findPendingByLocatorKey,
	findReading,
	MAX_PLANNED_CHANGES,
	ownedSurfaceExists,
	pendingLocatorKey,
	readingEntryExistsByKey,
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
	preflight?: PreflightState<L>,
): Promise<readonly string[]> {
	const { lemma } = change.record;
	const lemmaKey = lemmaIdentityKey(lemma);
	const cached = preflight?.lemmaDocs.get(lemmaKey);
	let canonical: Doc<"lemmas"> | null;
	if (cached !== undefined) {
		if (cached.dictionary) throw divergedFromPreflight();
		canonical = cached.canonical;
	} else {
		canonical = await findCanonicalLemmaByKey(ctx, lemmaKey);
		if (canonical) {
			const { _id } = canonical;
			const existing = await ctx.db
				.query("dictionaryLemmas")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", _id))
				.unique();
			if (existing) throw divergedFromPreflight();
		}
	}
	if (!canonical) {
		const fields = {
			lemmaKey,
			language: lemma.language,
			family: lemma.family,
			kind: lemma.kind,
			canonicalForm: lemma.canonicalForm,
			foldedCanonicalForm: foldedCanonicalForm(lemma),
			coreFeatures: lemma.coreFeatures,
		};
		canonical = {
			_id: await ctx.db.insert("lemmas", fields),
			_creationTime: 0,
			...fields,
		};
	}
	const dictionaryId = await ctx.db.insert("dictionaryLemmas", {
		lemmaId: canonical._id,
	});
	preflight?.lemmaDocs.set(lemmaKey, {
		canonical,
		dictionary: {
			_id: dictionaryId,
			_creationTime: 0,
			lemmaId: canonical._id,
		},
	});
	const movedOwners = await moveLinksToStoredLemma(ctx, lemma);
	if (preflight) {
		for (const ownerKey of movedOwners) {
			preflight.mutatedReadingKeys.add(ownerKey);
			preflight.readingDocs.delete(ownerKey);
		}
	}
	return [...movedOwners];
}

type ApplyPlanOptions<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
> = {
	readonly language?: L;
	readonly inspectRequestId?: string;
	readonly deferAccumulatedKnowledgeForReadingKey?: string;
};

async function applyCreateReading<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	change: Extract<PlannedChange<L>, { type: "createReading" }>,
	language: L,
	preflight?: PreflightState<L>,
	options?: ApplyPlanOptions<L>,
): Promise<void> {
	const entry =
		preflight?.createdEntries.get(change) ??
		(await withAuthoredArticleKnowledge(ctx, change.entry));
	// Stored and compared as Dumling parses it (ADR 0031).
	const reading = parseUnitAs(entry.reading, "Reading", language);
	const emojiDescription = emojiDescriptionOf(reading);
	const lemmaKey = lemmaIdentityKey(reading.lemma);
	const readingKey = readingIdentityKey(reading);
	const cachedReading = preflight?.readingDocs.get(readingKey);

	const [storedLemma, canonicalReading] = await Promise.all([
		resolveStoredLemmaForApply(ctx, lemmaKey, preflight),
		cachedReading !== undefined
			? cachedReading.canonical
			: findCanonicalReadingByKey(ctx, readingKey),
	]);
	if (!storedLemma) throw divergedFromPreflight();
	const lemmaId = storedLemma.canonical._id;
	if (canonicalReading) {
		await assertAdoptableCanonicalReading(
			ctx,
			canonicalReading,
			lemmaId,
			emojiDescription,
			cachedReading,
		);
	}
	const readingDoc: Doc<"readings"> =
		canonicalReading ??
		(() => {
			const fields = {
				readingKey,
				lemmaId,
				...(emojiDescription === undefined ? {} : { emojiDescription }),
			};
			return {
				_id: "" as Doc<"readings">["_id"],
				_creationTime: 0,
				...fields,
			};
		})();
	if (!canonicalReading) {
		readingDoc._id = await ctx.db.insert("readings", {
			readingKey,
			lemmaId,
			...(emojiDescription === undefined ? {} : { emojiDescription }),
		});
	}
	const entryRecord = readingEntryRecord(entry);
	const entryId = await ctx.db.insert("readingEntries", {
		readingId: readingDoc._id,
		record: entryRecord,
	});
	preflight?.readingDocs.set(readingKey, {
		canonical: readingDoc,
		entry: {
			_id: entryId,
			_creationTime: 0,
			readingId: readingDoc._id,
			record: entryRecord,
		},
		lemma: storedLemma.canonical,
	});
	preflight?.createdReadingIds.set(readingKey, readingDoc._id);

	const source = { readingId: readingDoc._id, lemmaId };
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
	preflight?: PreflightState<L>,
	options?: ApplyPlanOptions<L>,
): Promise<void> {
	const { entry } = change;
	const lemmaKey = lemmaIdentityKey(entry.ownerLemma);
	const cachedSurface = preflight?.surfaceDocs.get(entry.id);

	const [storedLemma, canonical] = await Promise.all([
		resolveStoredLemmaForApply(ctx, lemmaKey, preflight),
		cachedSurface !== undefined
			? cachedSurface.canonical
			: findCanonicalSurface(ctx, entry.id),
	]);
	if (!storedLemma) throw divergedFromPreflight();
	const lemmaId = storedLemma.canonical._id;
	if (canonical) {
		await assertAdoptableCanonicalSurface(
			ctx,
			canonical,
			lemmaId,
			cachedSurface,
		);
	}
	const surface = parseUnitAs(entry.surface, "Surface", language);
	if (entry.id !== makeSurfaceId(surface.language, surface))
		throw new Error("Surface Entry key does not match its current value");
	const reference =
		await convexAuthoredCatalogPort(ctx).deriveGrammaticalComponent(
			surface,
		);
	if (reference) {
		const movedOwners = await materializeGrammaticalComponent(
			ctx,
			reference,
			options,
		);
		if (preflight) {
			const componentReadingKey = readingIdentityKey(reference.reading);
			preflight.lemmaDocs.delete(
				lemmaIdentityKey(reference.reading.lemma),
			);
			preflight.readingDocs.delete(componentReadingKey);
			preflight.mutatedReadingKeys.add(componentReadingKey);
			preflight.surfaceDocs.delete(
				makeSurfaceId(reference.surface.language, reference.surface),
			);
			for (const ownerKey of movedOwners) {
				preflight.mutatedReadingKeys.add(ownerKey);
				preflight.readingDocs.delete(ownerKey);
			}
		}
	}
	if (canonical && canonical.lemmaId !== lemmaId) {
		throw new Error(
			"Canonical Surface does not match its dictionary proposal.",
		);
	}
	let surfaceDoc = canonical;
	if (!surfaceDoc) {
		const fields = {
			surfaceKey: entry.id,
			lemmaId,
			language: surface.language,
			normalizedSurface: surface.normalizedSurface,
			spelling: surface.spelling,
			surfaceFeatures: surface.surfaceFeatures,
			...("inflectionalFeatures" in surface &&
			surface.inflectionalFeatures !== undefined
				? { inflectionalFeatures: surface.inflectionalFeatures }
				: {}),
		};
		surfaceDoc = {
			_id: await ctx.db.insert("surfaces", fields),
			_creationTime: 0,
			...fields,
		};
	}
	const {
		id: _id,
		ownerLemma: _ownerLemma,
		surface: _surface,
		attestations: _attestations,
		...record
	} = entry;
	const ownedId = await ctx.db.insert("ownedSurfaces", {
		surfaceId: surfaceDoc._id,
		record,
	});
	preflight?.surfaceDocs.set(entry.id, {
		canonical: surfaceDoc,
		owned: {
			_id: ownedId,
			_creationTime: 0,
			surfaceId: surfaceDoc._id,
			record,
		},
		lemma: storedLemma.canonical,
	});
}

async function applyPatchReading<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	change: Extract<PlannedChange<L>, { type: "patchReading" }>,
	preflight?: PreflightState<L>,
	options?: ApplyPlanOptions<L>,
): Promise<void> {
	const readingKey = readingIdentityKey(change.reading);
	const preflighted =
		preflight && !preflight.mutatedReadingKeys.has(readingKey)
			? preflight.patchedEntries.get(change)
			: undefined;
	const cached = preflight?.readingDocs.get(readingKey);

	let readingId: Doc<"readings">["_id"];
	let lemmaId: Doc<"lemmas">["_id"];
	let entryId: Doc<"readingEntries">["_id"];
	let storedReadingKey: string;
	let entry: LanguageReadingEntry<L>;

	if (preflighted && cached?.canonical && cached.entry && cached.lemma) {
		readingId = cached.canonical._id;
		lemmaId = cached.canonical.lemmaId;
		entryId = cached.entry._id;
		storedReadingKey = cached.canonical.readingKey;
		entry = preflighted.to;
	} else {
		const stored = await findReading(ctx, change.reading);
		if (!stored) throw divergedFromPreflight();
		readingId = stored._id;
		lemmaId = stored.lemmaId;
		entryId = stored.entryId;
		storedReadingKey = stored.readingKey;
		entry = applyPatchOps(storedReadingEntry<L>(stored), change.ops);
	}

	const source = { readingId, lemmaId };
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
	const entryRecord = readingEntryRecord(entry);
	await ctx.db.patch(entryId, { record: entryRecord });
	if (storedReadingKey !== options?.deferAccumulatedKnowledgeForReadingKey) {
		const baseKnowledge = withoutSemanticRelationTargets(entry.knowledge);
		if (baseKnowledge !== undefined) {
			await replaceAccumulatedKnowledge(
				ctx,
				storedReadingKey,
				baseKnowledge,
				options,
			);
		} else if (
			knowledgeChanges.some(
				(knowledgeChange) =>
					knowledgeChange.aspect !== "semanticRelations",
			)
		) {
			const replaced = await replaceAccumulatedKnowledge(
				ctx,
				storedReadingKey,
				undefined,
				options,
			);
			if (!replaced) {
				await ensureAccumulatedKnowledgeStatus(ctx, storedReadingKey);
			}
		} else if (knowledgeChanges.length > 0) {
			await ensureAccumulatedKnowledgeStatus(ctx, storedReadingKey);
		}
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
	preflight?: PreflightState<L>,
	options?: ApplyPlanOptions<L>,
): Promise<void> {
	const { record } = change;
	const locatorKey = pendingLocatorKey(record);
	const sourceReadingKey = record.locator.sourceReadingKey;
	const hasCachedPending = preflight?.pendingDocs.has(locatorKey) ?? false;
	const cachedSource = preflight?.readingDocs.get(sourceReadingKey);

	const [existingPending, hasSourceReading] = await Promise.all([
		hasCachedPending
			? Promise.resolve(preflight?.pendingDocs.get(locatorKey) ?? null)
			: findPendingByLocatorKey(ctx, locatorKey),
		cachedSource !== undefined
			? Promise.resolve(Boolean(cachedSource.entry && cachedSource.lemma))
			: readingEntryExistsByKey(ctx, sourceReadingKey),
	]);
	if (existingPending || !hasSourceReading) throw divergedFromPreflight();
	const shadowId = await attachPendingShadowReference(ctx, record);
	const fields = {
		locatorKey,
		sourceReadingKey,
		targetFoldedCanonicalForm: foldedCanonicalForm(
			pendingShadowDescriptor(record),
		),
		shadowId,
		record,
	};
	const pendingId = await ctx.db.insert("pendingSemanticRelations", fields);
	preflight?.pendingDocs.set(locatorKey, {
		_id: pendingId,
		_creationTime: 0,
		...fields,
	});
	if (sourceReadingKey !== options?.deferAccumulatedKnowledgeForReadingKey) {
		await ensureAccumulatedKnowledgeStatus(ctx, sourceReadingKey);
	}
}

async function applyDeletePendingSemanticRelation<
	L extends SupportedTargetLanguage,
>(
	ctx: MutationCtx,
	change: Extract<
		PlannedChange<L>,
		{ type: "deletePendingSemanticRelation" }
	>,
	preflight?: PreflightState<L>,
): Promise<void> {
	const locatorKey = pendingLocatorKey(change.record);
	const stored = preflight?.pendingDocs.has(locatorKey)
		? (preflight.pendingDocs.get(locatorKey) ?? null)
		: await findPendingByLocatorKey(ctx, locatorKey);
	if (!stored) throw divergedFromPreflight();
	await ctx.db.delete(stored._id);
	preflight?.pendingDocs.set(locatorKey, null);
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
			await applyCreateLemma(ctx, change, preflight);
			return;
		case "createReading":
			return applyCreateReading(
				ctx,
				change,
				language,
				preflight,
				options,
			);
		case "createOwnedSurface":
			return applyCreateOwnedSurface(
				ctx,
				change,
				language,
				preflight,
				options,
			);
		case "patchReading":
			return applyPatchReading(ctx, change, preflight, options);
		case "createPendingSemanticRelation":
			return applyCreatePendingSemanticRelation(
				ctx,
				change,
				preflight,
				options,
			);
		case "deletePendingSemanticRelation":
			return applyDeletePendingSemanticRelation(ctx, change, preflight);
		case "setLemmaParadigm":
			throw storesNoParadigms();
		case "deleteReading":
		case "deleteOwnedSurface":
		case "deleteLemma":
			throw hostGraphOwnsRemovals();
	}
}

export async function applyParsedDumdictPlanInLanguage<
	L extends SupportedTargetLanguage,
>(
	ctx: MutationCtx,
	changes: readonly PlannedChange<L>[],
	language: L,
	options?: {
		readonly inspectRequestId?: string;
		readonly deferAccumulatedKnowledgeForReadingKey?: string;
	},
) {
	if (changes.length > MAX_PLANNED_CHANGES) {
		throw new Error(
			`A commit supports at most ${MAX_PLANNED_CHANGES} planned changes.`,
		);
	}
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

	return {
		status: "committed" as const,
		nextRevision: DICTIONARY_REVISION,
		createdReadingIds: shadow.createdReadingIds,
	};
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
	const result = await applyParsedDumdictPlanInLanguage(
		ctx,
		changes,
		language,
		options,
	);
	return result.status === "committed"
		? { status: "committed" as const, nextRevision: result.nextRevision }
		: result;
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
): Promise<readonly string[]> {
	const { reading, surface } = reference;
	const language = surface.language;
	const note = { notes: "", attestedTranslations: [] };
	const movedOwners = !(await findLemmaByKey(
		ctx,
		lemmaIdentityKey(reading.lemma),
	))
		? await applyCreateLemma(ctx, {
				type: "createLemma",
				record: { lemma: reading.lemma },
				preconditions: [],
			})
		: [];
	if (!(await readingEntryExistsByKey(ctx, readingIdentityKey(reading))))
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
	return [...movedOwners];
}
