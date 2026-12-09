import { canonicalJson } from "common-utils";
import { type Infer, v } from "convex/values";
import type * as Dumrel from "dumrel/types";
import {
	SCROLL_TARGET_LANGUAGE,
	type ScrollLanguage,
} from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { loadCompleteOccurrenceMembers } from "../../model/occurrenceAttestations";
import {
	projectSentenceViewBatch,
	type SentenceView,
} from "../scroll/sentenceView";
import { memoized } from "./noteHelpers";
import { governedCaseValidator } from "./readingKnowledgeValidator";
import {
	assembleOccurrenceSource,
	occurrenceSourceFields,
	projectSourceOrigin,
	type SourceOrigin,
} from "./sourceContext";

const MAX_VISITOR_ENCOUNTERS = 100;
const SOURCE_CONTEXT_PAGE_SIZE = 6;

export const encounterSummaryValidator = v.object({
	count: v.number(),
	scrollCount: v.number(),
	capped: v.boolean(),
});

/** One page of a Reading's Source Contexts, loaded apart from the Note body. */
export const sourceContextPageValidator = v.object({
	page: v.array(
		v.object({
			attestationId: v.id("attestations"),
			...occurrenceSourceFields,
			memberTexts: v.array(v.string()),
			/** The case an ADP occurrence's complement took (ADR 0053). */
			realizedCase: v.optional(governedCaseValidator),
		}),
	),
	continueCursor: v.string(),
	isDone: v.boolean(),
});

type SourceContextProjection = Infer<
	typeof sourceContextPageValidator
>["page"][number];

type AttestationGetter = (
	id: Id<"attestations">,
) => Promise<Doc<"attestations"> | null>;

/**
 * This Visitor's encounter summary (deduplicated by occurrence) and realized
 * Valency Patterns (ADR 0034) for one Reading, read in one bounded scan.
 */
export async function loadVisitorEncounterHistory(
	ctx: QueryCtx,
	readingId: Id<"readings">,
	visitorId: string,
	options?: { readonly getAttestation?: AttestationGetter },
) {
	const encounters = await ctx.db
		.query("visitorEncounters")
		.withIndex("by_visitor_id_and_reading_id", (q) =>
			q.eq("visitorId", visitorId).eq("readingId", readingId),
		)
		.order("asc")
		.take(MAX_VISITOR_ENCOUNTERS + 1);
	const capped = encounters.length > MAX_VISITOR_ENCOUNTERS;
	const sampled = capped
		? encounters.slice(0, MAX_VISITOR_ENCOUNTERS)
		: encounters;
	const occurrenceKeys = new Set<string>();
	const scrollIds = new Set<Id<"scrolls">>();
	const attestationIds = new Set<Id<"attestations">>();
	for (const encounter of sampled) {
		occurrenceKeys.add(encounter.attestationId ?? encounter.segmentId);
		scrollIds.add(encounter.scrollId);
		if (encounter.attestationId)
			attestationIds.add(encounter.attestationId);
	}
	const encounterSummary = {
		count: occurrenceKeys.size,
		scrollCount: scrollIds.size,
		capped,
	};
	if (attestationIds.size === 0) {
		return { encounterSummary, realizedValency: [] as unknown[] };
	}
	const getAttestation =
		options?.getAttestation ?? ((id: Id<"attestations">) => ctx.db.get(id));
	const attestations = await Promise.all(
		[...attestationIds].map((id) => getAttestation(id)),
	);
	const realizedValency: unknown[] = [];
	const seen = new Set<string>();
	for (const attestation of attestations) {
		const pattern = attestation?.realizedValencyPattern;
		if (!Array.isArray(pattern) || pattern.length === 0) continue;
		const key = canonicalJson(pattern);
		if (seen.has(key)) continue;
		seen.add(key);
		realizedValency.push(pattern);
	}
	return { encounterSummary, realizedValency };
}

type PreparedSourceContextEntry = {
	readonly attestationId: Id<"attestations">;
	readonly members: {
		readonly sentenceId: Id<"sentences">;
		readonly memberSegmentIndices: number[];
		readonly memberTexts: string[];
	};
	readonly sentence: Doc<"sentences">;
	readonly scroll: Doc<"scrolls">;
	readonly scrollLanguage: ScrollLanguage;
	readonly origin: SourceOrigin;
	readonly attestation: Doc<"attestations"> | null;
};

export type PreparedSourceContextPage = {
	readonly entries: PreparedSourceContextEntry[];
	readonly continueCursor: string;
	readonly isDone: boolean;
};

/**
 * Loads one page of Source Context metadata (members, sentences, scrolls,
 * origins, attestations) in two parallel waves without projecting the
 * sentence segments yet, so callers can batch sentence projections with
 * other Sentences (e.g. Definition / Breakdown Texts).
 */
export async function prepareSourceContextPage(
	ctx: QueryCtx,
	readingId: Id<"readings">,
	ownerReadingKey: string,
	visitorId: string,
	options?: {
		readonly contextCursor?: string;
		readonly getAttestation?: AttestationGetter;
	},
): Promise<PreparedSourceContextPage> {
	const result = await ctx.db
		.query("visitorEncounters")
		.withIndex("by_visitor_id_and_reading_id", (q) =>
			q.eq("visitorId", visitorId).eq("readingId", readingId),
		)
		.order("desc")
		.paginate({
			cursor: options?.contextCursor ?? null,
			numItems: SOURCE_CONTEXT_PAGE_SIZE,
		});
	// Encounters of several members of one occurrence quote it once.
	const seenAttestations = new Set<Id<"attestations">>();
	const uniqueEncounters: Array<{
		readonly attestationId: Id<"attestations">;
		readonly sentenceId: Id<"sentences">;
		readonly scrollId: Id<"scrolls">;
	}> = [];
	for (const encounter of result.page) {
		const { attestationId } = encounter;
		if (!attestationId || seenAttestations.has(attestationId)) continue;
		seenAttestations.add(attestationId);
		uniqueEncounters.push({
			attestationId,
			sentenceId: encounter.sentenceId,
			scrollId: encounter.scrollId,
		});
	}
	if (uniqueEncounters.length === 0) {
		return {
			entries: [],
			continueCursor: result.continueCursor,
			isDone: result.isDone,
		};
	}

	const getAttestation =
		options?.getAttestation ?? ((id: Id<"attestations">) => ctx.db.get(id));
	const uniqueSentenceIds = [
		...new Set(uniqueEncounters.map(({ sentenceId }) => sentenceId)),
	];
	const uniqueScrollIds = [
		...new Set(uniqueEncounters.map(({ scrollId }) => scrollId)),
	];
	const [
		prefetchedSentences,
		prefetchedScrolls,
		loadedMembers,
		loadedAttestations,
	] = await Promise.all([
		Promise.all(
			uniqueSentenceIds.map(
				async (id) => [id, await ctx.db.get(id)] as const,
			),
		),
		Promise.all(
			uniqueScrollIds.map(
				async (id) => [id, await ctx.db.get(id)] as const,
			),
		),
		Promise.all(
			uniqueEncounters.map(({ attestationId }) =>
				loadCompleteOccurrenceMembers(ctx, attestationId),
			),
		),
		Promise.all(
			uniqueEncounters.map(({ attestationId }) =>
				getAttestation(attestationId),
			),
		),
	]);
	const sentencesById = new Map(prefetchedSentences);
	const scrollsById = new Map(prefetchedScrolls);

	const resolved = await Promise.all(
		uniqueEncounters.map(async (entry, index) => {
			const members = loadedMembers[index];
			if (!members) return null;
			const sentence =
				members.sentenceId === entry.sentenceId
					? (sentencesById.get(entry.sentenceId) ?? null)
					: await ctx.db.get(members.sentenceId);
			if (!sentence) return null;
			const scroll =
				sentence.scrollId === entry.scrollId
					? (scrollsById.get(entry.scrollId) ?? null)
					: await ctx.db.get(sentence.scrollId);
			if (!scroll || scroll.origin?.readingKey === ownerReadingKey) {
				return null;
			}
			return {
				attestationId: entry.attestationId,
				members,
				sentence,
				scroll,
				scrollLanguage: scroll.language ?? SCROLL_TARGET_LANGUAGE,
				attestation: loadedAttestations[index] ?? null,
			};
		}),
	);
	const surviving = resolved.filter((item) => item !== null);
	const originScrolls = new Map<Id<"scrolls">, Doc<"scrolls">>();
	for (const item of surviving) {
		if (item.scroll.origin && !originScrolls.has(item.scroll._id)) {
			originScrolls.set(item.scroll._id, item.scroll);
		}
	}
	const originByScrollId = new Map(
		await Promise.all(
			[...originScrolls.entries()].map(
				async ([scrollId, scroll]) =>
					[scrollId, await projectSourceOrigin(ctx, scroll)] as const,
			),
		),
	);
	const entries = surviving.flatMap((item) => {
		const origin = item.scroll.origin
			? (originByScrollId.get(item.scroll._id) ?? null)
			: ({ kind: "Scroll" } as const);
		return origin ? [{ ...item, origin }] : [];
	});
	return {
		entries,
		continueCursor: result.continueCursor,
		isDone: result.isDone,
	};
}

export function finalizeSourceContextPage(
	prepared: PreparedSourceContextPage,
	sentenceViews: readonly SentenceView[],
) {
	const page: SourceContextProjection[] = prepared.entries.map(
		(entry, index) => {
			const view = sentenceViews[index];
			if (!view) throw new Error("Expected projected Source Sentence.");
			const source = assembleOccurrenceSource(
				{
					attestationId: entry.attestationId,
					sentence: entry.sentence,
					scroll: entry.scroll,
					memberSegmentIndices: entry.members.memberSegmentIndices,
				},
				entry.origin,
				view.segments,
			);
			const realizedCase = occurrenceRealizedCase(
				entry.attestation?.valencyEvidence,
			);
			return {
				attestationId: entry.attestationId,
				...source,
				memberTexts: entry.members.memberTexts,
				...(realizedCase ? { realizedCase } : {}),
			};
		},
	);
	return {
		page,
		continueCursor: prepared.continueCursor,
		isDone: prepared.isDone,
	};
}

/**
 * One page of the Source Contexts this Visitor has encountered, newest
 * Encounter first. It pages the Visitor's own Encounters of the Reading, so
 * other Visitors' occurrences never leave a page empty.
 */
export async function loadSourceContextPage(
	ctx: QueryCtx,
	readingId: Id<"readings">,
	readingKey: string,
	visitorId: string,
	contextCursor?: string,
) {
	const getAttestation = memoized((id: Id<"attestations">) => ctx.db.get(id));
	const prepared = await prepareSourceContextPage(
		ctx,
		readingId,
		readingKey,
		visitorId,
		{ contextCursor, getAttestation },
	);
	const sentenceViews = await projectSentenceViewBatch(
		ctx,
		prepared.entries.map(({ sentence, scrollLanguage }) => ({
			sentence,
			targetLanguage: scrollLanguage,
		})),
		visitorId,
		{ getAttestation },
	);
	return finalizeSourceContextPage(prepared, sentenceViews);
}

/**
 * The case an occurrence's own complement took: the one bare-case slot no
 * member marks, which only an ADP Attestation records.
 */
function occurrenceRealizedCase(
	valencyEvidence: unknown,
): Dumrel.GovernedCase | undefined {
	if (!Array.isArray(valencyEvidence)) return undefined;
	for (const slot of valencyEvidence as {
		member?: unknown;
		complement?: { kind?: unknown };
		realizedCase?: unknown;
	}[])
		if (
			slot.member === null &&
			slot.complement?.kind === "Case" &&
			(slot.realizedCase === "Acc" ||
				slot.realizedCase === "Dat" ||
				slot.realizedCase === "Gen")
		)
			return slot.realizedCase;
	return undefined;
}
