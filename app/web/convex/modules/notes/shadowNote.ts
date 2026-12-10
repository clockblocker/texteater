import { v } from "convex/values";
import type * as Dumrel from "dumrel/types";
import type { ReflexiveSlot } from "../../../shared/reflexive-slot";

import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
	parsePendingShadowDescriptor,
	parseStoredShadowDescriptor,
	parseStructuralShadowReferences,
	shadowIsCompatible,
	structuralShadowLocatorKey,
	warnMalformedStoredRow,
} from "../../model/shadows";
import {
	type StructuralShadowAspect,
	semanticRelationValidator,
	structuralShadowAspectValidator,
} from "../../model/validators";
import {
	formationsValidator,
	loadFormations,
	MAX_FORMATION_REFERENCES,
} from "./breakdown";
import { featureProjectionValidator } from "./featurePresentation";
import { extractOneLineGloss } from "./knowledgeGloss";
import {
	collatorFor,
	createReadingOwnerLoader,
	encodePhasedCursor,
	parsePhasedCursor,
} from "./noteHelpers";
import {
	loadShadowInspection,
	projectPendingRelations,
} from "./pendingRelations";
import {
	reflexiveSlotValidator,
	storedReflexiveSlot,
} from "./readingReflexive";
import {
	isUnitReadingFamily,
	unitReadingEmojiDescription,
} from "./unitReadingFamilies";

const SHADOW_REFERENCE_PAGE_SIZE = 50;

export const unitShadowProjectionValidator = v.object({
	language: v.string(),
	canonicalForm: v.string(),
	family: v.string(),
	kind: v.string(),
});

/** One page of the Readings that refer to a Shadow, loaded apart from the Note body. */
export const shadowReferencePageValidator = v.object({
	page: v.array(
		v.object({
			reading: v.object({
				readingId: v.id("readings"),
				canonicalForm: v.string(),
				emojiDescription: v.string(),
				/** Concise 1-line translation gloss for learner scanning (ADR 0059). */
				gloss: v.optional(v.string()),
				/** The Reading's Reflexive Slot, for its Citation (ADR 0052). */
				reflexive: reflexiveSlotValidator,
				target: v.object({
					kind: v.literal("Reading"),
					readingId: v.id("readings"),
				}),
			}),
			pendingRelations: v.array(
				v.object({
					locatorKey: v.string(),
					relation: semanticRelationValidator,
					displayFormHint: v.optional(v.string()),
					senseGlossHint: v.optional(v.string()),
				}),
			),
			structuralReferences: v.array(
				v.object({
					aspect: structuralShadowAspectValidator,
					path: v.string(),
				}),
			),
		}),
	),
	continueCursor: v.string(),
	isDone: v.boolean(),
});

export const shadowNoteValidator = v.object({
	kind: v.literal("Shadow"),
	target: v.object({
		kind: v.literal("Shadow"),
		shadowId: v.id("shadows"),
	}),
	descriptor: unitShadowProjectionValidator,
	/** Enriched display form / sense hint from pending references (ADR 0059). */
	displayFormHint: v.optional(v.string()),
	senseGlossHint: v.optional(v.string()),
	inspection: v.object({
		candidates: v.array(
			v.object({
				lemmaId: v.id("lemmas"),
				canonicalForm: v.string(),
				family: v.string(),
				kind: v.string(),
				gender: v.optional(v.string()),
				gloss: v.optional(v.string()),
				emojiDescription: v.optional(v.string()),
				readingCount: v.optional(v.number()),
				directReadingId: v.optional(v.id("readings")),
				coreFeatures: v.array(featureProjectionValidator),
				target: v.object({
					kind: v.literal("Lemma"),
					lemmaId: v.id("lemmas"),
				}),
			}),
		),
	}),
	references: shadowReferencePageValidator,
	/** The stored words built on this pending base (ADR 0050). */
	formations: formationsValidator,
});

type ShadowReferenceCursor = {
	readonly kind: "pending" | "structural";
	readonly cursor: string | null;
};

const SHADOW_REFERENCE_KINDS = ["pending", "structural"] as const;

function parseShadowReferenceCursor(value?: string): ShadowReferenceCursor {
	const parsed = parsePhasedCursor(value, {
		phaseField: "kind",
		phases: SHADOW_REFERENCE_KINDS,
		defaultPhase: "pending",
		errorMessage: "Invalid Shadow reference cursor.",
	});
	return { kind: parsed.phase, cursor: parsed.cursor };
}

function shadowReferenceCursor(value: ShadowReferenceCursor): string {
	return encodePhasedCursor(value);
}

async function loadCompatibleShadow(ctx: QueryCtx, shadowIdValue: string) {
	const shadowId = ctx.db.normalizeId("shadows", shadowIdValue);
	if (!shadowId) return null;
	const shadow = await ctx.db.get(shadowId);
	if (!shadow) return null;
	const parsed = parseStoredShadowDescriptor(shadow);
	if (!parsed.ok) {
		warnMalformedStoredRow("shadows", shadow._id, parsed.error);
		return null;
	}
	const descriptor = parsed.value;
	return shadowIsCompatible(shadow, descriptor)
		? { shadow, descriptor }
		: null;
}

/** The Shadow Note body with the first page of its references. */
export async function loadShadowNote(ctx: QueryCtx, shadowIdValue: string) {
	const compatible = await loadCompatibleShadow(ctx, shadowIdValue);
	if (!compatible) return null;
	const { shadow, descriptor } = compatible;
	const ownerLoader = createReadingOwnerLoader(ctx);
	const inspectionPromise = loadShadowInspection(ctx, descriptor);
	const firstPending = await ctx.db
		.query("pendingSemanticRelations")
		.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadow._id))
		.take(1);

	let rows: ShadowReferenceRows;
	let preloadedStructural:
		| readonly Doc<"structuralShadowReferences">[]
		| undefined;

	if (firstPending.length === 0) {
		const result = await ctx.db
			.query("structuralShadowReferences")
			.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadow._id))
			.paginate({ cursor: null, numItems: SHADOW_REFERENCE_PAGE_SIZE });
		if (result.page.length === 0) return null;
		if (result.isDone) preloadedStructural = result.page;
		rows = {
			pendingRows: [],
			structuralRows: result.page,
			continueCursor: result.isDone
				? ""
				: shadowReferenceCursor({
						kind: "structural",
						cursor: result.continueCursor,
					}),
			isDone: result.isDone,
		};
	} else {
		const [pendingResult, structuralRefs] = await Promise.all([
			ctx.db
				.query("pendingSemanticRelations")
				.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadow._id))
				.paginate({
					cursor: null,
					numItems: SHADOW_REFERENCE_PAGE_SIZE,
				}),
			ctx.db
				.query("structuralShadowReferences")
				.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadow._id))
				.take(MAX_FORMATION_REFERENCES),
		]);
		preloadedStructural = structuralRefs;
		const hasStructural = structuralRefs.length > 0;
		rows = {
			pendingRows: pendingResult.page,
			structuralRows: [],
			continueCursor: !pendingResult.isDone
				? shadowReferenceCursor({
						kind: "pending",
						cursor: pendingResult.continueCursor,
					})
				: hasStructural
					? shadowReferenceCursor({
							kind: "structural",
							cursor: null,
						})
					: "",
			isDone: pendingResult.isDone && !hasStructural,
		};
	}

	const [owners, formations, inspection] = await Promise.all([
		ownerLoader.loadMany(ownerReadingKeysOf(rows)),
		loadFormations(
			ctx,
			{ shadowId: shadow._id, language: shadow.language },
			{
				ownerLoader,
				...(preloadedStructural !== undefined
					? { preloadedReferences: preloadedStructural }
					: {}),
			},
		),
		inspectionPromise,
	]);
	const references = buildShadowReferencePage(shadow, rows, owners);
	if (!references) return null;
	const hints = extractShadowHints(references.page);
	return {
		kind: "Shadow" as const,
		target: { kind: "Shadow" as const, shadowId: shadow._id },
		descriptor,
		...(hints.displayFormHint
			? { displayFormHint: hints.displayFormHint }
			: {}),
		...(hints.senseGlossHint
			? { senseGlossHint: hints.senseGlossHint }
			: {}),
		inspection,
		references,
		formations,
	};
}

/** A later page of a Shadow's references; the body is not recomputed. */
export async function loadShadowNoteReferences(
	ctx: QueryCtx,
	shadowIdValue: string,
	cursor: string,
) {
	const compatible = await loadCompatibleShadow(ctx, shadowIdValue);
	return compatible
		? loadShadowReferencePage(ctx, compatible.shadow, cursor)
		: null;
}

type PendingReferenceRow = Pick<
	Doc<"pendingSemanticRelations">,
	| "_id"
	| "locatorKey"
	| "sourceReadingKey"
	| "targetFoldedCanonicalForm"
	| "shadowId"
	| "record"
>;
type StructuralReferenceRow = Pick<
	Doc<"structuralShadowReferences">,
	"ownerReadingKey" | "locatorKey" | "aspect" | "path"
>;

/** One page of a Shadow's reference rows, from one of its two tables. */
type ShadowReferenceRows = {
	readonly pendingRows: readonly PendingReferenceRow[];
	readonly structuralRows: readonly StructuralReferenceRow[];
	readonly continueCursor: string;
	readonly isDone: boolean;
};

/** An owner Reading's stored rows; null where a row is missing. */
type ShadowReferenceOwner = {
	readonly reading: Pick<Doc<"readings">, "_id" | "emojiDescription"> | null;
	readonly lemma:
		| (Pick<Doc<"lemmas">, "family" | "canonicalForm"> & {
				readonly language?: Doc<"lemmas">["language"];
		  })
		| null;
	readonly knowledge: Pick<
		Doc<"accumulatedKnowledge">,
		"_id" | "knowledge"
	> | null;
};

type ShadowReferenceGroup = {
	reading: {
		readingId: Id<"readings">;
		canonicalForm: string;
		emojiDescription: string;
		gloss?: string;
		reflexive: ReflexiveSlot | null;
		target: { kind: "Reading"; readingId: Id<"readings"> };
	};
	pendingRelations: {
		locatorKey: string;
		relation: Dumrel.SemanticRelation;
		displayFormHint?: string;
		senseGlossHint?: string;
	}[];
	structuralReferences: { aspect: StructuralShadowAspect; path: string }[];
};

function extractShadowHints(page: readonly ShadowReferenceGroup[]): {
	displayFormHint?: string;
	senseGlossHint?: string;
} {
	let displayFormHint: string | undefined;
	let senseGlossHint: string | undefined;
	for (const group of page) {
		for (const pending of group.pendingRelations) {
			if (!displayFormHint && pending.displayFormHint) {
				displayFormHint = pending.displayFormHint;
			}
			if (!senseGlossHint && pending.senseGlossHint) {
				senseGlossHint = pending.senseGlossHint;
			}
		}
	}
	return { displayFormHint, senseGlossHint };
}

type WarnMalformedStoredRow = typeof warnMalformedStoredRow;

/** The stored Shadow a page's references must fit. */
type ShadowValue = Omit<Doc<"shadows">, "_creationTime">;

async function hasPendingReferences(ctx: QueryCtx, shadowId: Id<"shadows">) {
	const rows = await ctx.db
		.query("pendingSemanticRelations")
		.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadowId))
		.take(1);
	return rows.length > 0;
}

async function hasStructuralReferences(ctx: QueryCtx, shadowId: Id<"shadows">) {
	const rows = await ctx.db
		.query("structuralShadowReferences")
		.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadowId))
		.take(1);
	return rows.length > 0;
}

async function readPendingReferencePage(
	ctx: QueryCtx,
	shadowId: Id<"shadows">,
	cursor: string | null,
	knownHasStructural?: boolean,
): Promise<ShadowReferenceRows | null> {
	const result = await ctx.db
		.query("pendingSemanticRelations")
		.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadowId))
		.paginate({ cursor, numItems: SHADOW_REFERENCE_PAGE_SIZE });
	if (!result.isDone) {
		return {
			pendingRows: result.page,
			structuralRows: [],
			continueCursor: shadowReferenceCursor({
				kind: "pending",
				cursor: result.continueCursor,
			}),
			isDone: false,
		};
	}
	const hasStructural =
		knownHasStructural ?? (await hasStructuralReferences(ctx, shadowId));
	if (result.page.length === 0 && !hasStructural) {
		if (!(await hasPendingReferences(ctx, shadowId))) return null;
	}
	return {
		pendingRows: result.page,
		structuralRows: [],
		continueCursor: hasStructural
			? shadowReferenceCursor({ kind: "structural", cursor: null })
			: "",
		isDone: !hasStructural,
	};
}

async function readStructuralReferencePage(
	ctx: QueryCtx,
	shadowId: Id<"shadows">,
	cursor: string | null,
	checkExistenceWhenEmpty: boolean,
): Promise<ShadowReferenceRows | null> {
	const result = await ctx.db
		.query("structuralShadowReferences")
		.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadowId))
		.paginate({ cursor, numItems: SHADOW_REFERENCE_PAGE_SIZE });
	if (checkExistenceWhenEmpty && result.page.length === 0) {
		const [hasPending, hasStructural] = await Promise.all([
			hasPendingReferences(ctx, shadowId),
			hasStructuralReferences(ctx, shadowId),
		]);
		if (!hasPending && !hasStructural) return null;
	}
	return {
		pendingRows: [],
		structuralRows: result.page,
		continueCursor: result.isDone
			? ""
			: shadowReferenceCursor({
					kind: "structural",
					cursor: result.continueCursor,
				}),
		isDone: result.isDone,
	};
}

/**
 * One page of the Shadow's reference rows: its pending rows first, then its
 * structural rows, each table paged in turn. Null when it has neither.
 */
async function readShadowReferenceRows(
	ctx: QueryCtx,
	shadowId: Id<"shadows">,
	contextCursor?: string,
): Promise<ShadowReferenceRows | null> {
	if (contextCursor) {
		const cursor = parseShadowReferenceCursor(contextCursor);
		return cursor.kind === "pending"
			? readPendingReferencePage(ctx, shadowId, cursor.cursor)
			: readStructuralReferencePage(ctx, shadowId, cursor.cursor, true);
	}
	const [hasPending, hasStructural] = await Promise.all([
		hasPendingReferences(ctx, shadowId),
		hasStructuralReferences(ctx, shadowId),
	]);
	if (!hasPending && !hasStructural) return null;
	return hasPending
		? readPendingReferencePage(ctx, shadowId, null, hasStructural)
		: readStructuralReferencePage(ctx, shadowId, null, false);
}

/** The Readings owning the page's rows, once each, in key order. */
function ownerReadingKeysOf(rows: ShadowReferenceRows): string[] {
	return [
		...new Set([
			...rows.pendingRows.map(({ sourceReadingKey }) => sourceReadingKey),
			...rows.structuralRows.map(
				({ ownerReadingKey }) => ownerReadingKey,
			),
		]),
	].sort();
}

/**
 * The pending row's relation when it projects to exactly one relation for
 * this Shadow and its target descriptor fits the Shadow; null otherwise.
 */
function checkPendingRow(
	shadow: ShadowValue,
	row: PendingReferenceRow,
	warn: WarnMalformedStoredRow,
) {
	const projected = projectPendingRelations([row]);
	const pending = projected[0];
	const pendingDescriptor = parsePendingShadowDescriptor(row.record);
	if (!pendingDescriptor.ok) {
		warn("pendingSemanticRelations", row._id, pendingDescriptor.error);
		return null;
	}
	if (
		projected.length !== 1 ||
		!pending ||
		pending.target.shadowId !== shadow._id ||
		!shadowIsCompatible(shadow, pendingDescriptor.value)
	) {
		return null;
	}
	return {
		locatorKey: pending.locatorKey,
		relation: pending.relation,
		...(pending.displayFormHint
			? { displayFormHint: pending.displayFormHint }
			: {}),
		...(pending.senseGlossHint
			? { senseGlossHint: pending.senseGlossHint }
			: {}),
	};
}

/**
 * Whether the structural row's locator key is its own and its owner's
 * Knowledge still stores a reference there that fits the Shadow.
 */
function checkStructuralRow(
	shadow: ShadowValue,
	row: StructuralReferenceRow,
	knowledge: ShadowReferenceOwner["knowledge"],
	warn: WarnMalformedStoredRow,
): boolean {
	if (
		!knowledge ||
		row.locatorKey !==
			structuralShadowLocatorKey(
				row.ownerReadingKey,
				row.aspect,
				row.path,
			)
	) {
		return false;
	}
	const references = parseStructuralShadowReferences(knowledge.knowledge);
	if (!references.ok) {
		warn("accumulatedKnowledge", knowledge._id, references.error);
		return false;
	}
	const matchingReference =
		references.value.find(
			({ aspect, path }) => aspect === row.aspect && path === row.path,
		)?.descriptor ?? null;
	return (
		matchingReference !== null &&
		shadowIsCompatible(shadow, matchingReference)
	);
}

function sortedGroup(group: ShadowReferenceGroup): ShadowReferenceGroup {
	const collator = collatorFor();
	return {
		...group,
		pendingRelations: group.pendingRelations.sort((left, right) =>
			collator.compare(left.locatorKey, right.locatorKey),
		),
		structuralReferences: group.structuralReferences.sort((left, right) =>
			collator.compare(
				`${left.aspect}:${left.path}`,
				`${right.aspect}:${right.path}`,
			),
		),
	};
}

/**
 * The page of a Shadow's references grouped by owner Reading, in Reading key
 * order. Skips malformed or stale rows non-fatally (warning on malformed rows)
 * so one stale row never blanks out an entire Shadow Note; returns `null` only
 * when input rows existed and zero valid references survived.
 */
export function buildShadowReferencePage(
	shadow: ShadowValue,
	rows: ShadowReferenceRows,
	owners: ReadonlyMap<string, ShadowReferenceOwner>,
	warn: WarnMalformedStoredRow = warnMalformedStoredRow,
) {
	const groups = new Map<string, ShadowReferenceGroup>();
	for (const ownerReadingKey of ownerReadingKeysOf(rows)) {
		const { reading, lemma, knowledge } = owners.get(ownerReadingKey) ?? {};
		if (!reading || !lemma || !isUnitReadingFamily(lemma.family)) {
			continue;
		}
		const gloss = extractOneLineGloss(knowledge?.knowledge);
		groups.set(ownerReadingKey, {
			reading: {
				readingId: reading._id,
				canonicalForm: lemma.canonicalForm,
				emojiDescription: unitReadingEmojiDescription(reading),
				...(gloss ? { gloss } : {}),
				reflexive: storedReflexiveSlot(
					knowledge?.knowledge,
					lemma.language ?? shadow.language,
				),
				target: { kind: "Reading", readingId: reading._id },
			},
			pendingRelations: [],
			structuralReferences: [],
		});
	}
	let validCount = 0;
	for (const row of rows.pendingRows) {
		const relation = checkPendingRow(shadow, row, warn);
		const group = groups.get(row.sourceReadingKey);
		if (!relation || !group) continue;
		group.pendingRelations.push(relation);
		validCount += 1;
	}
	for (const row of rows.structuralRows) {
		const group = groups.get(row.ownerReadingKey);
		const knowledge = owners.get(row.ownerReadingKey)?.knowledge ?? null;
		if (!group || !checkStructuralRow(shadow, row, knowledge, warn)) {
			continue;
		}
		group.structuralReferences.push({ aspect: row.aspect, path: row.path });
		validCount += 1;
	}
	const inputRowCount = rows.pendingRows.length + rows.structuralRows.length;
	if (inputRowCount > 0 && validCount === 0) {
		return null;
	}
	const page = [...groups.values()]
		.filter(
			(group) =>
				group.pendingRelations.length > 0 ||
				group.structuralReferences.length > 0,
		)
		.map(sortedGroup);
	return {
		page,
		continueCursor: rows.continueCursor,
		isDone: rows.isDone,
	};
}

/**
 * One page of the Readings that refer to the Shadow, grouped by Reading.
 * Null when the Shadow has no references or a reference no longer matches.
 */
async function loadShadowReferencePage(
	ctx: QueryCtx,
	shadow: Doc<"shadows">,
	contextCursor?: string,
) {
	const rows = await readShadowReferenceRows(ctx, shadow._id, contextCursor);
	if (!rows) return null;
	const owners = await createReadingOwnerLoader(ctx).loadMany(
		ownerReadingKeysOf(rows),
	);
	return buildShadowReferencePage(shadow, rows, owners);
}
