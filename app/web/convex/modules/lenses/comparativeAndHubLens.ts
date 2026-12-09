import { isRecord } from "common-utils";
import type * as Dumrel from "dumrel/types";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import { loadFormations } from "../notes/breakdown";
import {
	countVisitorReadingEncounters,
	extractLemmaGender,
	extractOneLineGloss,
	extractPragmaticSummary,
	summarizeValency,
	toPragmaticBadges,
} from "../notes/knowledgeGloss";
import { unitReadingEmojiDescription } from "../notes/unitReadingFamilies";
import type {
	ComparativeLensView,
	HubSpokeLensView,
	LensCatalog,
} from "./types";

export type ComparativeAxis = "causativeOf" | "converse" | "antonym";

const AXIS_META: Readonly<
	Record<
		ComparativeAxis,
		{
			readonly title: string;
			readonly subtitle: string;
			readonly leftHeader: string;
			readonly rightHeader: string;
		}
	>
> = {
	causativeOf: {
		title: "Causative ↔ Base Verbs",
		subtitle:
			"Transitive action verbs paired against their stative or intransitive counterparts (e.g. legen ↔ liegen, stellen ↔ stehen).",
		leftHeader: "Causative (Action)",
		rightHeader: "Base (State / Intransitive)",
	},
	converse: {
		title: "Converses (Role Pairs)",
		subtitle:
			"Opposite-perspective pairs describing the same situation from complementary roles (e.g. kaufen ↔ verkaufen, geben ↔ nehmen).",
		leftHeader: "Perspective A",
		rightHeader: "Perspective B",
	},
	antonym: {
		title: "Antonyms (Direct Opposites)",
		subtitle:
			"Direct semantic opposites across your encountered vocabulary.",
		leftHeader: "Term",
		rightHeader: "Opposite",
	},
};

async function resolveComparativeRightTarget(
	ctx: QueryCtx,
	edge: Doc<"semanticRelationEdges">,
): Promise<{
	reading: Doc<"readings"> | null;
	lemma: Doc<"lemmas"> | null;
}> {
	if (edge.targetReadingId) {
		const reading = await ctx.db.get(edge.targetReadingId);
		const lemma = reading ? await ctx.db.get(reading.lemmaId) : null;
		return { reading, lemma };
	}
	if (!edge.targetLemmaId) return { reading: null, lemma: null };
	const lemma = await ctx.db.get(edge.targetLemmaId);
	if (!lemma) return { reading: null, lemma: null };
	const candidates = await ctx.db
		.query("readings")
		.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
		.take(2);
	return { reading: candidates[0] ?? null, lemma };
}

function buildComparativeEndpoint(input: {
	readonly lemma: Doc<"lemmas">;
	readonly reading: Doc<"readings"> | null;
	readonly knowledge: unknown;
	readonly encounterCount: number;
	readonly preferredLangs: readonly Dumrel.TranslationLanguage[];
}) {
	const pragmatics = extractPragmaticSummary(input.knowledge);
	const gloss = extractOneLineGloss(input.knowledge, input.preferredLangs);
	const gender = extractLemmaGender(input.lemma.coreFeatures);
	const valencySummary = summarizeValency(input.knowledge, 2);
	return {
		...(input.reading
			? {
					readingId: input.reading._id,
					readingKey: input.reading.readingKey,
					emojiDescription: unitReadingEmojiDescription(
						input.reading,
					),
				}
			: {}),
		lemmaId: input.lemma._id,
		canonicalForm: input.lemma.canonicalForm,
		...(gender ? { gender } : {}),
		kind: input.lemma.kind,
		...(gloss ? { gloss } : {}),
		...(valencySummary ? { valencySummary } : {}),
		pragmatics: toPragmaticBadges(pragmatics),
		encounterCount: input.encounterCount,
		isEncountered: input.encounterCount > 0,
	};
}

function compareComparativePairs(
	left: {
		bothEncountered: boolean;
		left: { isEncountered: boolean; canonicalForm: string };
		right: { isEncountered: boolean };
	},
	right: {
		bothEncountered: boolean;
		left: { isEncountered: boolean; canonicalForm: string };
		right: { isEncountered: boolean };
	},
): number {
	const aScore =
		(left.bothEncountered ? 4 : 0) +
		(left.left.isEncountered ? 2 : 0) +
		(left.right.isEncountered ? 1 : 0);
	const bScore =
		(right.bothEncountered ? 4 : 0) +
		(right.left.isEncountered ? 2 : 0) +
		(right.right.isEncountered ? 1 : 0);
	if (aScore !== bScore) return bScore - aScore;
	return left.left.canonicalForm.localeCompare(right.left.canonicalForm);
}

export async function loadComparativeLens(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly axis: ComparativeAxis;
		readonly visitorId: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
		readonly showUnmetGaps?: boolean;
	},
): Promise<ComparativeLensView> {
	const meta = AXIS_META[input.axis];
	const allEdges = await ctx.db
		.query("semanticRelationEdges")
		.filter((q) => q.eq(q.field("relation"), input.axis))
		.take(250);

	const sourceReadings = await Promise.all(
		allEdges.map((edge) => ctx.db.get(edge.sourceReadingId)),
	);
	const sourceLemmas = await Promise.all(
		sourceReadings.map((r) => (r ? ctx.db.get(r.lemmaId) : null)),
	);

	const preferredLangs: readonly Dumrel.TranslationLanguage[] =
		input.explanationLanguage === "ru" ? ["ru", "en"] : ["en", "ru"];
	const seenPairs = new Set<string>();
	const pairs = [];

	for (const [index, leftLemma] of sourceLemmas.entries()) {
		const edge = allEdges[index];
		const leftReading = sourceReadings[index];
		if (
			!edge ||
			!leftReading ||
			!leftLemma ||
			leftLemma.language !== input.language
		) {
			continue;
		}
		const { reading: rightReading, lemma: rightLemma } =
			await resolveComparativeRightTarget(ctx, edge);
		if (!rightLemma) continue;

		const leftId = leftReading.readingKey;
		const rightId = rightReading?.readingKey ?? rightLemma.lemmaKey;
		const dedupeKey =
			input.axis === "causativeOf"
				? `${leftId}=>${rightId}`
				: [leftId, rightId].sort().join("<->");
		if (seenPairs.has(dedupeKey)) continue;
		seenPairs.add(dedupeKey);

		const [leftKnow, rightKnow, encounters] = await Promise.all([
			ctx.db
				.query("accumulatedKnowledge")
				.withIndex("by_owner_reading_key", (q) =>
					q.eq("ownerReadingKey", leftReading.readingKey),
				)
				.unique(),
			rightReading
				? ctx.db
						.query("accumulatedKnowledge")
						.withIndex("by_owner_reading_key", (q) =>
							q.eq("ownerReadingKey", rightReading.readingKey),
						)
						.unique()
				: Promise.resolve(null),
			countVisitorReadingEncounters(
				ctx,
				input.visitorId,
				rightReading
					? [leftReading._id, rightReading._id]
					: [leftReading._id],
			),
		]);

		const leftEnc = encounters.get(leftReading._id) ?? 0;
		const rightEnc = rightReading
			? (encounters.get(rightReading._id) ?? 0)
			: 0;
		pairs.push({
			pairKey: dedupeKey,
			left: buildComparativeEndpoint({
				lemma: leftLemma,
				reading: leftReading,
				knowledge: leftKnow?.knowledge,
				encounterCount: leftEnc,
				preferredLangs,
			}),
			right: buildComparativeEndpoint({
				lemma: rightLemma,
				reading: rightReading,
				knowledge: rightKnow?.knowledge,
				encounterCount: rightEnc,
				preferredLangs,
			}),
			bothEncountered: leftEnc > 0 && rightEnc > 0,
		});
	}

	pairs.sort(compareComparativePairs);

	const encounteredCount = pairs.filter(
		(pair) => pair.left.isEncountered || pair.right.isEncountered,
	).length;
	const showUnmet = input.showUnmetGaps ?? true;

	return {
		axis: input.axis,
		title: meta.title,
		subtitle: meta.subtitle,
		leftHeader: meta.leftHeader,
		rightHeader: meta.rightHeader,
		pairs: showUnmet
			? pairs
			: pairs.filter(
					(p) => p.left.isEncountered || p.right.isEncountered,
				),
		encounteredCount,
		totalCount: pairs.length,
	};
}

function countFormationStats(
	formations: Awaited<ReturnType<typeof loadFormations>>,
) {
	let asHeadCount = 0;
	let asModifierCount = 0;
	let totalCount = 0;
	let encounteredCount = 0;
	for (const group of formations) {
		for (const item of group.formations) {
			totalCount += 1;
			if ((item.encounterCount ?? 0) > 0) encounteredCount += 1;
			if (item.headRole === "head") asHeadCount += 1;
			else if (item.headRole === "modifier") asModifierCount += 1;
		}
	}
	return { asHeadCount, asModifierCount, totalCount, encounteredCount };
}

export async function loadHubSpokeLens(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly canonicalForm: string;
		readonly family?: string;
		readonly kind?: string;
		readonly shadowId?: Id<"shadows">;
		readonly visitorId: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
	},
): Promise<HubSpokeLensView> {
	const catalog = convexAuthoredCatalogPort(ctx);
	const morpheme = catalog.morphemeByForm
		? await catalog.morphemeByForm(input.language, input.canonicalForm)
		: null;
	const family = input.family ?? (morpheme ? "Morpheme" : "Lexeme");
	const kind = input.kind ?? (morpheme ? morpheme.kind : "VERB");

	const formations = await loadFormations(
		ctx,
		input.shadowId
			? { shadowId: input.shadowId, language: input.language }
			: {
					language: input.language,
					canonicalForm: input.canonicalForm,
					family,
					kind,
				},
		{ visitorId: input.visitorId },
	);

	const { asHeadCount, asModifierCount, totalCount, encounteredCount } =
		countFormationStats(formations);

	return {
		language: input.language,
		canonicalForm: morpheme?.canonicalForm ?? input.canonicalForm,
		family,
		kind,
		explanationLanguage: input.explanationLanguage,
		...(morpheme
			? {
					morphemeHeader: {
						...(morpheme.separability
							? { separability: morpheme.separability }
							: {}),
						gloss:
							input.explanationLanguage === "ru"
								? morpheme.glossRu
								: morpheme.glossEn,
						coreFunction:
							input.explanationLanguage === "ru"
								? morpheme.coreFunctionRu
								: morpheme.coreFunctionEn,
						examples: [...morpheme.examples],
					},
				}
			: {}),
		formations,
		asHeadCount,
		asModifierCount,
		totalCount,
		encounteredCount,
	};
}

export async function loadLensCatalog(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly visitorId: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
	},
): Promise<LensCatalog> {
	const [authoredRows, govEdges, morphemes] = await Promise.all([
		ctx.db
			.query("authoredCatalogReadings")
			.withIndex("by_language", (q) => q.eq("language", input.language))
			.collect(),
		ctx.db
			.query("governmentEdges")
			.withIndex("by_language", (q) => q.eq("language", input.language))
			.take(500),
		convexAuthoredCatalogPort(ctx).morphemesForLanguage?.(input.language) ??
			Promise.resolve([]),
	]);

	const countsByFacet = new Map<string, number>();
	for (const row of authoredRows) {
		if (!row.functionalFacetsJson) continue;
		const parsed = JSON.parse(row.functionalFacetsJson) as unknown;
		if (!isRecord(parsed) || typeof parsed.kind !== "string") continue;
		countsByFacet.set(
			parsed.kind,
			(countsByFacet.get(parsed.kind) ?? 0) + 1,
		);
	}

	const govByFacet = new Map<
		string,
		{
			facetKey: string;
			facetKind: string;
			label: string;
			readingKeys: Set<string>;
			sampleForms: Set<string>;
		}
	>();
	for (const edge of govEdges) {
		const existing = govByFacet.get(edge.facetKey) ?? {
			facetKey: edge.facetKey,
			facetKind: edge.facetKind,
			label: edge.label,
			readingKeys: new Set<string>(),
			sampleForms: new Set<string>(),
		};
		existing.readingKeys.add(edge.ownerReadingKey);
		if (existing.sampleForms.size < 4) {
			existing.sampleForms.add(edge.ownerCanonicalForm);
		}
		govByFacet.set(edge.facetKey, existing);
	}
	const governmentFacets = [...govByFacet.values()]
		.sort((a, b) => b.readingKeys.size - a.readingKeys.size)
		.slice(0, 24)
		.map((entry) => ({
			facetKey: entry.facetKey,
			facetKind: entry.facetKind,
			label: entry.label,
			readingCount: entry.readingKeys.size,
			sampleForms: [...entry.sampleForms],
		}));

	const closedClassByLanguage: Readonly<
		Record<
			string,
			readonly {
				readonly id: string;
				readonly lensKind: "faceted" | "matrix";
				readonly title: string;
				readonly subtitle: string;
				readonly encounteredCount: number;
				readonly totalCount: number;
				readonly badge: string;
			}[]
		>
	> = {
		de: [
			{
				id: "konnektoren",
				lensKind: "faceted",
				title: "Konnektoren",
				subtitle:
					"Causal, adversative, concessive & temporal connectors with word order",
				encounteredCount: 0,
				totalCount: countsByFacet.get("connector") ?? 0,
				badge: "Position 0 · V2 · Verbletzt",
			},
			{
				id: "modalpartikeln",
				lensKind: "faceted",
				title: "Modalpartikeln",
				subtitle:
					"doch, ja, mal, halt, eben, schon… by clause type & speaker tone",
				encounteredCount: 0,
				totalCount: countsByFacet.get("modalParticle") ?? 0,
				badge: "Pragmatics",
			},
			{
				id: "pronominaladverbien",
				lensKind: "matrix",
				title: "da- / hier- / wo- Matrix",
				subtitle: "19 prepositions × 5 pronominal & reciprocal stems",
				encounteredCount: 0,
				totalCount: countsByFacet.get("pronominalAdverb") ?? 0,
				badge: "2D Grid",
			},
			{
				id: "adpositions",
				lensKind: "faceted",
				title: "Präpositionen & Kasus",
				subtitle:
					"Accusative, Dative, Genitive, and two-way Wechselpräpositionen",
				encounteredCount: 0,
				totalCount: countsByFacet.get("adposition") ?? 0,
				badge: "Kasus",
			},
			{
				id: "wh-adverbs",
				lensKind: "faceted",
				title: "W-Wörter",
				subtitle:
					"Question & relative adverbs (warum, weshalb, wo, wohin, wie…)",
				encounteredCount: 0,
				totalCount: countsByFacet.get("whAdverb") ?? 0,
				badge: "Questions",
			},
		],
	};
	const closedClass = [...(closedClassByLanguage[input.language] ?? [])];

	const openMatricesByLanguage: Readonly<
		Record<
			string,
			readonly {
				readonly id: string;
				readonly lensKind: "matrix";
				readonly title: string;
				readonly subtitle: string;
				readonly encounteredCount: number;
				readonly totalCount: number;
				readonly badge: string;
			}[]
		>
	> = {
		de: [
			{
				id: "de-posture-motion",
				lensKind: "matrix",
				title: "stellen · stehen · legen · liegen · sitzen",
				subtitle:
					"German prefix × posture/motion verb matrix with sep/insep split chips",
				encounteredCount: 0,
				totalCount: 68,
				badge: "Prefix Matrix",
			},
		],
	};
	const openMatrices = [...(openMatricesByLanguage[input.language] ?? [])];

	const comparativeAxes = [
		{
			id: "causativeOf",
			lensKind: "comparative" as const,
			title: "Causative ↔ Base Verbs",
			subtitle:
				"Action vs state verb pairs (legen ↔ liegen, stellen ↔ stehen)",
			encounteredCount: 0,
			totalCount: 0,
			param: "causativeOf",
		},
		{
			id: "converse",
			lensKind: "comparative" as const,
			title: "Converses",
			subtitle: "Role-swap pairs (kaufen ↔ verkaufen, geben ↔ nehmen)",
			encounteredCount: 0,
			totalCount: 0,
			param: "converse",
		},
		{
			id: "antonym",
			lensKind: "comparative" as const,
			title: "Antonyms",
			subtitle: "Direct opposites across encountered vocabulary",
			encounteredCount: 0,
			totalCount: 0,
			param: "antonym",
		},
	];

	return {
		language: input.language,
		explanationLanguage: input.explanationLanguage,
		closedClass,
		openMatrices,
		governmentFacets,
		morphemeHubs: morphemes.slice(0, 40).map((entry) => ({
			morphemeKey: entry.morphemeKey,
			canonicalForm: entry.canonicalForm,
			kind: entry.kind,
			...(entry.separability ? { separability: entry.separability } : {}),
			gloss:
				input.explanationLanguage === "ru"
					? entry.glossRu
					: entry.glossEn,
			examples: [...entry.examples],
		})),
		comparativeAxes,
	};
}
