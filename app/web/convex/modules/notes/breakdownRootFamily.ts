import type * as Dumrel from "dumrel/types";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { shadowKeyFor } from "../../model/shadows";
import {
	asKnowledge,
	buildFormationItem,
	collectFormationOwners,
	extractVerbSeparabilityGroup,
	type FormationItemView,
	type FormationOwnerMatch,
	type FormationsView,
	isBoundToDifferentHomograph,
	MAX_FORMATION_REFERENCES,
	sortFormationGroups,
} from "./breakdownFormations";
import {
	countVisitorReadingEncounters,
	extractLemmaGender,
	extractOneLineGloss,
} from "./knowledgeGloss";
import { collatorFor, createReadingOwnerLoader } from "./noteHelpers";
import { storedReflexiveSlot } from "./readingReflexive";
import { unitReadingEmojiDescription } from "./unitReadingFamilies";

/** Strict BFS bounds for Tier B Root Hubs so multi-hop expansion stays fast and bounded. */
export const MAX_ROOT_HOP_DEPTH = 3;
export const MAX_ROOT_HOP1_SEEDS = 25;
export const MAX_ROOT_TOTAL_FORMATIONS = 80;

function morphemePieceTargets(
	piece: NonNullable<
		NonNullable<Dumrel.ReadingKnowledge["breakdown"]>["morphemes"]
	>[number],
): readonly Dumrel.LinkTarget[] {
	if ("parts" in piece) return piece.parts;
	return piece.target ? [piece.target] : [];
}

/**
 * True when a Lexeme is a bare simplex realization of a Root (`[Root]` plus
 * optional `Ending`s only, with no Constituents, Source, or other affixes/Roots),
 * e.g. `Haus` (`[haus, ∅]`) or `spannen` (`[spann, -en]`), NOT `vergessen`
 * (`[ver-, gess, -en]`).
 */
function isBareSimplexLexeme(
	lemma: Doc<"lemmas">,
	knowledge: unknown,
): boolean {
	if (lemma.family !== "Lexeme") return false;
	const parsed = asKnowledge(knowledge);
	if (parsed.source || parsed.breakdown?.constituents) return false;
	const morphemes = parsed.breakdown?.morphemes;
	if (!morphemes || morphemes.length === 0) return false;
	const targets = morphemes.flatMap(morphemePieceTargets);
	let rootCount = 0;
	for (const target of targets) {
		if (target.family !== "Morpheme") return false;
		if (target.kind === "Root") rootCount += 1;
		else if (target.kind !== "Ending") return false;
	}
	return rootCount === 1;
}

export type RootFamilyResult = {
	readonly rootShadowId: Id<"shadows"> | null;
	readonly baseLexemes: readonly FormationItemView[];
	readonly formations: FormationsView;
	readonly truncatedAtDepth?: number;
};

type RootRawEntry = {
	readonly reading: Doc<"readings">;
	readonly lemma: Doc<"lemmas">;
	readonly knowledge: unknown;
};

type RootFormationAccumulatorItem = {
	readonly group: FormationsView[number]["group"];
	readonly readingId: Id<"readings">;
	readonly item: FormationItemView;
};

type RootWalkState = {
	readonly seenReadingKeys: Set<string>;
	readonly visitedSeedLemmaKeys: Set<string>;
	readonly baseLexemesRaw: RootRawEntry[];
	readonly allItems: RootFormationAccumulatorItem[];
	truncatedAtDepth: number | undefined;
};

type RootHopCandidate = {
	readonly ownerKey: string;
	readonly match: FormationOwnerMatch;
	readonly viaSeed: Doc<"lemmas">;
};

async function resolveRootShadow(
	ctx: QueryCtx,
	root:
		| { readonly shadowId: Id<"shadows">; readonly language: string }
		| {
				readonly language: string;
				readonly canonicalForm: string;
				readonly kind?: string;
		  },
): Promise<Doc<"shadows"> | null> {
	if ("shadowId" in root) return ctx.db.get(root.shadowId);
	return ctx.db
		.query("shadows")
		.withIndex("by_shadow_key", (q) =>
			q.eq(
				"shadowKey",
				shadowKeyFor({
					language: root.language,
					family: "Morpheme",
					kind: root.kind ?? "Root",
					canonicalForm: root.canonicalForm,
				}),
			),
		)
		.unique();
}

async function collectRootHop1(
	ctx: QueryCtx,
	shadowId: Id<"shadows">,
	ownerLoader: ReturnType<typeof createReadingOwnerLoader>,
	state: RootWalkState,
): Promise<Doc<"lemmas">[]> {
	const hop1Refs = await ctx.db
		.query("structuralShadowReferences")
		.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadowId))
		.take(MAX_FORMATION_REFERENCES + 1);
	if (hop1Refs.length > MAX_FORMATION_REFERENCES) state.truncatedAtDepth = 1;
	const hop1Owners = collectFormationOwners(
		hop1Refs.slice(0, MAX_FORMATION_REFERENCES),
	);
	const hop1Loaded = await ownerLoader.loadMany([...hop1Owners.keys()]);
	const seedsByKey = new Map<
		string,
		{ readonly lemma: Doc<"lemmas">; readonly isBase: boolean }
	>();

	for (const [ownerKey, match] of hop1Owners) {
		const loaded = hop1Loaded.get(ownerKey);
		if (!loaded?.reading || !loaded.lemma) continue;
		state.seenReadingKeys.add(ownerKey);
		const isBase = isBareSimplexLexeme(
			loaded.lemma,
			loaded.knowledge?.knowledge,
		);
		if (loaded.lemma.family === "Lexeme") {
			const prev = seedsByKey.get(loaded.lemma.lemmaKey);
			if (!prev || (!prev.isBase && isBase)) {
				seedsByKey.set(loaded.lemma.lemmaKey, {
					lemma: loaded.lemma,
					isBase,
				});
			}
		}
		if (isBase) {
			state.baseLexemesRaw.push({
				reading: loaded.reading,
				lemma: loaded.lemma,
				knowledge: loaded.knowledge?.knowledge,
			});
			continue;
		}
		if (state.allItems.length >= MAX_ROOT_TOTAL_FORMATIONS) {
			state.truncatedAtDepth ??= 1;
			continue;
		}
		const built = buildFormationItem({
			via: match.via,
			pieceIndices: match.pieceIndices,
			reading: loaded.reading,
			lemma: loaded.lemma,
			knowledge: loaded.knowledge?.knowledge,
			encounterCount: undefined,
			includeEncounterCount: false,
			hopDepth: 1,
		});
		if (built) {
			state.allItems.push({
				group: built.group,
				readingId: loaded.reading._id,
				item: built.item,
			});
		}
	}

	const orderedSeeds = [...seedsByKey.values()].sort(
		(a, b) => Number(b.isBase) - Number(a.isBase),
	);
	if (orderedSeeds.length > MAX_ROOT_HOP1_SEEDS) state.truncatedAtDepth ??= 2;
	const frontier = orderedSeeds
		.slice(0, MAX_ROOT_HOP1_SEEDS)
		.map((s) => s.lemma);
	for (const lemma of frontier)
		state.visitedSeedLemmaKeys.add(lemma.lemmaKey);
	return frontier;
}

function collectHopCandidates(
	frontier: readonly Doc<"lemmas">[],
	seedRefLists: readonly (readonly Doc<"structuralShadowReferences">[])[],
	refCap: number,
	depth: number,
	state: RootWalkState,
): RootHopCandidate[] {
	const nextCandidates: RootHopCandidate[] = [];
	const queuedInHop = new Set<string>();
	for (const [seedIdx, refs] of seedRefLists.entries()) {
		const viaSeed = frontier[seedIdx];
		if (!viaSeed) continue;
		if (refs.length > refCap) state.truncatedAtDepth ??= depth;
		for (const [ownerKey, match] of collectFormationOwners(
			refs.slice(0, refCap),
		)) {
			if (
				state.seenReadingKeys.has(ownerKey) ||
				queuedInHop.has(ownerKey)
			) {
				continue;
			}
			queuedInHop.add(ownerKey);
			nextCandidates.push({ ownerKey, match, viaSeed });
		}
	}
	return nextCandidates;
}

async function expandRootFrontierHop(
	ctx: QueryCtx,
	frontier: readonly Doc<"lemmas">[],
	depth: number,
	ownerLoader: ReturnType<typeof createReadingOwnerLoader>,
	state: RootWalkState,
): Promise<Doc<"lemmas">[]> {
	const seedShadows = await Promise.all(
		frontier.map((seed) =>
			ctx.db
				.query("shadows")
				.withIndex("by_shadow_key", (q) =>
					q.eq(
						"shadowKey",
						shadowKeyFor({
							language: seed.language,
							family: seed.family,
							kind: seed.kind,
							canonicalForm: seed.canonicalForm,
						}),
					),
				)
				.unique(),
		),
	);
	const refCap = Math.max(
		10,
		Math.ceil(MAX_ROOT_TOTAL_FORMATIONS / Math.max(1, frontier.length)),
	);
	const seedRefLists = await Promise.all(
		seedShadows.map((seedShadow) =>
			seedShadow
				? ctx.db
						.query("structuralShadowReferences")
						.withIndex("by_shadow_id", (q) =>
							q.eq("shadowId", seedShadow._id),
						)
						.take(refCap + 1)
				: Promise.resolve([]),
		),
	);

	const nextCandidates = collectHopCandidates(
		frontier,
		seedRefLists,
		refCap,
		depth,
		state,
	);
	if (nextCandidates.length === 0) return [];

	const loadedMap = await ownerLoader.loadMany(
		nextCandidates.map((c) => c.ownerKey),
	);
	const nextFrontier: Doc<"lemmas">[] = [];
	for (const candidate of nextCandidates) {
		const loaded = loadedMap.get(candidate.ownerKey);
		if (!loaded?.reading || !loaded.lemma) continue;
		if (
			isBoundToDifferentHomograph(
				loaded.knowledge?.knowledge,
				candidate.match.locators,
				candidate.viaSeed.lemmaKey,
			)
		) {
			continue;
		}
		if (state.allItems.length >= MAX_ROOT_TOTAL_FORMATIONS) {
			state.truncatedAtDepth ??= depth;
			break;
		}
		state.seenReadingKeys.add(candidate.ownerKey);
		const built = buildFormationItem({
			via: candidate.match.via,
			pieceIndices: candidate.match.pieceIndices,
			reading: loaded.reading,
			lemma: loaded.lemma,
			knowledge: loaded.knowledge?.knowledge,
			encounterCount: undefined,
			includeEncounterCount: false,
			hopDepth: depth,
			viaCanonicalForm: candidate.viaSeed.canonicalForm,
		});
		if (!built) continue;
		state.allItems.push({
			group: built.group,
			readingId: loaded.reading._id,
			item: built.item,
		});
		if (
			depth < MAX_ROOT_HOP_DEPTH &&
			loaded.lemma.family === "Lexeme" &&
			!state.visitedSeedLemmaKeys.has(loaded.lemma.lemmaKey)
		) {
			state.visitedSeedLemmaKeys.add(loaded.lemma.lemmaKey);
			nextFrontier.push(loaded.lemma);
		}
	}
	if (nextFrontier.length > MAX_ROOT_HOP1_SEEDS) {
		state.truncatedAtDepth ??= depth + 1;
	}
	return nextFrontier.slice(0, MAX_ROOT_HOP1_SEEDS);
}

/**
 * Bounded 3-hop derivational family walk for a Tier B `Morpheme/Root` Hub
 * (`MAX_ROOT_HOP_DEPTH = 3`, `MAX_ROOT_HOP1_SEEDS = 25`,
 * `MAX_ROOT_TOTAL_FORMATIONS = 80`). Surfaces bare-simplex Base Lexemes
 * (`Haus`, `spannen`) separately and annotates deeper derivatives (`entspannen`,
 * `Entspannung`) with `hopDepth` and `viaCanonicalForm` at `$0` LLM cost.
 */
export async function loadRootFamilyFormations(
	ctx: QueryCtx,
	root:
		| { readonly shadowId: Id<"shadows">; readonly language: string }
		| {
				readonly language: string;
				readonly canonicalForm: string;
				readonly kind?: string;
		  },
	options?: { readonly visitorId?: string },
): Promise<RootFamilyResult> {
	const shadow = await resolveRootShadow(ctx, root);
	if (!shadow) {
		return { rootShadowId: null, baseLexemes: [], formations: [] };
	}

	const ownerLoader = createReadingOwnerLoader(ctx);
	const state: RootWalkState = {
		seenReadingKeys: new Set<string>(),
		visitedSeedLemmaKeys: new Set<string>(),
		baseLexemesRaw: [],
		allItems: [],
		truncatedAtDepth: undefined,
	};

	let frontier = await collectRootHop1(ctx, shadow._id, ownerLoader, state);
	for (
		let depth = 2;
		depth <= MAX_ROOT_HOP_DEPTH &&
		frontier.length > 0 &&
		state.allItems.length < MAX_ROOT_TOTAL_FORMATIONS;
		depth += 1
	) {
		frontier = await expandRootFrontierHop(
			ctx,
			frontier,
			depth,
			ownerLoader,
			state,
		);
	}

	const allReadingIds = [
		...state.baseLexemesRaw.map((b) => b.reading._id),
		...state.allItems.map((entry) => entry.readingId),
	];
	const encounters = options?.visitorId
		? await countVisitorReadingEncounters(
				ctx,
				options.visitorId,
				allReadingIds,
			)
		: new Map<Id<"readings">, number>();
	const includeEncounters = options?.visitorId !== undefined;

	const collator = collatorFor(root.language);
	const baseLexemes: FormationItemView[] = state.baseLexemesRaw
		.map(({ reading, lemma, knowledge }) => {
			const gender = extractLemmaGender(lemma.coreFeatures);
			const gloss = extractOneLineGloss(knowledge);
			const separabilityGroup = extractVerbSeparabilityGroup(lemma);
			return {
				readingId: reading._id,
				canonicalForm: lemma.canonicalForm,
				emojiDescription: unitReadingEmojiDescription(reading),
				reflexive: storedReflexiveSlot(knowledge, lemma.language),
				kind: lemma.kind,
				...(gender ? { gender } : {}),
				...(gloss ? { gloss } : {}),
				...(separabilityGroup ? { separabilityGroup } : {}),
				hopDepth: 1,
				...(includeEncounters
					? { encounterCount: encounters.get(reading._id) ?? 0 }
					: {}),
				target: { kind: "Reading" as const, readingId: reading._id },
			};
		})
		.sort((left, right) =>
			collator.compare(left.canonicalForm, right.canonicalForm),
		);

	const { allItems, truncatedAtDepth } = state;
	const groups = new Map<
		FormationsView[number]["group"],
		FormationItemView[]
	>();
	for (const entry of allItems) {
		const item: FormationItemView = includeEncounters
			? {
					...entry.item,
					encounterCount: encounters.get(entry.readingId) ?? 0,
				}
			: entry.item;
		const bucket = groups.get(entry.group) ?? [];
		bucket.push(item);
		groups.set(entry.group, bucket);
	}

	return {
		rootShadowId: shadow._id,
		baseLexemes,
		formations: sortFormationGroups(groups, root.language),
		...(truncatedAtDepth !== undefined ? { truncatedAtDepth } : {}),
	};
}
