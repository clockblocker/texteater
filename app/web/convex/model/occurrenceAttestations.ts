import {
	parseSupportedAttestation,
	parseSupportedReading,
} from "../../server/operationalParsing";
import {
	encounterSentenceOf,
	MAX_SEGMENTS_PER_SENTENCE,
} from "../../server/storedSegments";
import { sharedLanguageAdapter } from "../../shared/languages/registry";
import type { ScrollLanguage } from "../../shared/supported-target-language";
import { isSupportedTargetLanguage } from "../../shared/supported-target-language";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { loadStoredSegments } from "./storedSegments";
import type { StoredSurfaceSpelling } from "./validators";

type ServerCtx = QueryCtx | MutationCtx;

type LemmaRecord = {
	language: ScrollLanguage;
	family: string;
	kind: string;
	canonicalForm: string;
	coreFeatures: unknown;
};

type SurfaceRecord = {
	language: ScrollLanguage;
	normalizedSurface: string;
	spelling: StoredSurfaceSpelling;
	surfaceFeatures: unknown;
	inflectionalFeatures?: unknown;
};

/** A Foreign Reading has no Emoji Description (ADR 0045). */
type ReadingRecord = { emojiDescription?: string };

export function lemmaValue(lemma: LemmaRecord) {
	return {
		unitKind: "Lemma" as const,
		language: lemma.language,
		family: lemma.family,
		kind: lemma.kind,
		canonicalForm: lemma.canonicalForm,
		coreFeatures: lemma.coreFeatures,
	};
}

export function surfaceValue(surface: SurfaceRecord, lemma: LemmaRecord) {
	return {
		unitKind: "Surface" as const,
		language: surface.language,
		normalizedSurface: surface.normalizedSurface,
		spelling: surface.spelling,
		surfaceFeatures: surface.surfaceFeatures,
		...(surface.inflectionalFeatures === undefined
			? {}
			: { inflectionalFeatures: surface.inflectionalFeatures }),
		lemma: lemmaValue(lemma),
	};
}

export function readingValue(reading: ReadingRecord, lemma: LemmaRecord) {
	return {
		unitKind: "Reading" as const,
		lemma: lemmaValue(lemma),
		...(reading.emojiDescription === undefined
			? {}
			: { emojiDescription: reading.emojiDescription }),
	};
}

export async function loadCompleteOccurrenceMembers(
	ctx: ServerCtx,
	attestationId: Id<"attestations">,
): Promise<{
	readonly sentenceId: Id<"sentences">;
	readonly memberSegmentIndices: number[];
	readonly memberTexts: string[];
} | null> {
	const segments = await ctx.db
		.query("segments")
		.withIndex("by_attestation_id", (q) =>
			q.eq("attestationMembership.attestationId", attestationId),
		)
		.take(MAX_SEGMENTS_PER_SENTENCE + 1);
	if (segments.length === 0) return null;
	if (segments.length > MAX_SEGMENTS_PER_SENTENCE) {
		throw new Error("Occurrence Attestation has too many members.");
	}
	const sentenceId = segments[0]?.sentenceId;
	if (
		!sentenceId ||
		segments.some((segment) => segment.sentenceId !== sentenceId)
	) {
		return null;
	}
	const orderedSegments = [...segments].sort(
		(left, right) => left.index - right.index,
	);
	return {
		sentenceId,
		memberSegmentIndices: orderedSegments.map(({ index }) => index),
		memberTexts: orderedSegments.map(({ text }) => text),
	};
}

export type AttestationCore = ReturnType<typeof assembleAttestationCore>;

/**
 * Validates and builds the occurrence core (attestation, surface, reading,
 * lemma, ordered members, parsed public attestation/reading) without loading
 * the sentence or its sibling segments.
 */
export function assembleAttestationCore(input: {
	readonly attestation: Doc<"attestations">;
	readonly surface: Doc<"surfaces">;
	readonly reading: Doc<"readings">;
	readonly lemma: Doc<"lemmas">;
	readonly members: readonly Doc<"segments">[];
}) {
	const { attestation, surface, reading, lemma, members } = input;
	if (surface.lemmaId !== reading.lemmaId) {
		throw new Error(
			"Attestation Surface and Reading must share one Lemma.",
		);
	}
	if (members.length === 0) {
		throw new Error(
			"An Attestation must have at least one member Segment.",
		);
	}
	if (members.length > MAX_SEGMENTS_PER_SENTENCE) {
		throw new Error(
			`An Attestation may contain at most ${MAX_SEGMENTS_PER_SENTENCE} member Segments.`,
		);
	}
	const orderedMembers = [...members].sort(
		(left, right) => left.index - right.index,
	);
	const sentenceId = orderedMembers[0]?.sentenceId;
	if (!sentenceId) {
		throw new Error("An Attestation member must belong to a Sentence.");
	}
	for (const member of orderedMembers) {
		if (
			member.sentenceId !== sentenceId ||
			member.kind !== "ResolvableText" ||
			member.attestationMembership?.attestationId !== attestation._id
		) {
			throw new Error(
				"Attestation members must be ResolvableText Segments from one Sentence.",
			);
		}
	}
	const memberSegmentIndices = orderedMembers.map(({ index }) => index);
	const publicAttestation = {
		unitKind: "Attestation" as const,
		members: orderedMembers.map(attestationMemberOf),
		realizationCoverage: attestation.realizationCoverage,
		...(!sharedLanguageAdapter(lemma.language)?.expletivePronoun ||
		attestation.expletiveEvidence === undefined
			? {}
			: { expletiveEvidence: attestation.expletiveEvidence }),
		...(attestation.valencyEvidence === undefined
			? {}
			: { valencyEvidence: attestation.valencyEvidence }),
		...(attestation.articleEvidence === undefined
			? {}
			: { articleEvidence: attestation.articleEvidence }),
		surface: surfaceValue(surface, lemma),
	};
	return {
		attestation,
		surface,
		reading,
		lemma,
		sentenceId,
		members: orderedMembers,
		memberSegmentIndices,
		publicAttestation: parseSupportedAttestation(publicAttestation),
		publicReading: parseSupportedReading(readingValue(reading, lemma)),
	};
}

/** Loads the occurrence core without reading the Sentence or all its Segments. */
export async function loadAttestationCore(
	ctx: ServerCtx,
	attestationId: Id<"attestations">,
): Promise<AttestationCore | null> {
	const attestation = await ctx.db.get(attestationId);
	if (!attestation) return null;

	const [surface, reading, members] = await Promise.all([
		ctx.db.get(attestation.surfaceId),
		ctx.db.get(attestation.readingId),
		ctx.db
			.query("segments")
			.withIndex("by_attestation_id", (q) =>
				q.eq("attestationMembership.attestationId", attestationId),
			)
			.take(MAX_SEGMENTS_PER_SENTENCE + 1),
	]);
	if (!surface || !reading) return null;
	if (surface.lemmaId !== reading.lemmaId) {
		throw new Error(
			"Attestation Surface and Reading must share one Lemma.",
		);
	}
	const lemma = await ctx.db.get(surface.lemmaId);
	if (!lemma) return null;
	return assembleAttestationCore({
		attestation,
		surface,
		reading,
		lemma,
		members,
	});
}

/** Completes an occurrence aggregate from a validated core and its Sentence. */
export async function buildOccurrenceFromCore(
	ctx: ServerCtx,
	core: AttestationCore,
	knownSentence?: Doc<"sentences">,
	knownSegments?: readonly Doc<"segments">[],
) {
	const sentence = knownSentence ?? (await ctx.db.get(core.sentenceId));
	if (!sentence) return null;
	if (!isSupportedTargetLanguage(sentence.language))
		throw new Error(
			`Unsupported occurrence language: ${sentence.language ?? "unknown"}.`,
		);
	const sentenceSegments =
		knownSegments ?? (await loadStoredSegments(ctx, core.sentenceId));
	const orderedSentenceSegments = [...sentenceSegments].sort(
		(left, right) => left.index - right.index,
	);
	const sentenceValue = encounterSentenceOf({
		sentenceId: core.sentenceId,
		language: sentence.language,
		segments: orderedSentenceSegments,
	});
	const encounter = {
		sentence: {
			...sentenceValue,
			segments: sentenceValue.segments.map(({ kind, text }) => ({
				kind,
				text,
			})),
		},
		target: {
			family: core.lemma.family,
			kind: core.lemma.kind,
			memberSegmentIndices: core.memberSegmentIndices,
		},
	};
	return {
		attestation: core.attestation,
		surface: core.surface,
		reading: core.reading,
		lemma: core.lemma,
		sentence,
		members: core.members,
		segments: orderedSentenceSegments,
		memberSegmentIndices: core.memberSegmentIndices,
		encounter,
		publicAttestation: core.publicAttestation,
		publicReading: core.publicReading,
	};
}

/**
 * Loads and validates every record needed to reconstruct one occurrence.
 * Keep this aggregate inferred until callers converge on a stable subset that
 * earns an explicit `ResolvedOccurrenceFor` interface.
 */
export async function loadOccurrenceAttestation(
	ctx: ServerCtx,
	attestationId: Id<"attestations">,
) {
	const attestation = await ctx.db.get(attestationId);
	if (!attestation) return null;

	const [surface, reading, members] = await Promise.all([
		ctx.db.get(attestation.surfaceId),
		ctx.db.get(attestation.readingId),
		ctx.db
			.query("segments")
			.withIndex("by_attestation_id", (q) =>
				q.eq("attestationMembership.attestationId", attestationId),
			)
			.take(MAX_SEGMENTS_PER_SENTENCE + 1),
	]);
	if (!surface || !reading) return null;
	if (surface.lemmaId !== reading.lemmaId) {
		throw new Error(
			"Attestation Surface and Reading must share one Lemma.",
		);
	}
	const firstSentenceId =
		members.length > 0 && members.length <= MAX_SEGMENTS_PER_SENTENCE
			? members[0]?.sentenceId
			: undefined;
	const [lemma, prefetchedSentence, prefetchedSegments] = firstSentenceId
		? await Promise.all([
				ctx.db.get(surface.lemmaId),
				ctx.db.get(firstSentenceId),
				loadStoredSegments(ctx, firstSentenceId),
			])
		: [await ctx.db.get(surface.lemmaId), null, null];
	if (!lemma) return null;
	const core = assembleAttestationCore({
		attestation,
		surface,
		reading,
		lemma,
		members,
	});
	const sameSentence = firstSentenceId === core.sentenceId;
	return buildOccurrenceFromCore(
		ctx,
		core,
		sameSentence && prefetchedSentence ? prefetchedSentence : undefined,
		sameSentence && prefetchedSegments ? prefetchedSegments : undefined,
	);
}

/**
 * The Attestation member a member Segment realizes, attested as its own
 * letters. A `Fused` member also names its Fusion and component (ADR 0035).
 */
function attestationMemberOf(segment: Doc<"segments">) {
	const membership = segment.attestationMembership;
	if (!membership)
		throw new Error("An Attestation member Segment has no membership.");
	if (membership.orthography !== "Fused")
		return { attested: segment.text, orthography: membership.orthography };
	const { fusion, component } = membership;
	if (!fusion || component === undefined)
		throw new Error("A Fused member stores its Fusion and component.");
	return {
		attested: segment.text,
		orthography: membership.orthography,
		fusion,
		component,
	};
}
