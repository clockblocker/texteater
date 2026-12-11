import { type Infer, v } from "convex/values";
import type * as Dumrel from "dumrel/types";
import type {
	FormalCueCertainty,
	GuideMorphemeBandRow,
} from "../../../shared/authored-catalog";
import type {
	CompiledAuthoredGuide,
	GuideAccumulatorBand,
} from "../../../shared/guide-types";
import { isSupportedTargetLanguage } from "../../../shared/supported-target-language";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import {
	explanationLanguageValidator,
	supportedTargetLanguageValidator,
} from "../../model/coreValidators";
import { countVisitorFacetEncounters } from "./guideEncounters";

const MAX_FORMATIONS_PER_MORPHEME_READ = 24;
const MAX_DISPLAYED_WORDS_PER_SLOT = 8;

const CERTAINTY_SORT_RANK: Readonly<Record<FormalCueCertainty, number>> = {
	always: 0,
	usually: 1,
	split: 2,
	inherits: 3,
	conditional: 4,
};

const formalCueCertaintyValidator = v.union(
	v.literal("always"),
	v.literal("usually"),
	v.literal("split"),
	v.literal("inherits"),
	v.literal("conditional"),
);

const guideBandToneValidator = v.union(
	v.literal("neutral"),
	v.literal("trigger"),
	v.literal("effect"),
	v.literal("contrast"),
	v.literal("masculine"),
	v.literal("feminine"),
	v.literal("neuter"),
	v.literal("common"),
);

const accumulatorWordValidator = v.object({
	readingId: v.id("readings"),
	canonicalForm: v.string(),
	emojiDescription: v.string(),
	lemmaKind: v.string(),
	gender: v.optional(v.string()),
	gloss: v.optional(v.string()),
	encounterCount: v.number(),
	target: v.object({
		kind: v.literal("Reading"),
		readingId: v.id("readings"),
	}),
});

const accumulatorSlotValidator = v.object({
	morphemeKey: v.string(),
	canonicalForm: v.string(),
	kind: v.string(),
	certainty: formalCueCertaintyValidator,
	slotVisibility: v.union(v.literal("skeleton"), v.literal("earned")),
	gloss: v.string(),
	condition: v.optional(v.string()),
	met: v.boolean(),
	totalWordCount: v.number(),
	words: v.array(accumulatorWordValidator),
	exceptions: v.array(accumulatorWordValidator),
	target: v.object({
		kind: v.literal("Lens"),
		lensKind: v.literal("hub"),
		language: supportedTargetLanguageValidator,
		canonicalForm: v.string(),
		family: v.literal("Morpheme"),
		formKind: v.string(),
	}),
});

const accumulatorBandViewValidator = v.object({
	bandId: v.string(),
	order: v.number(),
	source: v.union(v.literal("morpheme"), v.literal("facet")),
	facetKey: v.optional(v.string()),
	facetEncounterCount: v.optional(v.number()),
	visibility: v.union(v.literal("skeleton"), v.literal("earned")),
	tone: v.optional(guideBandToneValidator),
	label: v.string(),
	shortLabel: v.string(),
	note: v.optional(v.string()),
	metSlotCount: v.number(),
	skeletonSlotCount: v.number(),
	hiddenEarnedCount: v.number(),
	totalWordCount: v.number(),
	exceptionCount: v.number(),
	slots: v.array(accumulatorSlotValidator),
});

export const guideMorphemeAccumulatorValidator = v.object({
	guideId: v.string(),
	language: v.string(),
	locale: explanationLanguageValidator,
	bands: v.array(accumulatorBandViewValidator),
});

export type GuideMorphemeAccumulatorView = Infer<
	typeof guideMorphemeAccumulatorValidator
>;

type AccumulatorWordView = Infer<typeof accumulatorWordValidator>;
type AccumulatorSlotView = Infer<typeof accumulatorSlotValidator>;

function pickLocalized(
	copy: Readonly<Record<Dumrel.TranslationLanguage, string>>,
	lang: Dumrel.TranslationLanguage,
): string {
	return lang === "ru" ? copy.ru : copy.en;
}

function matchesSlotFilters(
	formation: Doc<"visitorMorphemeFormations">,
	slot: GuideMorphemeBandRow,
): boolean {
	if (!formation.isOutermost) return false;
	if (slot.filterPos && formation.lemmaKind !== slot.filterPos) return false;
	if (slot.filterSeparability === "separable") {
		return formation.hasSepPrefix === true;
	}
	if (slot.filterSeparability === "inseparable") {
		return formation.hasSepPrefix === false;
	}
	return true;
}

function isContradictingExpectedMatch(
	formation: Doc<"visitorMorphemeFormations">,
	expectedMatch: NonNullable<GuideAccumulatorBand["expectedMatch"]>,
): boolean {
	let observed: string | boolean | undefined;
	switch (expectedMatch.feature) {
		case "gender":
			observed = formation.gender;
			break;
		case "hasSepPrefix":
			observed = formation.hasSepPrefix;
			break;
		case "stratum":
			observed = formation.stratum;
			break;
		default:
			return false;
	}
	return observed !== undefined && observed !== expectedMatch.value;
}

function formatAccumulatorWord(
	formation: Doc<"visitorMorphemeFormations">,
	lang: Dumrel.TranslationLanguage,
): AccumulatorWordView {
	const gloss =
		lang === "ru"
			? (formation.glossRu ?? formation.glossEn)
			: (formation.glossEn ?? formation.glossRu);
	return {
		readingId: formation.readingId,
		canonicalForm: formation.canonicalForm,
		emojiDescription: formation.emojiDescription,
		lemmaKind: formation.lemmaKind,
		...(formation.gender !== undefined ? { gender: formation.gender } : {}),
		...(gloss !== undefined ? { gloss } : {}),
		encounterCount: formation.encounterCount,
		target: {
			kind: "Reading",
			readingId: formation.readingId,
		},
	};
}

type BuiltSlot = {
	readonly view: AccumulatorSlotView;
	readonly latestAt: number;
	readonly order: number;
};

function splitMatchedFormations(
	rawFormations: readonly Doc<"visitorMorphemeFormations">[],
	groupRows: readonly GuideMorphemeBandRow[],
	expectedMatch: GuideAccumulatorBand["expectedMatch"],
	explanationLanguage: Dumrel.TranslationLanguage,
): {
	readonly words: readonly AccumulatorWordView[];
	readonly exceptions: readonly AccumulatorWordView[];
	readonly latestAt: number;
} {
	const matchedByReading = new Map<
		string,
		Doc<"visitorMorphemeFormations">
	>();
	for (const formation of rawFormations) {
		if (
			groupRows.some((slotRow) => matchesSlotFilters(formation, slotRow))
		) {
			matchedByReading.set(String(formation.readingId), formation);
		}
	}
	const matchedList = [...matchedByReading.values()].sort(
		(a, b) => b.lastEncounteredAt - a.lastEncounteredAt,
	);
	const words: AccumulatorWordView[] = [];
	const exceptions: AccumulatorWordView[] = [];
	let latestAt = 0;
	for (const formation of matchedList) {
		if (formation.lastEncounteredAt > latestAt) {
			latestAt = formation.lastEncounteredAt;
		}
		const formatted = formatAccumulatorWord(formation, explanationLanguage);
		const isException =
			expectedMatch !== undefined &&
			isContradictingExpectedMatch(formation, expectedMatch);
		if (isException) exceptions.push(formatted);
		else words.push(formatted);
	}
	return { words, exceptions, latestAt };
}

function compareBuiltSlots(a: BuiltSlot, b: BuiltSlot): number {
	if (a.view.met !== b.view.met) return a.view.met ? -1 : 1;
	if (a.view.met && b.view.met) {
		if (a.latestAt !== b.latestAt) return b.latestAt - a.latestAt;
		if (a.view.totalWordCount !== b.view.totalWordCount) {
			return b.view.totalWordCount - a.view.totalWordCount;
		}
	}
	const rankDiff =
		CERTAINTY_SORT_RANK[a.view.certainty] -
		CERTAINTY_SORT_RANK[b.view.certainty];
	return rankDiff !== 0 ? rankDiff : a.order - b.order;
}

function buildBandSlots(input: {
	readonly band: GuideAccumulatorBand;
	readonly rows: readonly GuideMorphemeBandRow[];
	readonly formationsByMorpheme: ReadonlyMap<
		string,
		readonly Doc<"visitorMorphemeFormations">[]
	>;
	readonly language: string;
	readonly explanationLanguage: Dumrel.TranslationLanguage;
}) {
	const { band, rows, formationsByMorpheme, language, explanationLanguage } =
		input;
	if (!isSupportedTargetLanguage(language)) {
		return {
			slots: [] as AccumulatorSlotView[],
			metSlotCount: 0,
			skeletonSlotCount: 0,
			hiddenEarnedCount: 0,
			totalWordCount: 0,
			exceptionCount: 0,
		};
	}

	// Merge multi-sense bindings of the same morpheme inside the same band (e.g. dual prefixes).
	const grouped = new Map<string, GuideMorphemeBandRow[]>();
	for (const row of rows) {
		const bucket = grouped.get(row.morphemeKey);
		if (bucket) bucket.push(row);
		else grouped.set(row.morphemeKey, [row]);
	}

	const visibleSlots: BuiltSlot[] = [];
	let metSlotCount = 0;
	let skeletonSlotCount = 0;
	let hiddenEarnedCount = 0;
	let totalWordCount = 0;
	let exceptionCount = 0;

	for (const [morphemeKey, groupRows] of grouped) {
		const lead = groupRows[0];
		if (!lead) continue;
		const slotVisibility = groupRows.some(
			(r) => r.slotVisibility === "skeleton",
		)
			? ("skeleton" as const)
			: ("earned" as const);
		if (slotVisibility === "skeleton") skeletonSlotCount += 1;

		const { words, exceptions, latestAt } = splitMatchedFormations(
			formationsByMorpheme.get(morphemeKey) ?? [],
			groupRows,
			band.expectedMatch,
			explanationLanguage,
		);
		const slotWordCount = words.length + exceptions.length;
		const met = slotWordCount > 0;
		if (met) {
			metSlotCount += 1;
			totalWordCount += slotWordCount;
			exceptionCount += exceptions.length;
		} else if (slotVisibility === "earned") {
			hiddenEarnedCount += 1;
			continue;
		}

		const gloss =
			explanationLanguage === "ru" ? lead.glossRu : lead.glossEn;
		const condition =
			explanationLanguage === "ru" ? lead.conditionRu : lead.conditionEn;

		visibleSlots.push({
			latestAt,
			order: lead.order,
			view: {
				morphemeKey,
				canonicalForm: lead.canonicalForm,
				kind: lead.kind,
				certainty: lead.certainty,
				slotVisibility,
				gloss,
				...(condition !== undefined ? { condition } : {}),
				met,
				totalWordCount: slotWordCount,
				words: words.slice(0, MAX_DISPLAYED_WORDS_PER_SLOT),
				exceptions: exceptions.slice(0, MAX_DISPLAYED_WORDS_PER_SLOT),
				target: {
					kind: "Lens",
					lensKind: "hub",
					language,
					canonicalForm: lead.canonicalForm,
					family: "Morpheme",
					formKind: lead.kind,
				},
			},
		});
	}

	visibleSlots.sort(compareBuiltSlots);

	return {
		slots: visibleSlots.map((entry) => entry.view),
		metSlotCount,
		skeletonSlotCount,
		hiddenEarnedCount,
		totalWordCount,
		exceptionCount,
	};
}

/**
 * Loads the live Grammar Guide Pattern Accumulator for one Authored Guide
 * using O(M) parallel zero-join reads over `visitorMorphemeFormations`
 * (ADR 0061).
 */
export async function loadGuideMorphemeAccumulator(
	ctx: QueryCtx,
	input: {
		readonly guide: CompiledAuthoredGuide;
		readonly visitorId: string | undefined;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
	},
): Promise<GuideMorphemeAccumulatorView | null> {
	const declaredBands = input.guide.accumulatorBands;
	if (!declaredBands || declaredBands.length === 0) return null;

	const catalog = convexAuthoredCatalogPort(ctx);
	const facetKeys = declaredBands.flatMap((band) =>
		band.source === "facet" && band.facetKey ? [band.facetKey] : [],
	);
	const [bandRows, facetCounts] = await Promise.all([
		catalog.guideMorphemeBandsForGuide(input.guide.id),
		countVisitorFacetEncounters(
			ctx,
			input.visitorId,
			input.guide.language,
			facetKeys,
		),
	]);

	const uniqueMorphemeKeys = [
		...new Set(bandRows.map((row) => row.morphemeKey)),
	];
	const formationsByMorpheme = new Map<
		string,
		readonly Doc<"visitorMorphemeFormations">[]
	>();
	if (input.visitorId && uniqueMorphemeKeys.length > 0) {
		const visitorId = input.visitorId;
		const buckets = await Promise.all(
			uniqueMorphemeKeys.map(async (morphemeKey) => {
				const rows = await ctx.db
					.query("visitorMorphemeFormations")
					.withIndex("by_visitor_morpheme_time", (q) =>
						q
							.eq("visitorId", visitorId)
							.eq("morphemeKey", morphemeKey),
					)
					.order("desc")
					.take(MAX_FORMATIONS_PER_MORPHEME_READ);
				return [morphemeKey, rows] as const;
			}),
		);
		for (const [key, rows] of buckets) {
			formationsByMorpheme.set(key, rows);
		}
	}

	const rowsByBandId = new Map<string, GuideMorphemeBandRow[]>();
	for (const row of bandRows) {
		const bucket = rowsByBandId.get(row.bandId);
		if (bucket) bucket.push(row);
		else rowsByBandId.set(row.bandId, [row]);
	}

	const sortedBands = [...declaredBands].sort((a, b) => a.order - b.order);
	const bands = sortedBands.map((band) => {
		const label = pickLocalized(band.label, input.explanationLanguage);
		const shortLabel = pickLocalized(
			band.shortLabel,
			input.explanationLanguage,
		);
		const note = band.note
			? pickLocalized(band.note, input.explanationLanguage)
			: undefined;

		if (band.source === "facet") {
			const facetCount = band.facetKey
				? (facetCounts.get(band.facetKey) ?? 0)
				: 0;
			return {
				bandId: band.id,
				order: band.order,
				source: "facet" as const,
				...(band.facetKey !== undefined
					? { facetKey: band.facetKey }
					: {}),
				facetEncounterCount: facetCount,
				visibility: band.visibility,
				...(band.tone !== undefined ? { tone: band.tone } : {}),
				label,
				shortLabel,
				...(note !== undefined ? { note } : {}),
				metSlotCount: 0,
				skeletonSlotCount: 0,
				hiddenEarnedCount: 0,
				totalWordCount: facetCount,
				exceptionCount: 0,
				slots: [],
			};
		}

		const built = buildBandSlots({
			band,
			rows: rowsByBandId.get(band.id) ?? [],
			formationsByMorpheme,
			language: input.guide.language,
			explanationLanguage: input.explanationLanguage,
		});
		return {
			bandId: band.id,
			order: band.order,
			source: "morpheme" as const,
			visibility: band.visibility,
			...(band.tone !== undefined ? { tone: band.tone } : {}),
			label,
			shortLabel,
			...(note !== undefined ? { note } : {}),
			...built,
		};
	});

	return {
		guideId: input.guide.id,
		language: input.guide.language,
		locale: input.explanationLanguage,
		bands,
	};
}
