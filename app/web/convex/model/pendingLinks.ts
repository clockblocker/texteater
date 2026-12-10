import { isRecord } from "common-utils";
import type * as Dumling from "dumling/types";
import { isCoreHomographRisk } from "dumrel";
import {
	foldedCanonicalForm,
	lemmaIdentityKey,
} from "../../server/linguisticIdentity";
import { isScrollLanguage } from "../../shared/supported-target-language";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { lemmaValue } from "./occurrenceAttestations";
import { shadowKeyFor, sourceLemmaKeyOf } from "./shadows";

/** Pending Breakdown/Source link promotion & homograph-safe autoBound retraction (ADR 0050). */
const MAX_SHADOW_LEMMAS = 3;
export const MAX_MOVED_OWNERS = 200;

export type LinkRoute = {
	readonly language: Dumling.Language;
	readonly family: string;
	readonly kind: string;
	readonly canonicalForm: string;
};

/** A pending link's route, or undefined for a Lemma link or another value. */
export function shadowRouteOf(target: unknown): LinkRoute | undefined {
	if (!isRecord(target) || target.unitKind !== undefined) return undefined;
	const { language, family, kind, canonicalForm } = target;
	return isScrollLanguage(language) &&
		typeof family === "string" &&
		typeof kind === "string" &&
		typeof canonicalForm === "string"
		? { language, family, kind, canonicalForm }
		: undefined;
}

export const routeKey = (route: LinkRoute) =>
	JSON.stringify([
		route.language,
		route.family,
		route.kind,
		foldedCanonicalForm(route),
	]);

/** Every dictionary Lemma stored for a Shadow's `(language, family, kind, foldedCanonicalForm)`. */
export async function storedLemmasOf(
	ctx: MutationCtx,
	route: LinkRoute,
): Promise<Dumling.Lemma[]> {
	const candidates = await ctx.db
		.query("lemmas")
		.withIndex("by_shadow_descriptor", (q) =>
			q
				.eq("language", route.language)
				.eq("foldedCanonicalForm", foldedCanonicalForm(route))
				.eq("family", route.family as Dumling.Family)
				.eq("kind", route.kind as Dumling.Kind),
		)
		.take(MAX_SHADOW_LEMMAS);
	const memberships = await Promise.all(
		candidates.map((lemma) =>
			ctx.db
				.query("dictionaryLemmas")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
				.unique(),
		),
	);
	return candidates
		.filter((_lemma, index) => Boolean(memberships[index]))
		.map((lemma) => lemmaValue(lemma) as Dumling.Lemma);
}

export type ResolveLinkRoute = (route: LinkRoute) => Dumling.Lemma | undefined;

/** The pieces (including `Merge.parts`) with each pending target `resolve` names moved to its Lemma. */
export function movedPieces(
	pieces: unknown,
	resolve: ResolveLinkRoute,
): unknown {
	if (!Array.isArray(pieces)) return pieces;
	let changed = false;
	const next = pieces.map((piece) => {
		if (!isRecord(piece)) return piece;
		if (Array.isArray(piece.parts)) {
			let partsChanged = false;
			const nextParts = piece.parts.map((part) => {
				const route = shadowRouteOf(part);
				const lemma = route && resolve(route);
				if (!lemma) return part;
				partsChanged = true;
				return lemma;
			});
			if (!partsChanged) return piece;
			changed = true;
			return { ...piece, parts: nextParts };
		}
		const route = shadowRouteOf(piece.target);
		const lemma = route && resolve(route);
		if (!lemma) return piece;
		changed = true;
		return { ...piece, target: lemma };
	});
	return changed ? next : pieces;
}

/** A Source or Breakdown value with its pending targets moved. */
export function movedLinks(
	aspect: "source" | "breakdown",
	value: unknown,
	resolve: ResolveLinkRoute,
): unknown {
	if (!isRecord(value)) return value;
	if (aspect === "source") {
		const route = shadowRouteOf(value.target);
		const lemma = route && resolve(route);
		return lemma ? { ...value, target: lemma } : value;
	}
	let changed = false;
	const entries = Object.entries(value).map(([part, pieces]) => {
		const next = movedPieces(pieces, resolve);
		if (next !== pieces) changed = true;
		return [part, next] as const;
	});
	return changed ? Object.fromEntries(entries) : value;
}

const MOVE_LINKS_BATCH_SIZE = 25;

/** Replaces targets at exact `(aspect, path)` locators inside a Reading's knowledge. */
export function replaceTargetsAtPaths(
	knowledge: Record<string, unknown>,
	locators: readonly {
		readonly aspect: "breakdown" | "source";
		readonly path: string;
	}[],
	replacementTarget: unknown,
): {
	readonly changed: boolean;
	readonly nextKnowledge: Record<string, unknown>;
	readonly sourceChanged: boolean;
} {
	let breakdown = knowledge.breakdown;
	let source = knowledge.source;
	let changed = false;
	let sourceChanged = false;

	const breakdownPaths = new Set(
		locators
			.filter((loc) => loc.aspect === "breakdown")
			.map((loc) => loc.path),
	);
	if (breakdownPaths.size > 0 && isRecord(breakdown)) {
		let breakdownChanged = false;
		const nextBreakdown: Record<string, unknown> = { ...breakdown };
		for (const part of ["constituents", "morphemes"] as const) {
			const pieces = breakdown[part];
			if (!Array.isArray(pieces)) continue;
			let partChanged = false;
			const nextPieces = pieces.map((piece, idx) => {
				if (!isRecord(piece)) return piece;
				if (Array.isArray(piece.parts)) {
					let mergeChanged = false;
					const nextParts = piece.parts.map((subTarget, subIdx) => {
						if (breakdownPaths.has(`${part}.${idx}.${subIdx}`)) {
							mergeChanged = true;
							return replacementTarget;
						}
						return subTarget;
					});
					if (!mergeChanged) return piece;
					partChanged = true;
					return { ...piece, parts: nextParts };
				}
				if (breakdownPaths.has(`${part}.${idx}`) && "target" in piece) {
					partChanged = true;
					return { ...piece, target: replacementTarget };
				}
				return piece;
			});
			if (partChanged) {
				nextBreakdown[part] = nextPieces;
				breakdownChanged = true;
			}
		}
		if (breakdownChanged) {
			breakdown = nextBreakdown;
			changed = true;
		}
	}

	if (
		locators.some((loc) => loc.aspect === "source") &&
		isRecord(source) &&
		"target" in source
	) {
		source = { ...source, target: replacementTarget };
		changed = true;
		sourceChanged = true;
	}

	if (!changed) {
		return {
			changed: false,
			nextKnowledge: knowledge,
			sourceChanged: false,
		};
	}
	return {
		changed: true,
		sourceChanged,
		nextKnowledge: {
			...knowledge,
			...(breakdown === undefined ? {} : { breakdown }),
			...(source === undefined ? {} : { source }),
		},
	};
}

export type LoadedOwnerKnowledge = {
	readonly readingId: Id<"readings">;
	readonly accumulatedId: Id<"accumulatedKnowledge"> | null;
	readonly accumulatedSourceLemmaKey: string | undefined;
	readonly entryId: Id<"readingEntries">;
	readonly record: Record<string, unknown>;
	readonly knowledge: Record<string, unknown>;
};

export async function loadOwnerKnowledge(
	ctx: MutationCtx,
	ownerReadingKey: string,
): Promise<LoadedOwnerKnowledge | null> {
	const [reading, accumulated] = await Promise.all([
		ctx.db
			.query("readings")
			.withIndex("by_reading_key", (q) =>
				q.eq("readingKey", ownerReadingKey),
			)
			.unique(),
		ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", ownerReadingKey),
			)
			.unique(),
	]);
	if (!reading) return null;
	const entry = await ctx.db
		.query("readingEntries")
		.withIndex("by_reading_id", (q) => q.eq("readingId", reading._id))
		.unique();
	const record = isRecord(entry?.record) ? entry.record : undefined;
	const knowledge = isRecord(record?.knowledge)
		? record.knowledge
		: undefined;
	return entry && record && knowledge
		? {
				readingId: reading._id,
				accumulatedId: accumulated?._id ?? null,
				accumulatedSourceLemmaKey: accumulated?.sourceLemmaKey,
				entryId: entry._id,
				record,
				knowledge,
			}
		: null;
}

async function moveOwnerLinks(
	ctx: MutationCtx,
	ownerReadingKey: string,
	onlyLemmaKey: string,
	resolve: ResolveLinkRoute,
	ownerRefs: readonly Doc<"structuralShadowReferences">[],
): Promise<boolean> {
	const loaded = await loadOwnerKnowledge(ctx, ownerReadingKey);
	if (!loaded) return false;
	const {
		accumulatedId,
		accumulatedSourceLemmaKey,
		entryId,
		record,
		knowledge,
	} = loaded;
	const nextBreakdown =
		knowledge.breakdown === undefined
			? undefined
			: movedLinks("breakdown", knowledge.breakdown, resolve);
	const nextSource =
		knowledge.source === undefined
			? undefined
			: movedLinks("source", knowledge.source, resolve);
	if (
		nextBreakdown === knowledge.breakdown &&
		nextSource === knowledge.source
	)
		return false;
	const moved = {
		...knowledge,
		...(nextBreakdown === undefined ? {} : { breakdown: nextBreakdown }),
		...(nextSource === undefined ? {} : { source: nextSource }),
	};
	const sourceMoved = nextSource !== knowledge.source;
	const sourceLemmaKey = sourceMoved
		? onlyLemmaKey
		: accumulatedId !== null
			? accumulatedSourceLemmaKey
			: sourceLemmaKeyOf(moved);
	const now = Date.now();
	await Promise.all([
		ctx.db.patch(entryId, { record: { ...record, knowledge: moved } }),
		accumulatedId !== null
			? ctx.db.patch(accumulatedId, {
					knowledge: moved,
					...(sourceMoved ? { sourceLemmaKey } : {}),
					updatedAt: now,
				})
			: ctx.db.insert("accumulatedKnowledge", {
					ownerReadingKey,
					knowledge: moved,
					status: "Partial",
					...(sourceLemmaKey ? { sourceLemmaKey } : {}),
					updatedAt: now,
				}),
		...ownerRefs
			.filter((ref) => ref.autoBound !== false)
			.map((ref) => ctx.db.patch(ref._id, { autoBound: true })),
	]);
	return true;
}

async function retractOwnerAutoBoundLinks(
	ctx: MutationCtx,
	ownerReadingKey: string,
	shadowDescriptor: LinkRoute,
	autoBoundRefs: readonly Doc<"structuralShadowReferences">[],
): Promise<boolean> {
	if (autoBoundRefs.length === 0) return false;
	const loaded = await loadOwnerKnowledge(ctx, ownerReadingKey);
	if (!loaded) return false;
	const replaced = replaceTargetsAtPaths(
		loaded.knowledge,
		autoBoundRefs.map((ref) => ({ aspect: ref.aspect, path: ref.path })),
		{
			language: shadowDescriptor.language,
			family: shadowDescriptor.family,
			kind: shadowDescriptor.kind,
			canonicalForm: shadowDescriptor.canonicalForm,
		},
	);
	if (!replaced.changed) return false;
	const now = Date.now();
	await Promise.all([
		ctx.db.patch(loaded.entryId, {
			record: { ...loaded.record, knowledge: replaced.nextKnowledge },
		}),
		loaded.accumulatedId !== null
			? ctx.db.patch(loaded.accumulatedId, {
					knowledge: replaced.nextKnowledge,
					...(replaced.sourceChanged
						? { sourceLemmaKey: undefined }
						: {}),
					updatedAt: now,
				})
			: Promise.resolve(),
		...autoBoundRefs.map((ref) =>
			ctx.db.patch(ref._id, { autoBound: undefined }),
		),
	]);
	return true;
}

export async function processReferenceBatch(
	ctx: MutationCtx,
	input: {
		readonly lemma: Dumling.Lemma;
		readonly mode: "promote" | "retract";
		readonly rows: readonly Doc<"structuralShadowReferences">[];
	},
): Promise<Set<string>> {
	const movedOwners = new Set<string>();
	const refsByOwner = new Map<string, Doc<"structuralShadowReferences">[]>();
	for (const row of input.rows) {
		const bucket = refsByOwner.get(row.ownerReadingKey) ?? [];
		bucket.push(row);
		refsByOwner.set(row.ownerReadingKey, bucket);
	}
	const owners = [...refsByOwner.keys()];
	const key = routeKey(input.lemma);
	const onlyLemmaKey = lemmaIdentityKey(input.lemma);
	const resolve: ResolveLinkRoute = (route) =>
		routeKey(route) === key ? input.lemma : undefined;

	for (
		let offset = 0;
		offset < owners.length;
		offset += MOVE_LINKS_BATCH_SIZE
	) {
		const batch = owners.slice(offset, offset + MOVE_LINKS_BATCH_SIZE);
		const results = await Promise.all(
			batch.map((ownerReadingKey) => {
				const ownerRefs = refsByOwner.get(ownerReadingKey) ?? [];
				return input.mode === "promote"
					? moveOwnerLinks(
							ctx,
							ownerReadingKey,
							onlyLemmaKey,
							resolve,
							ownerRefs,
						)
					: retractOwnerAutoBoundLinks(
							ctx,
							ownerReadingKey,
							{
								language: input.lemma.language,
								family: input.lemma.family,
								kind: input.lemma.kind,
								canonicalForm: input.lemma.canonicalForm,
							},
							ownerRefs.filter((ref) => ref.autoBound === true),
						);
			}),
		);
		for (const [index, ownerReadingKey] of batch.entries()) {
			if (results[index]) movedOwners.add(ownerReadingKey);
		}
	}
	return movedOwners;
}

/**
 * Moves every stored pending link waiting on a newly stored Lemma's Shadow
 * when the route is unambiguous and not homograph-risk, or retracts ONLY
 * previously `autoBound: true` links when a 2nd homograph Lemma arrives.
 */
export async function moveLinksToStoredLemma(
	ctx: MutationCtx,
	lemma: Dumling.Lemma,
): Promise<Set<string>> {
	const shadow = await ctx.db
		.query("shadows")
		.withIndex("by_shadow_key", (q) =>
			q.eq(
				"shadowKey",
				shadowKeyFor({
					language: lemma.language,
					canonicalForm: lemma.canonicalForm,
					family: lemma.family,
					kind: lemma.kind,
				}),
			),
		)
		.unique();
	if (!shadow) return new Set();

	const stored = await storedLemmasOf(ctx, lemma);
	let mode: "promote" | "retract";
	let targetLemma: Dumling.Lemma;
	if (stored.length >= 2) {
		mode = "retract";
		targetLemma = lemma;
	} else {
		const [only] = stored;
		if (
			!only ||
			isCoreHomographRisk({
				language: lemma.language,
				family: lemma.family,
				kind: lemma.kind,
				canonicalForm: lemma.canonicalForm,
			})
		) {
			return new Set();
		}
		mode = "promote";
		targetLemma = only;
	}

	const rows = await ctx.db
		.query("structuralShadowReferences")
		.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadow._id))
		.take(MAX_MOVED_OWNERS + 1);
	if (rows.length === 0) return new Set();

	const movedOwners = await processReferenceBatch(ctx, {
		lemma: targetLemma,
		mode,
		rows: rows.slice(0, MAX_MOVED_OWNERS),
	});
	if (rows.length > MAX_MOVED_OWNERS) {
		await ctx.scheduler.runAfter(
			0,
			internal.backfillLenses.continueMoveLinksToStoredLemma,
			{
				shadowId: shadow._id,
				lemmaJson: JSON.stringify(targetLemma),
				mode,
				cursor: null,
			},
		);
	}
	return movedOwners;
}
