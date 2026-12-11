import type { Infer } from "convex/values";
import type * as Dumling from "dumling/types";
import { foldedCanonicalForm } from "../../server/linguisticIdentity";
import {
	parseSupportedAttestation,
	parseSupportedReading,
} from "../../server/operationalParsing";
import {
	encounterSentenceOf,
	MAX_SEGMENTS_PER_SENTENCE,
} from "../../server/storedSegments";
import type { ScrollLanguage } from "../../shared/supported-target-language";
import { isSupportedTargetLanguage } from "../../shared/supported-target-language";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type {
	articleEvidenceValidator,
	attestationMemberValidator,
	fusionValidator,
} from "./coreValidators";
import { loadStoredSegments } from "./storedSegments";
import {
	type AttestationEvidenceField,
	attestationEvidenceFieldNames,
	type StoredAttestationEvidence,
	type StoredAttestationValue,
	type StoredFeatureSet,
	type StoredLemmaValue,
	type StoredPlainLemma,
	type StoredPlainSurface,
	type StoredSurfaceSpelling,
	type StoredSurfaceValue,
} from "./validators";

type ServerCtx = QueryCtx | MutationCtx;

type PlainLemmaRecord = {
	readonly language: ScrollLanguage;
	readonly family: string;
	readonly kind: string;
	readonly canonicalForm: string;
	readonly coreFeatures: unknown;
};

type LemmaRecord = PlainLemmaRecord & {
	readonly syncretic?: readonly string[];
	readonly syncretized?: readonly PlainLemmaRecord[];
};

type SurfaceSpellingInput =
	| { readonly kind: "Canonical" }
	| {
			readonly kind: "Variant";
			readonly variantTags: readonly (
				| "Licensed"
				| "Historical"
				| "Regional"
				| "Expressive"
			)[];
	  };

type PlainSurfaceRecord = {
	readonly language: ScrollLanguage;
	readonly normalizedSurface: string;
	readonly spelling: SurfaceSpellingInput;
	readonly surfaceFeatures: unknown;
	readonly inflectionalFeatures?: unknown;
	readonly lemma?: LemmaRecord;
};

type SyncretizedSurfaceRecord = {
	readonly language: ScrollLanguage;
	readonly normalizedSurface: string;
	readonly spelling: SurfaceSpellingInput;
	readonly surfaceFeatures: unknown;
	readonly inflectionalFeatures?: unknown;
	readonly lemma: LemmaRecord;
};

type SurfaceRecord = PlainSurfaceRecord & {
	readonly syncretic?: readonly string[];
	readonly syncretized?: readonly SyncretizedSurfaceRecord[];
};

/** A Foreign Reading has no Emoji Description (ADR 0045). */
type ReadingRecord =
	| { readonly readingKey: string; readonly emojiDescription?: string }
	| { readonly unitKind: "Reading"; readonly emojiDescription?: string }
	| { readonly emojiDescription: string | undefined };

function cloneFeatureBag(bag: unknown): StoredFeatureSet {
	if (typeof bag !== "object" || bag === null || Array.isArray(bag)) {
		return {};
	}
	return Object.fromEntries(
		Object.entries(bag as Record<string, unknown>).map(([name, value]) => [
			name,
			Array.isArray(value) ? [...value] : value,
		]),
	) as StoredFeatureSet;
}

function cloneNullableFeatureBag(bag: unknown): StoredFeatureSet | null {
	if (bag === null) return null;
	return cloneFeatureBag(bag);
}

function cloneSpelling(spelling: SurfaceSpellingInput): StoredSurfaceSpelling {
	return spelling.kind === "Variant"
		? { kind: "Variant", variantTags: [...spelling.variantTags] }
		: { kind: "Canonical" };
}

function clonePlainLemma(lemma: PlainLemmaRecord): StoredPlainLemma {
	return {
		unitKind: "Lemma",
		language: lemma.language,
		family: lemma.family,
		kind: lemma.kind,
		canonicalForm: lemma.canonicalForm,
		coreFeatures: cloneFeatureBag(lemma.coreFeatures),
	};
}

/**
 * Extracts mutable ADR 0046 Syncretism fields (`syncretic` / `syncretized`) for
 * a Lemma DB row or Convex transport payload.
 */
export function lemmaSyncretismFields(lemma: {
	readonly canonicalForm: string;
	readonly syncretic?: readonly string[];
	readonly syncretized?: readonly PlainLemmaRecord[];
}): {
	syncretic?: string[];
	syncretized?: StoredPlainLemma[];
} {
	return {
		...(lemma.syncretic === undefined
			? {}
			: { syncretic: [...lemma.syncretic] }),
		...(lemma.syncretized === undefined
			? {}
			: { syncretized: lemma.syncretized.map(clonePlainLemma) }),
	};
}

function clonePlainSurface(
	surface: SyncretizedSurfaceRecord,
): StoredPlainSurface {
	return {
		unitKind: "Surface",
		language: surface.language,
		normalizedSurface: surface.normalizedSurface,
		spelling: cloneSpelling(surface.spelling),
		surfaceFeatures: cloneNullableFeatureBag(surface.surfaceFeatures),
		...(surface.inflectionalFeatures === undefined
			? {}
			: {
					inflectionalFeatures: cloneNullableFeatureBag(
						surface.inflectionalFeatures,
					),
				}),
		lemma: lemmaValue(surface.lemma),
	};
}

/**
 * Extracts mutable ADR 0046 Syncretism fields (`syncretic` / `syncretized`) for
 * a Surface DB row or Convex transport payload.
 */
function surfaceSyncretismFields(surface: {
	readonly normalizedSurface: string;
	readonly syncretic?: readonly string[];
	readonly syncretized?: readonly SyncretizedSurfaceRecord[];
}): {
	syncretic?: string[];
	syncretized?: StoredPlainSurface[];
} {
	return {
		...(surface.syncretic === undefined
			? {}
			: { syncretic: [...surface.syncretic] }),
		...(surface.syncretized === undefined
			? {}
			: { syncretized: surface.syncretized.map(clonePlainSurface) }),
	};
}

export function lemmaTableFields(
	lemma: {
		readonly language: ScrollLanguage;
		readonly family: Doc<"lemmas">["family"];
		readonly kind: Doc<"lemmas">["kind"];
		readonly canonicalForm: string;
		readonly coreFeatures: unknown;
		readonly syncretic?: readonly string[];
		readonly syncretized?: readonly PlainLemmaRecord[];
	},
	lemmaKey: string,
) {
	return {
		lemmaKey,
		language: lemma.language,
		family: lemma.family,
		kind: lemma.kind,
		canonicalForm: lemma.canonicalForm,
		foldedCanonicalForm: foldedCanonicalForm(lemma),
		coreFeatures: lemma.coreFeatures,
		...lemmaSyncretismFields(lemma),
	};
}

export function surfaceTableFields(
	surface: {
		readonly language: ScrollLanguage;
		readonly normalizedSurface: string;
		readonly spelling: SurfaceSpellingInput;
		readonly surfaceFeatures: unknown;
		readonly inflectionalFeatures?: unknown;
		readonly syncretic?: readonly string[];
		readonly syncretized?: readonly SyncretizedSurfaceRecord[];
	},
	surfaceKey: string,
	lemmaId: Id<"lemmas">,
) {
	return {
		surfaceKey,
		lemmaId,
		language: surface.language,
		normalizedSurface: surface.normalizedSurface,
		spelling: cloneSpelling(surface.spelling),
		surfaceFeatures: surface.surfaceFeatures,
		...(surface.inflectionalFeatures === undefined
			? {}
			: { inflectionalFeatures: surface.inflectionalFeatures }),
		...surfaceSyncretismFields(surface),
	};
}

export function lemmaValue(lemma: LemmaRecord): StoredLemmaValue {
	return {
		...clonePlainLemma(lemma),
		...lemmaSyncretismFields(lemma),
	};
}

export function surfaceValue(
	surface: SurfaceRecord,
	lemma: LemmaRecord,
): StoredSurfaceValue {
	return {
		unitKind: "Surface",
		language: surface.language,
		normalizedSurface: surface.normalizedSurface,
		spelling: cloneSpelling(surface.spelling),
		surfaceFeatures: cloneNullableFeatureBag(surface.surfaceFeatures),
		...(surface.inflectionalFeatures === undefined
			? {}
			: {
					inflectionalFeatures: cloneNullableFeatureBag(
						surface.inflectionalFeatures,
					),
				}),
		lemma: lemmaValue(lemma),
		...surfaceSyncretismFields(surface),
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

type FusionInput = {
	readonly spelling: string;
	readonly components: readonly {
		readonly span: string;
		readonly surface: string;
	}[];
};

type AttestationMemberInput =
	| {
			readonly attested: string;
			readonly orthography: "Standard" | "Typo" | "Shorthand";
	  }
	| {
			readonly attested: string;
			readonly orthography: "Fused";
			readonly fusion: FusionInput;
			readonly component: number;
	  };

type ArticleEvidenceInput =
	| { readonly kind: "Owned"; readonly member: number }
	| { readonly kind: "Shared"; readonly article: AttestationMemberInput }
	| {
			readonly kind: "Hidden";
			readonly fusion: FusionInput;
			readonly component: number;
	  };

type AttestationEvidenceSource = {
	readonly realizationCoverage: "Full" | "Partial";
} & {
	readonly [K in AttestationEvidenceField]?: unknown;
};

function cloneFusion(fusion: FusionInput): Infer<typeof fusionValidator> {
	return {
		spelling: fusion.spelling,
		components: fusion.components.map(({ span, surface }) => ({
			span,
			surface,
		})),
	};
}

function cloneAttestationMember(
	member: AttestationMemberInput,
): Infer<typeof attestationMemberValidator> {
	return member.orthography === "Fused"
		? {
				attested: member.attested,
				orthography: member.orthography,
				fusion: cloneFusion(member.fusion),
				component: member.component,
			}
		: {
				attested: member.attested,
				orthography: member.orthography,
			};
}

function cloneArticleEvidence(
	evidence: ArticleEvidenceInput,
): Infer<typeof articleEvidenceValidator> {
	switch (evidence.kind) {
		case "Owned":
			return { kind: "Owned", member: evidence.member };
		case "Shared":
			return {
				kind: "Shared",
				article: cloneAttestationMember(evidence.article),
			};
		case "Hidden":
			return {
				kind: "Hidden",
				fusion: cloneFusion(evidence.fusion),
				component: evidence.component,
			};
	}
}

const cloneAttestationEvidenceField: {
	readonly [K in AttestationEvidenceField]: (
		value: unknown,
	) => Exclude<StoredAttestationEvidence[K], undefined>;
} = {
	articleEvidence: (value) =>
		value === null
			? null
			: cloneArticleEvidence(value as ArticleEvidenceInput),
	expletiveEvidence: (value) => value,
	valencyEvidence: (value) => value,
	auxiliaryEvidence: (value) =>
		(
			value as readonly {
				readonly canonicalForm: string;
				readonly emojiDescription: string;
			}[]
		).map(({ canonicalForm, emojiDescription }) => ({
			canonicalForm,
			emojiDescription,
		})),
};

/**
 * Extracts every Attestation evidence field defined in `attestationEvidenceFields`
 * into a mutable Convex-ready object, omitting `undefined` keys.
 */
function attestationEvidenceValues(
	source: AttestationEvidenceSource,
): StoredAttestationEvidence {
	const out: Record<string, unknown> = {};
	for (const field of attestationEvidenceFieldNames) {
		const value = source[field];
		if (value !== undefined) {
			out[field] = cloneAttestationEvidenceField[field](value);
		}
	}
	return out as StoredAttestationEvidence;
}

export function attestationTableFields(
	attestation: AttestationEvidenceSource,
	surfaceId: Id<"surfaces">,
	readingId: Id<"readings">,
) {
	return {
		...attestationEvidenceValues(attestation),
		surfaceId,
		readingId,
		realizationCoverage: attestation.realizationCoverage,
	};
}

export function attestationValue(
	attestation: Dumling.Attestation | StoredAttestationValue,
): StoredAttestationValue {
	return {
		unitKind: "Attestation",
		members: attestation.members.map(cloneAttestationMember),
		realizationCoverage: attestation.realizationCoverage,
		...attestationEvidenceValues(attestation),
		surface: surfaceValue(attestation.surface, attestation.surface.lemma),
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
		...attestationEvidenceValues(attestation),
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
