import { type Infer, v } from "convex/values";
import { type StoredUnit, unitsByMember } from "../../../server/storedSegments";
import {
	coreGender,
	type GrammaticalGender,
} from "../../../shared/grammatical-gender";
import {
	isPlainSentence,
	SCROLL_TARGET_LANGUAGE,
	type ScrollLanguage,
} from "../../../shared/supported-target-language";

import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
	detectedLanguageValidator,
	storedSegmentValidator,
	storedUnitValidator,
} from "../../model/coreValidators";
import { loadStoredSegments } from "../../model/storedSegments";
import { loadEncounteredSegmentIds } from "../../model/visitorEncounters";

export const grammaticalGenderValidator = v.union(
	v.literal("Fem"),
	v.literal("Masc"),
	v.literal("Neut"),
	v.literal("Com"),
);

const presentedSegmentResolutionStateValidator = v.union(
	v.literal("Active"),
	v.literal("Unresolved"),
	v.literal("PermanentFailure"),
);

const sentenceSegmentViewValidator = storedSegmentValidator.extend({
	attestationId: v.optional(v.id("attestations")),
	encountered: v.boolean(),
	/** The Visitor has met this Segment's Reading elsewhere, though not here. */
	familiar: v.optional(v.literal(true)),
	gender: v.optional(grammaticalGenderValidator),
	resolutionState: v.optional(presentedSegmentResolutionStateValidator),
	/**
	 * The biggest unit a ResolvableText Segment belongs to, as intake stored
	 * it: its members by index in this Sentence, route and variants. Absent
	 * for other Segments and once Analysis Stripping removed the units.
	 */
	unit: v.optional(storedUnitValidator),
});

export const sentenceViewValidator = v.object({
	sentenceId: v.id("sentences"),
	position: v.number(),
	paragraph: v.number(),
	/** The Detected Language, absent when undetermined. */
	language: v.optional(detectedLanguageValidator),
	/** A Plain Sentence: shown, with no Segments to click. */
	plain: v.optional(v.literal(true)),
	stitchedText: v.string(),
	heading: v.optional(v.string()),
	/** Intake could not segment the Sentence: its Segments have no units. */
	segmentationFailed: v.optional(v.literal(true)),
	/** Playback time span in milliseconds when the Scroll is paired with video/audio. */
	timeSpan: v.optional(
		v.object({
			startMs: v.number(),
			endMs: v.number(),
		}),
	),
	segments: v.array(sentenceSegmentViewValidator),
});

export type SentenceView = Infer<typeof sentenceViewValidator>;

export type SentenceViewRequest = {
	readonly sentence: Doc<"sentences">;
	readonly targetLanguage?: ScrollLanguage;
};

export type SentenceProjectionCache = {
	readonly getAttestation?: (
		id: Id<"attestations">,
	) => Promise<Doc<"attestations"> | null>;
	readonly readings?: ReadonlyMap<Id<"readings">, Doc<"readings"> | null>;
	readonly lemmas?: ReadonlyMap<Id<"lemmas">, Doc<"lemmas"> | null>;
};

/**
 * Projects a heterogeneous batch of Sentences (potentially with different
 * target languages) sharing segment, encounter, attestation, familiarity, and
 * Reading -> Lemma gender lookups across the entire batch.
 */
export async function projectSentenceViewBatch(
	ctx: QueryCtx,
	requests: readonly SentenceViewRequest[],
	visitorId: string,
	cache?: SentenceProjectionCache,
) {
	if (requests.length === 0) return [];
	const sentenceDataCache = new Map<
		string,
		Promise<{
			readonly segments: Doc<"segments">[];
			readonly encounteredSegmentIds: Set<Id<"segments">>;
			readonly encounteredAttestationIds: Set<Id<"attestations">>;
		}>
	>();
	const loadSentenceData = (sentenceId: Id<"sentences">, plain: boolean) => {
		const cacheKey = `${sentenceId}:${plain ? "1" : "0"}`;
		const existing = sentenceDataCache.get(cacheKey);
		if (existing) return existing;
		const promise = (async () => {
			const [segments, encounteredSegmentIds] = plain
				? ([
						[] as Doc<"segments">[],
						new Set<Id<"segments">>(),
					] as const)
				: await Promise.all([
						loadStoredSegments(ctx, sentenceId),
						loadEncounteredSegmentIds(ctx, {
							visitorId,
							sentenceId,
						}),
					]);
			const encounteredAttestationIds = new Set<Id<"attestations">>();
			for (const segment of segments) {
				const attestationId =
					segment.attestationMembership?.attestationId;
				if (encounteredSegmentIds.has(segment._id) && attestationId) {
					encounteredAttestationIds.add(attestationId);
				}
			}
			return {
				segments,
				encounteredSegmentIds,
				encounteredAttestationIds,
			};
		})();
		sentenceDataCache.set(cacheKey, promise);
		return promise;
	};

	const prepared = await Promise.all(
		requests.map(async ({ sentence, targetLanguage }) => {
			// A Plain Sentence, unprocessed ones included, has no Segments to load
			// or encounter, so a long plain Scroll costs one read per Sentence.
			const plain = isPlainSentence(
				sentence.language,
				targetLanguage ?? SCROLL_TARGET_LANGUAGE,
			);
			const data = await loadSentenceData(sentence._id, plain);
			return { sentence, plain, ...data };
		}),
	);

	const allAttestationIds = [
		...new Set(
			prepared.flatMap(({ segments }) =>
				segments.flatMap((segment) =>
					segment.attestationMembership
						? [segment.attestationMembership.attestationId]
						: [],
				),
			),
		),
	];
	const getAttestation =
		cache?.getAttestation ?? ((id: Id<"attestations">) => ctx.db.get(id));
	const attestationsById = new Map(
		await Promise.all(
			allAttestationIds.map(
				async (id) => [id, await getAttestation(id)] as const,
			),
		),
	);

	const familiarReadingIds = await loadFamiliarReadingIds(
		ctx,
		visitorId,
		attestationsById,
		prepared,
	);
	const genderByReadingId = await loadGenderByReadingId(
		ctx,
		[...familiarReadingIds],
		cache,
	);

	return prepared.map(
		({
			sentence,
			plain,
			segments,
			encounteredSegmentIds,
			encounteredAttestationIds,
		}) => {
			const unitOf = unitsByMember(sentence.units);
			return {
				sentenceId: sentence._id,
				position: sentence.position,
				paragraph: sentence.paragraph,
				...(sentence.language === undefined
					? {}
					: { language: sentence.language }),
				...(plain ? { plain: true as const } : {}),
				stitchedText: sentence.stitchedText,
				...(sentence.heading ? { heading: sentence.heading } : {}),
				...(sentence.segmentationFailed
					? { segmentationFailed: true as const }
					: {}),
				...(sentence.timeSpan ? { timeSpan: sentence.timeSpan } : {}),
				segments: segments.map((segment) =>
					projectSegmentView(segment, {
						attestationsById,
						encounteredSegmentIds,
						encounteredAttestationIds,
						familiarReadingIds,
						genderByReadingId,
						unit: unitOf.get(segment.index),
					}),
				),
			};
		},
	);
}

/**
 * Several Sentences as a Visitor sees them in the reader, batching and
 * deduplicating Attestation -> familiarity -> Reading -> Lemma gender lookups
 * across the whole batch in parallel waves.
 */
export async function projectSentenceViews(
	ctx: QueryCtx,
	sentences: readonly Doc<"sentences">[],
	visitorId: string,
	scrollTargetLanguage: ScrollLanguage = SCROLL_TARGET_LANGUAGE,
) {
	return projectSentenceViewBatch(
		ctx,
		sentences.map((sentence) => ({
			sentence,
			targetLanguage: scrollTargetLanguage,
		})),
		visitorId,
	);
}

/**
 * Every Reading attested in the batch that this Visitor has met — either
 * locally in one of these Sentences or in an earlier Encounter elsewhere.
 */
async function loadFamiliarReadingIds(
	ctx: QueryCtx,
	visitorId: string,
	attestationsById: ReadonlyMap<
		Id<"attestations">,
		Doc<"attestations"> | null
	>,
	prepared: readonly {
		readonly encounteredAttestationIds: ReadonlySet<Id<"attestations">>;
	}[],
): Promise<Set<Id<"readings">>> {
	const locallyEncounteredReadingIds = new Set<Id<"readings">>();
	for (const { encounteredAttestationIds } of prepared) {
		for (const attestationId of encounteredAttestationIds) {
			const readingId = attestationsById.get(attestationId)?.readingId;
			if (readingId) locallyEncounteredReadingIds.add(readingId);
		}
	}

	const unencounteredReadingIds = [
		...new Set(
			[...attestationsById.values()].flatMap((attestation) =>
				attestation &&
				!locallyEncounteredReadingIds.has(attestation.readingId)
					? [attestation.readingId]
					: [],
			),
		),
	];
	const familiarReadingIds = new Set<Id<"readings">>(
		locallyEncounteredReadingIds,
	);
	await Promise.all(
		unencounteredReadingIds.map(async (readingId) => {
			const [encounter] = await ctx.db
				.query("visitorEncounters")
				.withIndex("by_visitor_id_and_reading_id", (q) =>
					q.eq("visitorId", visitorId).eq("readingId", readingId),
				)
				.take(1);
			if (encounter) familiarReadingIds.add(readingId);
		}),
	);
	return familiarReadingIds;
}

/**
 * Loads Reading -> Lemma gender only for Readings this Visitor has met,
 * so unfamiliar words never leak gender.
 */
async function loadGenderByReadingId(
	ctx: QueryCtx,
	metReadingIds: readonly Id<"readings">[],
	cache?: SentenceProjectionCache,
): Promise<Map<Id<"readings">, GrammaticalGender | undefined>> {
	const readingsById = new Map(
		await Promise.all(
			metReadingIds.map(async (id) => {
				const doc = cache?.readings?.has(id)
					? (cache.readings.get(id) ?? null)
					: await ctx.db.get(id);
				return [id, doc] as const;
			}),
		),
	);
	const uniqueLemmaIds = [
		...new Set(
			[...readingsById.values()].flatMap((reading) =>
				reading ? [reading.lemmaId] : [],
			),
		),
	];
	const lemmasById = new Map(
		await Promise.all(
			uniqueLemmaIds.map(async (id) => {
				const doc = cache?.lemmas?.has(id)
					? (cache.lemmas.get(id) ?? null)
					: await ctx.db.get(id);
				return [id, doc] as const;
			}),
		),
	);
	return new Map(
		metReadingIds.map((id) => {
			const reading = readingsById.get(id);
			const lemma = reading ? lemmasById.get(reading.lemmaId) : null;
			return [id, lemma ? coreGender(lemma) : undefined] as const;
		}),
	);
}

function projectSegmentView(
	segment: Doc<"segments">,
	context: {
		readonly attestationsById: ReadonlyMap<
			Id<"attestations">,
			Doc<"attestations"> | null
		>;
		readonly encounteredSegmentIds: ReadonlySet<Id<"segments">>;
		readonly encounteredAttestationIds: ReadonlySet<Id<"attestations">>;
		readonly familiarReadingIds: ReadonlySet<Id<"readings">>;
		readonly genderByReadingId: ReadonlyMap<
			Id<"readings">,
			GrammaticalGender | undefined
		>;
		readonly unit: StoredUnit | undefined;
	},
): Infer<typeof sentenceSegmentViewValidator> {
	const attestationId = segment.attestationMembership?.attestationId;
	const readingId = attestationId
		? context.attestationsById.get(attestationId)?.readingId
		: undefined;
	const encountered = Boolean(
		context.encounteredSegmentIds.has(segment._id) ||
			(attestationId &&
				context.encounteredAttestationIds.has(attestationId)),
	);
	const familiar = Boolean(
		!encountered && readingId && context.familiarReadingIds.has(readingId),
	);
	const gender =
		(encountered || familiar) && readingId
			? context.genderByReadingId.get(readingId)
			: undefined;
	return {
		index: segment.index,
		kind: segment.kind,
		text: segment.text,
		...(segment.surface === undefined ? {} : { surface: segment.surface }),
		...(segment.fusionGroup === undefined
			? {}
			: { fusionGroup: segment.fusionGroup }),
		...(attestationId ? { attestationId } : {}),
		encountered,
		...(familiar ? { familiar: true as const } : {}),
		...(gender ? { gender } : {}),
		...(encountered && segment.resolutionState
			? { resolutionState: segment.resolutionState.kind }
			: {}),
		...(context.unit ? { unit: context.unit } : {}),
	};
}

/**
 * One Sentence as a Visitor sees it in the reader: every Segment, the
 * biggest unit and the occurrence it belongs to, and the resolution state
 * this Visitor has earned by encountering it. An occurrence counts as
 * encountered when any of its members was. Every member of a unit carries
 * the whole unit, so a reader groups them without another query.
 */
export async function projectSentenceView(
	ctx: QueryCtx,
	sentence: Doc<"sentences">,
	visitorId: string,
	scrollTargetLanguage: ScrollLanguage = SCROLL_TARGET_LANGUAGE,
) {
	const [view] = await projectSentenceViews(
		ctx,
		[sentence],
		visitorId,
		scrollTargetLanguage,
	);
	if (!view) throw new Error("Expected a projected Sentence view.");
	return view;
}
