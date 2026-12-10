import { isRecord } from "common-utils";
import type * as Dumrel from "dumrel/types";
import {
	type LocatedSelectionSpan,
	MAX_SENSE_HINTS,
	MAX_VISUAL_RESOLVED_ANCHORS,
	type PassageResolvedSpan,
} from "../../server/selectionTranslation";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { formatTranslationText } from "../modules/notes/knowledgeGloss";
import { loadVisitorSentenceStylesMap } from "../sentenceStyles";
import { loadStoredSegments } from "./storedSegments";
import { loadEncounteredSegmentIds } from "./visitorEncounters";

/** Lexical content classes prioritized for visual `<r id="N">` anchoring. */
const PRIMARY_CONTENT_KINDS = new Set([
	"NOUN",
	"VERB",
	"ADJ",
	"ADV",
	"PROPN",
	"INTJ",
]);
/** Pure closed-class glue excluded from visual `<r>` wrapping unless explicitly promoted. */
const EXCLUDED_VISUAL_KINDS = new Set(["DET", "PUNCT", "SPACE", "SYM"]);

type GlossRecord = {
	en?: string[];
	ru?: string[];
};

function extractGlossForLanguages(
	knowledge: unknown,
	languages: readonly Dumrel.TranslationLanguage[],
): GlossRecord | undefined {
	if (!isRecord(knowledge) || !isRecord(knowledge.translations))
		return undefined;
	const out: GlossRecord = {};
	let found = false;
	for (const language of languages) {
		const rawList = knowledge.translations[language];
		if (!Array.isArray(rawList) || rawList.length === 0) continue;
		const formatted = rawList
			.slice(0, 2)
			.map(formatTranslationText)
			.filter((text): text is string => text !== null);
		if (formatted.length > 0) {
			out[language] = formatted;
			found = true;
		}
	}
	return found ? out : undefined;
}

function anchorPriority(lemma: Doc<"lemmas">): number {
	if (lemma.family === "Locution" || lemma.family === "Saying") return 0;
	if (lemma.family === "Foreign") return 1;
	if (PRIMARY_CONTENT_KINDS.has(lemma.kind)) return 2;
	if (EXCLUDED_VISUAL_KINDS.has(lemma.kind)) return 9;
	return 3;
}

function displayKindOf(lemma: Doc<"lemmas">): string {
	return lemma.family === "Locution" ||
		lemma.family === "Saying" ||
		lemma.family === "Foreign"
		? lemma.family
		: lemma.kind;
}

type SegmentSpan = {
	readonly segment: Doc<"segments">;
	readonly start: number;
	readonly end: number;
};

function segmentSpansOf(segments: readonly Doc<"segments">[]): SegmentSpan[] {
	const ordered = [...segments].sort((a, b) => a.index - b.index);
	const out: SegmentSpan[] = [];
	let cursor = 0;
	for (const segment of ordered) {
		const start = cursor;
		cursor += segment.text.length;
		out.push({ segment, start, end: cursor });
	}
	return out;
}

/**
 * Merges consecutive member segment indices into one character span whenever
 * only non-ResolvableText (whitespace/punctuation) sits between them (e.g.
 * contiguous phrasemes like `keinen Korb bekommen`), while keeping genuinely
 * discontinuous members separate (`stimmst … zu`).
 */
function mergeContiguousWireSpans(
	allSpans: readonly SegmentSpan[],
	wireMemberIndices: readonly number[],
): { readonly start: number; readonly end: number }[] {
	if (wireMemberIndices.length === 0) return [];
	const byIndex = new Map(
		allSpans.map((entry) => [entry.segment.index, entry]),
	);
	const sorted = [...wireMemberIndices].sort((a, b) => a - b);
	const merged: { start: number; end: number }[] = [];

	for (let position = 0; position < sorted.length; position += 1) {
		const idx = sorted[position];
		if (idx === undefined) continue;
		const entry = byIndex.get(idx);
		if (!entry) continue;
		const previous = merged.at(-1);
		const prevIdx = position > 0 ? sorted[position - 1] : undefined;
		if (previous && prevIdx !== undefined) {
			const hasInterveningWord = allSpans.some(
				(other) =>
					other.segment.index > prevIdx &&
					other.segment.index < idx &&
					other.segment.kind === "ResolvableText",
			);
			if (!hasInterveningWord) {
				previous.end = Math.max(previous.end, entry.end);
				continue;
			}
		}
		merged.push({ start: entry.start, end: entry.end });
	}
	return merged;
}

type CandidateAttestation = {
	readonly sentenceId: Id<"sentences">;
	readonly sentenceIndex: number;
	readonly attestationId: Id<"attestations">;
	readonly orderedMembers: readonly SegmentSpan[];
	readonly allSpans: readonly SegmentSpan[];
	readonly locallyEncountered: boolean;
	readonly firstTargetOffset: number;
};

type SentenceSegmentsAndEncounters = {
	readonly sentence: Doc<"sentences">;
	readonly segments: readonly Doc<"segments">[];
	readonly encounteredSegmentIds: ReadonlySet<Id<"segments">>;
};

type EnrichedCandidate = CandidateAttestation & {
	readonly attestation: Doc<"attestations">;
	readonly reading: Doc<"readings">;
	readonly lemma: Doc<"lemmas">;
	readonly gloss: GlossRecord | undefined;
	readonly priority: number;
	readonly wireMembers: readonly SegmentSpan[];
	readonly surface: string;
	readonly definite: string | undefined;
};

function firstOverlapOffset(
	members: readonly SegmentSpan[],
	base: number,
	located: LocatedSelectionSpan,
): number {
	let first = Number.POSITIVE_INFINITY;
	for (const member of members) {
		const absStart = base + member.start;
		const absEnd = base + member.end;
		if (absEnd > located.rawStart && absStart < located.rawEnd) {
			first = Math.min(first, absStart);
		}
	}
	return first;
}

function collectSentenceCandidates(
	item: SentenceSegmentsAndEncounters,
	sentenceIndex: number,
	base: number,
	located: LocatedSelectionSpan,
): CandidateAttestation[] {
	const allSpans = segmentSpansOf(item.segments);
	const membersByAttestation = new Map<Id<"attestations">, SegmentSpan[]>();
	const encounteredAttestations = new Set<Id<"attestations">>();

	for (const entry of allSpans) {
		const attId = entry.segment.attestationMembership?.attestationId;
		if (!attId) continue;
		const list = membersByAttestation.get(attId) ?? [];
		list.push(entry);
		membersByAttestation.set(attId, list);
		if (item.encounteredSegmentIds.has(entry.segment._id)) {
			encounteredAttestations.add(attId);
		}
	}

	const result: CandidateAttestation[] = [];
	for (const [attestationId, members] of membersByAttestation) {
		const firstTargetOffset = firstOverlapOffset(members, base, located);
		if (!Number.isFinite(firstTargetOffset)) continue;
		result.push({
			sentenceId: item.sentence._id,
			sentenceIndex,
			attestationId,
			orderedMembers: members,
			allSpans,
			locallyEncountered: encounteredAttestations.has(attestationId),
			firstTargetOffset,
		});
	}
	return result;
}

function collectCandidateAttestations(
	items: readonly SentenceSegmentsAndEncounters[],
	located: LocatedSelectionSpan,
): CandidateAttestation[] {
	const candidates: CandidateAttestation[] = [];
	for (
		let sentenceIndex = 0;
		sentenceIndex < items.length;
		sentenceIndex += 1
	) {
		const item = items[sentenceIndex];
		const base = located.sentenceStarts[sentenceIndex];
		if (!item || base === undefined) continue;
		candidates.push(
			...collectSentenceCandidates(item, sentenceIndex, base, located),
		);
	}
	return candidates;
}

async function loadFamiliarReadingIds(
	ctx: QueryCtx,
	visitorId: string,
	candidates: readonly CandidateAttestation[],
	attestationsById: ReadonlyMap<
		Id<"attestations">,
		Doc<"attestations"> | null
	>,
	uniqueReadingIds: readonly Id<"readings">[],
): Promise<Set<Id<"readings">>> {
	const localReadingIds = new Set<Id<"readings">>();
	for (const candidate of candidates) {
		if (!candidate.locallyEncountered) continue;
		const readingId = attestationsById.get(
			candidate.attestationId,
		)?.readingId;
		if (readingId) localReadingIds.add(readingId);
	}
	const toCheck = uniqueReadingIds.filter((id) => !localReadingIds.has(id));
	const familiar = new Set<Id<"readings">>(localReadingIds);
	await Promise.all(
		toCheck.map(async (readingId) => {
			const [hit] = await ctx.db
				.query("visitorEncounters")
				.withIndex("by_visitor_id_and_reading_id", (q) =>
					q.eq("visitorId", visitorId).eq("readingId", readingId),
				)
				.take(1);
			if (hit) familiar.add(readingId);
		}),
	);
	return familiar;
}

async function loadCandidateLinguisticData(
	ctx: QueryCtx,
	visitorId: string,
	candidates: readonly CandidateAttestation[],
) {
	const uniqueAttestationIds = [
		...new Set(candidates.map((candidate) => candidate.attestationId)),
	];
	const attestationsById = new Map(
		await Promise.all(
			uniqueAttestationIds.map(
				async (id) => [id, await ctx.db.get(id)] as const,
			),
		),
	);

	const uniqueReadingIds = [
		...new Set(
			[...attestationsById.values()].flatMap((att) =>
				att ? [att.readingId] : [],
			),
		),
	];
	const [readingsById, familiarReadingIds] = await Promise.all([
		Promise.all(
			uniqueReadingIds.map(
				async (id) => [id, await ctx.db.get(id)] as const,
			),
		).then((pairs) => new Map(pairs)),
		loadFamiliarReadingIds(
			ctx,
			visitorId,
			candidates,
			attestationsById,
			uniqueReadingIds,
		),
	]);

	const metReadings = [...readingsById.values()].filter(
		(reading): reading is Doc<"readings"> =>
			reading !== null && familiarReadingIds.has(reading._id),
	);
	const uniqueLemmaIds = [
		...new Set(metReadings.map((reading) => reading.lemmaId)),
	];
	const [lemmasById, knowledgeByReadingKey] = await Promise.all([
		Promise.all(
			uniqueLemmaIds.map(
				async (id) => [id, await ctx.db.get(id)] as const,
			),
		).then((pairs) => new Map(pairs)),
		Promise.all(
			metReadings.map(async (reading) => {
				const doc = await ctx.db
					.query("accumulatedKnowledge")
					.withIndex("by_owner_reading_key", (q) =>
						q.eq("ownerReadingKey", reading.readingKey),
					)
					.unique();
				return [reading.readingKey, doc?.knowledge] as const;
			}),
		).then((pairs) => new Map(pairs)),
	]);

	return {
		attestationsById,
		readingsById,
		familiarReadingIds,
		lemmasById,
		knowledgeByReadingKey,
	};
}

function wireMembersForCandidate(
	candidate: CandidateAttestation,
	attestation: Doc<"attestations">,
	located: LocatedSelectionSpan,
): SegmentSpan[] {
	// ADR 0040: exclude an Owned article member from wire `<r>` tags so we
	// never split German contractions (`im`) or force articles into Russian,
	// while keeping ALL `orderedMembers` in client `anchors` for Scroll hover.
	const ownedArticlePos =
		attestation.articleEvidence?.kind === "Owned"
			? attestation.articleEvidence.member
			: null;
	const filtered =
		ownedArticlePos !== null && candidate.orderedMembers.length > 1
			? candidate.orderedMembers.filter(
					(_member, idx) => idx !== ownedArticlePos,
				)
			: candidate.orderedMembers;

	const base = located.sentenceStarts[candidate.sentenceIndex] ?? 0;
	return filtered.filter(
		(member) =>
			base + member.end > located.rawStart &&
			base + member.start < located.rawEnd,
	);
}

function enrichCandidates(
	candidates: readonly CandidateAttestation[],
	data: Awaited<ReturnType<typeof loadCandidateLinguisticData>>,
	located: LocatedSelectionSpan,
	into: readonly Dumrel.TranslationLanguage[],
): EnrichedCandidate[] {
	const enriched: EnrichedCandidate[] = [];
	for (const candidate of candidates) {
		const attestation = data.attestationsById.get(candidate.attestationId);
		if (!attestation) continue;
		const reading = data.readingsById.get(attestation.readingId);
		if (!reading || !data.familiarReadingIds.has(reading._id)) continue;
		const lemma = data.lemmasById.get(reading.lemmaId);
		if (!lemma) continue;

		const wireMembers = wireMembersForCandidate(
			candidate,
			attestation,
			located,
		);
		if (wireMembers.length === 0) continue;

		enriched.push({
			...candidate,
			attestation,
			reading,
			lemma,
			gloss: extractGlossForLanguages(
				data.knowledgeByReadingKey.get(reading.readingKey),
				into,
			),
			priority: anchorPriority(lemma),
			wireMembers,
			surface: wireMembers.map((member) => member.segment.text).join(" "),
			definite:
				attestation.articleEvidence?.kind === "Hidden"
					? "Def (hidden article)"
					: undefined,
		});
	}
	return enriched;
}

function selectVisualAnchors(enriched: readonly EnrichedCandidate[]): {
	readonly chosenVisual: EnrichedCandidate[];
	readonly overflowOrFiltered: EnrichedCandidate[];
} {
	const localVisualEligible = enriched
		.filter(
			(candidate) =>
				candidate.locallyEncountered &&
				!EXCLUDED_VISUAL_KINDS.has(candidate.lemma.kind),
		)
		.sort((a, b) =>
			a.priority !== b.priority
				? a.priority - b.priority
				: a.firstTargetOffset - b.firstTargetOffset,
		);

	// Guard ADR 0035 `fusionGroup` exclusivity: never split one fusionGroup
	// across two visual `<r>` tags.
	const claimedFusionGroups = new Set<string>();
	const chosenVisual: EnrichedCandidate[] = [];
	const overflowOrFiltered: EnrichedCandidate[] = [];

	for (const candidate of localVisualEligible) {
		const fusionKeys = candidate.wireMembers
			.map((member) =>
				member.segment.fusionGroup !== undefined
					? `${candidate.sentenceId}:${member.segment.fusionGroup}`
					: null,
			)
			.filter((key): key is string => key !== null);
		const collidesFusion = fusionKeys.some((key) =>
			claimedFusionGroups.has(key),
		);
		if (
			chosenVisual.length < MAX_VISUAL_RESOLVED_ANCHORS &&
			!collidesFusion
		) {
			chosenVisual.push(candidate);
			for (const key of fusionKeys) claimedFusionGroups.add(key);
		} else {
			overflowOrFiltered.push(candidate);
		}
	}

	// Sort chosen visual anchors in reading order so IDs read `"1"`, `"2"`, … left-to-right.
	chosenVisual.sort((a, b) => a.firstTargetOffset - b.firstTargetOffset);
	return { chosenVisual, overflowOrFiltered };
}

function buildVisualAnchorPayloads(chosenVisual: readonly EnrichedCandidate[]) {
	const resolvedSpansBySentence = new Map<number, PassageResolvedSpan[]>();
	const resolved: {
		id: string;
		lemma: string;
		kind: string;
		sense?: string;
		definite?: string;
		gloss?: GlossRecord;
	}[] = [];
	const anchors: {
		id: string;
		sentenceId: Id<"sentences">;
		attestationId: Id<"attestations">;
		memberSegmentIndices: number[];
		lemma: string;
		surface: string;
	}[] = [];

	chosenVisual.forEach((candidate, index) => {
		const id = String(index + 1);
		const spans = mergeContiguousWireSpans(
			candidate.allSpans,
			candidate.wireMembers.map((member) => member.segment.index),
		);
		const list = resolvedSpansBySentence.get(candidate.sentenceIndex) ?? [];
		for (const span of spans) {
			list.push({ id, start: span.start, end: span.end });
		}
		resolvedSpansBySentence.set(candidate.sentenceIndex, list);

		resolved.push({
			id,
			lemma: candidate.lemma.canonicalForm,
			kind: displayKindOf(candidate.lemma),
			...(candidate.reading.emojiDescription
				? { sense: candidate.reading.emojiDescription }
				: {}),
			...(candidate.definite ? { definite: candidate.definite } : {}),
			...(candidate.gloss ? { gloss: candidate.gloss } : {}),
		});
		anchors.push({
			id,
			sentenceId: candidate.sentenceId,
			attestationId: candidate.attestationId,
			memberSegmentIndices: candidate.orderedMembers.map(
				(member) => member.segment.index,
			),
			lemma: candidate.lemma.canonicalForm,
			surface: candidate.surface,
		});
	});

	return { resolvedSpansBySentence, resolved, anchors };
}

function buildSenseHints(
	enriched: readonly EnrichedCandidate[],
	chosenVisual: readonly EnrichedCandidate[],
	overflowOrFiltered: readonly EnrichedCandidate[],
) {
	const chosenAttestationIds = new Set(
		chosenVisual.map((candidate) => candidate.attestationId),
	);
	const hintPool = [
		...overflowOrFiltered,
		...enriched.filter(
			(candidate) =>
				!chosenAttestationIds.has(candidate.attestationId) &&
				!overflowOrFiltered.includes(candidate) &&
				!EXCLUDED_VISUAL_KINDS.has(candidate.lemma.kind),
		),
	]
		.filter(
			(candidate) =>
				candidate.gloss !== undefined ||
				candidate.reading.emojiDescription !== undefined ||
				candidate.definite !== undefined,
		)
		.sort((a, b) =>
			a.priority !== b.priority
				? a.priority - b.priority
				: a.firstTargetOffset - b.firstTargetOffset,
		);

	const seenHintKeys = new Set<string>();
	const senseHints: {
		surface: string;
		lemma: string;
		kind: string;
		sense?: string;
		definite?: string;
		gloss?: GlossRecord;
	}[] = [];
	for (const candidate of hintPool) {
		if (senseHints.length >= MAX_SENSE_HINTS) break;
		const dedupeKey = `${candidate.surface.toLowerCase()}:${candidate.reading.readingKey}`;
		if (seenHintKeys.has(dedupeKey)) continue;
		seenHintKeys.add(dedupeKey);
		senseHints.push({
			surface: candidate.surface,
			lemma: candidate.lemma.canonicalForm,
			kind: displayKindOf(candidate.lemma),
			...(candidate.reading.emojiDescription
				? { sense: candidate.reading.emojiDescription }
				: {}),
			...(candidate.definite ? { definite: candidate.definite } : {}),
			...(candidate.gloss ? { gloss: candidate.gloss } : {}),
		});
	}
	return senseHints;
}

/**
 * Loads Visitor inline styles (`bold`/`italic`) and locally encountered vs
 * familiar occurrences overlapping `<target>`, producing visual `<r id="N">`
 * spans + silent `senseHints` for `translate.selection`.
 */
export async function loadDecoratedSelectionContext(
	ctx: QueryCtx,
	{
		visitorId,
		containing,
		located,
		into,
	}: {
		readonly visitorId: string;
		readonly containing: readonly Doc<"sentences">[];
		readonly located: LocatedSelectionSpan;
		readonly into: readonly Dumrel.TranslationLanguage[];
	},
) {
	const sentenceIds = containing.map((sentence) => sentence._id);
	const [stylesBySentence, sentenceSegmentsAndEncounters] = await Promise.all(
		[
			loadVisitorSentenceStylesMap(ctx, visitorId, sentenceIds),
			Promise.all(
				containing.map(async (sentence) => {
					const [segments, encounteredSegmentIds] = await Promise.all(
						[
							loadStoredSegments(ctx, sentence._id),
							loadEncounteredSegmentIds(ctx, {
								visitorId,
								sentenceId: sentence._id,
							}),
						],
					);
					return { sentence, segments, encounteredSegmentIds };
				}),
			),
		],
	);

	const candidates = collectCandidateAttestations(
		sentenceSegmentsAndEncounters,
		located,
	);
	if (candidates.length === 0) {
		return {
			stylesBySentence,
			resolvedSpansBySentence: new Map<number, PassageResolvedSpan[]>(),
			resolved: [],
			senseHints: [],
			anchors: [],
		};
	}

	const linguisticData = await loadCandidateLinguisticData(
		ctx,
		visitorId,
		candidates,
	);
	const enriched = enrichCandidates(
		candidates,
		linguisticData,
		located,
		into,
	);
	const { chosenVisual, overflowOrFiltered } = selectVisualAnchors(enriched);
	const { resolvedSpansBySentence, resolved, anchors } =
		buildVisualAnchorPayloads(chosenVisual);
	const senseHints = buildSenseHints(
		enriched,
		chosenVisual,
		overflowOrFiltered,
	);

	return {
		stylesBySentence,
		resolvedSpansBySentence,
		resolved,
		senseHints,
		anchors,
	};
}
