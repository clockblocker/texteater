import { isRecord } from "common-utils";
import { type Infer, v } from "convex/values";
import type * as Dumling from "dumling/types";
import { defaultHeadPieceIndex } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { lemmaIdentityKey } from "../../../server/linguisticIdentity";
import { SCROLL_TARGET_LANGUAGE } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
	formationGroupOf,
	formationGroupValues,
} from "../../model/breakdownParts";
import { shadowKeyFor } from "../../model/shadows";
import {
	countVisitorReadingEncounters,
	extractLemmaGender,
	extractOneLineGloss,
} from "./knowledgeGloss";
import {
	collatorFor,
	createReadingOwnerLoader,
	type ReadingOwnerLoader,
} from "./noteHelpers";
import {
	reflexiveSlotValidator,
	storedReflexiveSlot,
} from "./readingReflexive";
import { unitReadingEmojiDescription } from "./unitReadingFamilies";

/** The Formations a base's Note lists at most; a learner meets few per base. */
export const MAX_FORMATION_REFERENCES = 200;

/** One group of a base's Formations, DWDS's word-formation panel. */
export const formationsValidator = v.array(
	v.object({
		group: v.union(
			...formationGroupValues.map((group) => v.literal(group)),
		),
		formations: v.array(
			v.object({
				readingId: v.id("readings"),
				canonicalForm: v.string(),
				emojiDescription: v.string(),
				/** The Reading's Reflexive Slot, for its Citation (ADR 0052). */
				reflexive: reflexiveSlotValidator,
				kind: v.string(),
				gender: v.optional(v.string()),
				gloss: v.optional(v.string()),
				headRole: v.optional(
					v.union(v.literal("head"), v.literal("modifier"), v.null()),
				),
				/** Separability split on verb formations for dual-prefix Hubs (ADR 0059). */
				separabilityGroup: v.optional(
					v.union(v.literal("separable"), v.literal("inseparable")),
				),
				/** Hop depth in bounded Root BFS (`1` = direct, `2`–`3` = derived via base). */
				hopDepth: v.optional(v.number()),
				/** Parent canonicalForm through which a Hop 2+ Root formation was reached. */
				viaCanonicalForm: v.optional(v.string()),
				encounterCount: v.optional(v.number()),
				target: v.object({
					kind: v.literal("Reading"),
					readingId: v.id("readings"),
				}),
			}),
		),
	}),
);

export type FormationsView = Infer<typeof formationsValidator>;
export type FormationItemView = FormationsView[number]["formations"][number];

export function asKnowledge(value: unknown): Dumrel.MorphemeSources {
	return isRecord(value) ? (value as Dumrel.MorphemeSources) : {};
}

export type LoadFormationsOptions = {
	readonly ownerLoader?: ReadingOwnerLoader;
	readonly preloadedReferences?: readonly Doc<"structuralShadowReferences">[];
	readonly visitorId?: string;
	/**
	 * When loading Formations for a specific stored Lemma, owners whose matched
	 * locator(s) are ALL exact-bound to a different homograph Lemma key are
	 * skipped so e.g. `der See` never leaks `die Nordsee` bound to `die See`.
	 */
	readonly forLemmaKey?: string;
};

export type FormationOwnerMatch = {
	readonly via: "Constituents" | "Morphemes" | "Source";
	readonly pieceIndices: number[];
	readonly locators: {
		readonly aspect: "breakdown" | "source";
		readonly path: string;
	}[];
};

function computeFormationHeadRole(
	group: FormationsView[number]["group"],
	lemma: Doc<"lemmas">,
	breakdown: Dumrel.ReadingKnowledge["breakdown"],
	matchedPieceIndices: readonly number[],
): "head" | "modifier" | null {
	const constituents = breakdown?.constituents;
	if (!constituents || matchedPieceIndices.length === 0) return null;
	if (group !== "Compounds") {
		if (
			breakdown.headPieceIndex === undefined ||
			breakdown.headPieceIndex === null
		) {
			return null;
		}
		const explicitHead = constituents[breakdown.headPieceIndex];
		if (
			!explicitHead ||
			!("target" in explicitHead) ||
			!explicitHead.target ||
			explicitHead.target.kind !== lemma.kind
		) {
			return null;
		}
	}
	const headIndex =
		breakdown.headPieceIndex !== undefined
			? breakdown.headPieceIndex
			: defaultHeadPieceIndex(
					lemma.language as Dumling.Language,
					lemma.family as Dumling.Family,
					constituents,
				);
	if (headIndex === null || headIndex === undefined) return null;
	if (headIndex < 0 || headIndex >= constituents.length) return null;
	const matchedLexical = matchedPieceIndices.some((idx) => {
		const piece = constituents[idx];
		return (
			piece !== undefined &&
			"target" in piece &&
			piece.target !== undefined &&
			piece.target.family !== "Morpheme"
		);
	});
	if (!matchedLexical) return null;
	return matchedPieceIndices.includes(headIndex) ? "head" : "modifier";
}

export function extractVerbSeparabilityGroup(
	lemma: Doc<"lemmas">,
): "separable" | "inseparable" | undefined {
	if (lemma.family !== "Lexeme" || lemma.kind !== "VERB") return undefined;
	if (
		!isRecord(lemma.coreFeatures) ||
		!("hasSepPrefix" in lemma.coreFeatures)
	) {
		return undefined;
	}
	const sep = lemma.coreFeatures.hasSepPrefix;
	if (typeof sep === "string" && sep.length > 0) return "separable";
	if (sep === null) return "inseparable";
	return undefined;
}

function targetAtLocator(
	knowledge: unknown,
	aspect: "breakdown" | "source",
	path: string,
): unknown {
	if (!isRecord(knowledge)) return undefined;
	if (aspect === "source") {
		return isRecord(knowledge.source) ? knowledge.source.target : undefined;
	}
	if (!isRecord(knowledge.breakdown)) return undefined;
	const [part, idxRaw, subIdxRaw] = path.split(".");
	if (part !== "constituents" && part !== "morphemes") return undefined;
	const pieces = knowledge.breakdown[part];
	if (!Array.isArray(pieces)) return undefined;
	const idx = Number.parseInt(idxRaw ?? "", 10);
	if (!Number.isFinite(idx) || idx < 0 || idx >= pieces.length)
		return undefined;
	const piece = pieces[idx];
	if (!isRecord(piece)) return undefined;
	if (subIdxRaw !== undefined && Array.isArray(piece.parts)) {
		const subIdx = Number.parseInt(subIdxRaw, 10);
		return Number.isFinite(subIdx) ? piece.parts[subIdx] : undefined;
	}
	return piece.target;
}

/** True when EVERY matched locator is exact-bound to a Lemma other than `forLemmaKey`. */
export function isBoundToDifferentHomograph(
	knowledge: unknown,
	locators: readonly {
		readonly aspect: "breakdown" | "source";
		readonly path: string;
	}[],
	forLemmaKey: string,
): boolean {
	if (locators.length === 0) return false;
	let sawOtherLemma = false;
	for (const loc of locators) {
		const target = targetAtLocator(knowledge, loc.aspect, loc.path);
		if (isRecord(target) && target.unitKind === "Lemma") {
			try {
				if (lemmaIdentityKey(target) === forLemmaKey) return false;
				sawOtherLemma = true;
			} catch {
				return false;
			}
		} else {
			return false;
		}
	}
	return sawOtherLemma;
}

function recordFormationOwner(
	owners: Map<string, FormationOwnerMatch>,
	ownerReadingKey: string,
	aspect: Doc<"structuralShadowReferences">["aspect"],
	path: string,
) {
	const locator = { aspect, path };
	const existing = owners.get(ownerReadingKey);
	if (aspect === "breakdown" && path.startsWith("constituents.")) {
		const idx = Number.parseInt(path.slice("constituents.".length), 10);
		if (existing?.via === "Constituents") {
			if (Number.isFinite(idx)) existing.pieceIndices.push(idx);
			existing.locators.push(locator);
			return;
		}
		owners.set(ownerReadingKey, {
			via: "Constituents",
			pieceIndices: Number.isFinite(idx) ? [idx] : [],
			locators: [...(existing?.locators ?? []), locator],
		});
		return;
	}
	if (aspect === "breakdown" && path.startsWith("morphemes.")) {
		if (!existing) {
			owners.set(ownerReadingKey, {
				via: "Morphemes",
				pieceIndices: [],
				locators: [locator],
			});
			return;
		}
		existing.locators.push(locator);
		if (existing.via === "Source") {
			owners.set(ownerReadingKey, {
				via: "Morphemes",
				pieceIndices: [],
				locators: existing.locators,
			});
		}
		return;
	}
	if (aspect === "source") {
		if (existing) existing.locators.push(locator);
		else {
			owners.set(ownerReadingKey, {
				via: "Source",
				pieceIndices: [],
				locators: [locator],
			});
		}
	}
}

export function collectFormationOwners(
	references: readonly Doc<"structuralShadowReferences">[],
): Map<string, FormationOwnerMatch> {
	const owners = new Map<string, FormationOwnerMatch>();
	for (const { aspect, path, ownerReadingKey } of references) {
		recordFormationOwner(owners, ownerReadingKey, aspect, path);
	}
	return owners;
}

export function buildFormationItem(input: {
	readonly via: "Constituents" | "Morphemes" | "Source";
	readonly pieceIndices: readonly number[];
	readonly reading: Doc<"readings">;
	readonly lemma: Doc<"lemmas">;
	readonly knowledge: unknown;
	readonly encounterCount: number | undefined;
	readonly includeEncounterCount: boolean;
	readonly hopDepth?: number;
	readonly viaCanonicalForm?: string;
}): {
	readonly group: FormationsView[number]["group"];
	readonly item: FormationItemView;
} | null {
	const breakdown = asKnowledge(input.knowledge).breakdown;
	let group: FormationsView[number]["group"] = "Sourced";
	let headRole: "head" | "modifier" | null = null;
	if (input.via === "Constituents") {
		const constituents = breakdown?.constituents;
		if (!constituents) return null;
		group = formationGroupOf(input.lemma, constituents);
		headRole = computeFormationHeadRole(
			group,
			input.lemma,
			breakdown,
			input.pieceIndices,
		);
	} else if (input.via === "Morphemes") {
		const pieces = breakdown?.constituents ?? breakdown?.morphemes;
		if (!pieces) return null;
		group = formationGroupOf(input.lemma, pieces);
	}
	const gender = extractLemmaGender(input.lemma.coreFeatures);
	const gloss = extractOneLineGloss(input.knowledge);
	const separabilityGroup = extractVerbSeparabilityGroup(input.lemma);
	return {
		group,
		item: {
			readingId: input.reading._id,
			canonicalForm: input.lemma.canonicalForm,
			emojiDescription: unitReadingEmojiDescription(input.reading),
			reflexive: storedReflexiveSlot(
				input.knowledge,
				input.lemma.language,
			),
			kind: input.lemma.kind,
			...(gender ? { gender } : {}),
			...(gloss ? { gloss } : {}),
			...(headRole !== null ? { headRole } : {}),
			...(separabilityGroup ? { separabilityGroup } : {}),
			...(input.hopDepth !== undefined
				? { hopDepth: input.hopDepth }
				: {}),
			...(input.viaCanonicalForm
				? { viaCanonicalForm: input.viaCanonicalForm }
				: {}),
			...(input.includeEncounterCount
				? { encounterCount: input.encounterCount ?? 0 }
				: {}),
			target: { kind: "Reading", readingId: input.reading._id },
		},
	};
}

export function sortFormationGroups(
	groups: ReadonlyMap<FormationsView[number]["group"], FormationItemView[]>,
	sortLocale: string,
): FormationsView {
	const collator = collatorFor(sortLocale);
	return formationGroupValues.flatMap((group) => {
		const formations = groups.get(group);
		return formations && formations.length > 0
			? [
					{
						group,
						formations: formations.sort((left, right) => {
							const leftHop = left.hopDepth ?? 1;
							const rightHop = right.hopDepth ?? 1;
							if (leftHop !== rightHop) return leftHop - rightHop;
							const leftEnc =
								(left.encounterCount ?? 0) > 0 ? 1 : 0;
							const rightEnc =
								(right.encounterCount ?? 0) > 0 ? 1 : 0;
							if (leftEnc !== rightEnc) return rightEnc - leftEnc;
							return collator.compare(
								left.canonicalForm,
								right.canonicalForm,
							);
						}),
					},
				]
			: [];
	});
}

/**
 * The stored words built on a base (ADR 0050): those whose Constituents or
 * Morphemes (including `Merge.parts`) link to it, grouped by the Kind of their
 * other pieces, and those whose Source names it.
 */
async function loadFormationsOfShadow(
	ctx: QueryCtx,
	shadowId: Id<"shadows">,
	language?: string,
	options?: LoadFormationsOptions,
): Promise<FormationsView> {
	const [references, shadow] = await Promise.all([
		options?.preloadedReferences !== undefined
			? Promise.resolve(options.preloadedReferences)
			: ctx.db
					.query("structuralShadowReferences")
					.withIndex("by_shadow_id", (q) =>
						q.eq("shadowId", shadowId),
					)
					.take(MAX_FORMATION_REFERENCES),
		language ? Promise.resolve(null) : ctx.db.get(shadowId),
	]);
	const sortLocale = language ?? shadow?.language ?? SCROLL_TARGET_LANGUAGE;
	const owners = collectFormationOwners(references);
	if (owners.size === 0) return [];
	const ownerLoader = options?.ownerLoader ?? createReadingOwnerLoader(ctx);
	const loadedByKey = await ownerLoader.loadMany([...owners.keys()]);
	const readingIds = [...owners.keys()].flatMap((ownerKey) => {
		const reading = loadedByKey.get(ownerKey)?.reading;
		return reading ? [reading._id] : [];
	});
	const encounters = options?.visitorId
		? await countVisitorReadingEncounters(
				ctx,
				options.visitorId,
				readingIds,
			)
		: new Map<Id<"readings">, number>();

	const groups = new Map<
		FormationsView[number]["group"],
		FormationItemView[]
	>();
	for (const [ownerReadingKey, { via, pieceIndices, locators }] of owners) {
		const loaded = loadedByKey.get(ownerReadingKey);
		if (!loaded?.reading || !loaded.lemma) continue;
		if (
			options?.forLemmaKey &&
			isBoundToDifferentHomograph(
				loaded.knowledge?.knowledge,
				locators,
				options.forLemmaKey,
			)
		) {
			continue;
		}
		const built = buildFormationItem({
			via,
			pieceIndices,
			reading: loaded.reading,
			lemma: loaded.lemma,
			knowledge: loaded.knowledge?.knowledge,
			encounterCount: encounters.get(loaded.reading._id),
			includeEncounterCount: options?.visitorId !== undefined,
		});
		if (!built) continue;
		const members = groups.get(built.group) ?? [];
		members.push(built.item);
		groups.set(built.group, members);
	}
	return sortFormationGroups(groups, sortLocale);
}

/** A base's Formations, by the Shadow a Lemma or a Shadow Note stands for. */
export async function loadFormations(
	ctx: QueryCtx,
	base:
		| { readonly shadowId: Id<"shadows">; readonly language?: string }
		| {
				readonly language: string;
				readonly canonicalForm: string;
				readonly family: string;
				readonly kind: string;
		  },
	options?: LoadFormationsOptions,
): Promise<FormationsView> {
	if ("shadowId" in base)
		return loadFormationsOfShadow(
			ctx,
			base.shadowId,
			base.language,
			options,
		);
	const shadow = await ctx.db
		.query("shadows")
		.withIndex("by_shadow_key", (q) =>
			q.eq(
				"shadowKey",
				shadowKeyFor({
					language: base.language,
					canonicalForm: base.canonicalForm,
					family: base.family,
					kind: base.kind,
				}),
			),
		)
		.unique();
	return shadow
		? loadFormationsOfShadow(ctx, shadow._id, base.language, options)
		: [];
}
