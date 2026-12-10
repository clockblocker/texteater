import { isRecord } from "common-utils";
import { type Infer, v } from "convex/values";
import { dutchMorphemePolicy, germanMorphemePolicy } from "dumcorpus/runtime";
import type * as Dumling from "dumling/types";
import { defaultHeadPieceIndex, propagateMorphemes } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { lemmaIdentityKey } from "../../../server/linguisticIdentity";
import {
	SCROLL_TARGET_LANGUAGE,
	type SupportedTargetLanguage,
} from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
	type BreakdownRoute,
	formationGroupOf,
	formationGroupValues,
	prefetchMorphemeSources,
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
	memoized,
	type ReadingOwnerLoader,
} from "./noteHelpers";
import {
	reflexiveSlotValidator,
	storedReflexiveSlot,
} from "./readingReflexive";
import { unitReadingEmojiDescription } from "./unitReadingFamilies";

/** The Formations a base's Note lists at most; a learner meets few per base. */
export const MAX_FORMATION_REFERENCES = 200;
/** Readings of one part's Lemma the walk looks through for a Breakdown. */
const MAX_PART_READINGS = 20;

const breakdownLinkValidator = v.union(
	v.object({ kind: v.literal("Lemma"), lemmaId: v.id("lemmas") }),
	v.object({ kind: v.literal("Shadow"), shadowId: v.id("shadows") }),
);

const breakdownTargetValidator = v.object({
	canonicalForm: v.string(),
	family: v.string(),
	kind: v.string(),
	/** Null when neither the Lemma nor its Shadow is stored. */
	link: v.union(v.null(), breakdownLinkValidator),
});

/**
 * A Reading's Breakdown as its Note shows it (ADR 0050, ADR 0051): the
 * Constituents as stored, and the Morphemic Breakdown walked up them, with
 * every target resolved to the Note a click opens.
 */
export const breakdownViewValidator = v.object({
	constituents: v.optional(
		v.array(
			v.object({
				letters: v.string(),
				/** Absent for filler: a citation ending, a space, a hyphen. */
				target: v.optional(breakdownTargetValidator),
			}),
		),
	),
	morphemes: v.optional(
		v.array(
			v.object({
				letters: v.string(),
				/**
				 * The Morpheme's Kind, `Merge` for a 1-level non-linear merge
				 * atom (`Root × Transfix`), `Chunk` for a part not split yet,
				 * or `Filler` for punctuation such as a compound's hyphen.
				 */
				kind: v.string(),
				target: v.union(v.null(), breakdownTargetValidator),
				parts: v.optional(v.array(breakdownTargetValidator)),
			}),
		),
	),
});

export type BreakdownView = Infer<typeof breakdownViewValidator>;
type BreakdownTarget = Infer<typeof breakdownTargetValidator>;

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

function asKnowledge(value: unknown): Dumrel.MorphemeSources {
	return isRecord(value) ? (value as Dumrel.MorphemeSources) : {};
}

function createBreakdownTargetResolver(ctx: QueryCtx) {
	const lemmaByKey = memoized((lemmaKey: string) =>
		ctx.db
			.query("lemmas")
			.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", lemmaKey))
			.unique(),
	);
	const shadowByKey = memoized((shadowKey: string) =>
		ctx.db
			.query("shadows")
			.withIndex("by_shadow_key", (q) => q.eq("shadowKey", shadowKey))
			.unique(),
	);
	const storedLemma = (target: Dumrel.LinkTarget) =>
		"unitKind" in target
			? lemmaByKey(lemmaIdentityKey(target))
			: Promise.resolve(null);

	/**
	 * Where a piece leads: its stored Lemma, else the Unit Shadow interned for
	 * it (every linked piece interns one, ADR 0050), so inherited pieces resolve
	 * without their owner's locator.
	 */
	async function resolveTarget(
		target: Dumrel.LinkTarget,
	): Promise<BreakdownTarget> {
		const route = {
			canonicalForm: target.canonicalForm,
			family: target.family,
			kind: target.kind,
		};
		const lemma = await storedLemma(target);
		if (lemma)
			return { ...route, link: { kind: "Lemma", lemmaId: lemma._id } };
		const shadow = await shadowByKey(
			shadowKeyFor({ ...route, language: target.language }),
		);
		return {
			...route,
			link: shadow ? { kind: "Shadow", shadowId: shadow._id } : null,
		};
	}

	/** Every stored Reading of a part's Lemma that holds a Breakdown or Source. */
	async function loadPartSources(
		target: Dumrel.LinkTarget,
	): Promise<readonly Dumrel.MorphemeSources[]> {
		const lemma = await storedLemma(target);
		if (!lemma) return [];
		const readings = await ctx.db
			.query("readings")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
			.take(MAX_PART_READINGS);
		const rows = await Promise.all(
			readings.map((reading) =>
				ctx.db
					.query("accumulatedKnowledge")
					.withIndex("by_owner_reading_key", (q) =>
						q.eq("ownerReadingKey", reading.readingKey),
					)
					.unique(),
			),
		);
		const found: Dumrel.MorphemeSources[] = [];
		for (const row of rows) {
			const knowledge = asKnowledge(row?.knowledge);
			if (knowledge.breakdown || knowledge.source)
				found.push({
					breakdown: knowledge.breakdown,
					source: knowledge.source,
				});
		}
		return found;
	}

	return { resolveTarget, loadPartSources };
}

/** A shown morpheme as the view carries it: its Kind, `Merge`, `Chunk` or `Filler`. */
function shownKindAndTarget(piece: Dumrel.ShownMorpheme): {
	readonly kind: string;
	readonly target: Dumrel.LinkTarget | undefined;
	readonly parts?: readonly Dumrel.LinkTarget[];
} {
	switch (piece.kind) {
		case "Morpheme":
			return { kind: piece.target.kind, target: piece.target };
		case "Merge":
			return { kind: "Merge", target: undefined, parts: piece.parts };
		case "Unsplit":
			return { kind: "Chunk", target: piece.target };
		case "Filler":
			return { kind: "Filler", target: undefined };
	}
}

const MORPHEME_POLICIES: Readonly<
	Record<SupportedTargetLanguage, Dumrel.MorphemePolicy>
> = {
	de: germanMorphemePolicy,
	nl: dutchMorphemePolicy,
};

/**
 * A Reading's Breakdown for its Note, or undefined when it has none to show.
 * The morphemes are Dumrel's propagation under the language's policy (ADR 0051).
 */
export async function loadBreakdownView(
	ctx: QueryCtx,
	reading: Dumling.Reading<SupportedTargetLanguage>,
	knowledge: Dumrel.ReadingKnowledge,
): Promise<BreakdownView | undefined> {
	const stored = knowledge.breakdown?.constituents;
	const policy = MORPHEME_POLICIES[reading.lemma.language];
	const { resolveTarget, loadPartSources } =
		createBreakdownTargetResolver(ctx);

	const loadConstituents = async () =>
		stored
			? Promise.all(
					stored.map(async (piece) =>
						"target" in piece && piece.target
							? {
									letters: piece.letters,
									target: await resolveTarget(piece.target),
								}
							: { letters: piece.letters },
					),
				)
			: undefined;

	const loadMorphemes = async (): Promise<BreakdownView["morphemes"]> => {
		if (!policy) return undefined;
		const owner = {
			breakdown: knowledge.breakdown,
			source: knowledge.source,
		};
		const lookup = await prefetchMorphemeSources(owner, loadPartSources);
		const shown = propagateMorphemes(
			{ reading, knowledge: owner },
			lookup,
			policy,
		);
		if (!shown) return undefined;
		return Promise.all(
			shown.map(async (piece) => {
				const { kind, target, parts } = shownKindAndTarget(piece);
				const resolvedParts = parts
					? await Promise.all(parts.map(resolveTarget))
					: undefined;
				return {
					letters: piece.letters,
					kind,
					target: target ? await resolveTarget(target) : null,
					...(resolvedParts ? { parts: resolvedParts } : {}),
				};
			}),
		);
	};

	const [constituents, morphemes] = await Promise.all([
		loadConstituents(),
		loadMorphemes(),
	]);
	if (!constituents && !morphemes) return undefined;
	return {
		...(constituents ? { constituents } : {}),
		...(morphemes ? { morphemes } : {}),
	};
}

export type LoadFormationsOptions = {
	readonly ownerLoader?: ReadingOwnerLoader;
	readonly preloadedReferences?: readonly Doc<"structuralShadowReferences">[];
	readonly visitorId?: string;
};

function computeFormationHeadRole(
	lemma: Doc<"lemmas">,
	breakdown: Dumrel.ReadingKnowledge["breakdown"],
	matchedPieceIndices: readonly number[],
): "head" | "modifier" | null {
	const constituents = breakdown?.constituents;
	if (!constituents || matchedPieceIndices.length === 0) return null;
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

function collectFormationOwners(
	references: readonly Doc<"structuralShadowReferences">[],
): Map<string, { via: "Constituents" | "Source"; pieceIndices: number[] }> {
	const owners = new Map<
		string,
		{ via: "Constituents" | "Source"; pieceIndices: number[] }
	>();
	for (const { aspect, path, ownerReadingKey } of references) {
		if (aspect === "breakdown" && path.startsWith("constituents.")) {
			const idx = Number.parseInt(path.slice("constituents.".length), 10);
			const existing = owners.get(ownerReadingKey);
			if (existing && existing.via === "Constituents") {
				if (Number.isFinite(idx)) existing.pieceIndices.push(idx);
			} else {
				owners.set(ownerReadingKey, {
					via: "Constituents",
					pieceIndices: Number.isFinite(idx) ? [idx] : [],
				});
			}
		} else if (aspect === "source" && !owners.has(ownerReadingKey)) {
			owners.set(ownerReadingKey, { via: "Source", pieceIndices: [] });
		}
	}
	return owners;
}

function buildFormationItem(input: {
	readonly via: "Constituents" | "Source";
	readonly pieceIndices: readonly number[];
	readonly reading: Doc<"readings">;
	readonly lemma: Doc<"lemmas">;
	readonly knowledge: unknown;
	readonly encounterCount: number | undefined;
	readonly includeEncounterCount: boolean;
}): {
	readonly group: FormationsView[number]["group"];
	readonly item: FormationsView[number]["formations"][number];
} | null {
	const breakdown = asKnowledge(input.knowledge).breakdown;
	let group: FormationsView[number]["group"] = "Sourced";
	let headRole: "head" | "modifier" | null = null;
	if (input.via === "Constituents") {
		const constituents = breakdown?.constituents;
		if (!constituents) return null;
		group = formationGroupOf(input.lemma, constituents);
		headRole = computeFormationHeadRole(
			input.lemma,
			breakdown,
			input.pieceIndices,
		);
	}
	const gender = extractLemmaGender(input.lemma.coreFeatures);
	const gloss = extractOneLineGloss(input.knowledge);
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
			...(input.includeEncounterCount
				? { encounterCount: input.encounterCount ?? 0 }
				: {}),
			target: { kind: "Reading", readingId: input.reading._id },
		},
	};
}

/**
 * The stored words built on a base (ADR 0050): those whose Constituents link
 * to it, grouped by the Kind of their other pieces, and those whose Source
 * names it. The base is named by its Shadow: a pending base's own, or the
 * one interned for a stored Lemma's identity, so resolution needs no move.
 * Computed from the links, never stored.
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
		FormationsView[number]["formations"]
	>();
	for (const [ownerReadingKey, { via, pieceIndices }] of owners) {
		const loaded = loadedByKey.get(ownerReadingKey);
		if (!loaded?.reading || !loaded.lemma) continue;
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
	const collator = collatorFor(sortLocale);
	return formationGroupValues.flatMap((group) => {
		const formations = groups.get(group);
		return formations
			? [
					{
						group,
						formations: formations.sort((left, right) => {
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

/** A base's Formations, by the Shadow a Lemma or a Shadow Note stands for. */
export async function loadFormations(
	ctx: QueryCtx,
	base:
		| { readonly shadowId: Id<"shadows">; readonly language?: string }
		| (BreakdownRoute & {
				readonly language: string;
				readonly canonicalForm: string;
		  }),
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
