import {
	adpositionReadingMeta,
	extractEncounterFacets,
	type GrammarConceptFusionLike,
} from "dumcorpus/grammar-concepts";
import { MAX_SEGMENTS_PER_SENTENCE } from "../../server/storedSegments";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export type PreloadedFacetOccurrence = {
	readonly attestation: Doc<"attestations">;
	readonly surface: Doc<"surfaces">;
	readonly lemma: Doc<"lemmas">;
	readonly reading: Doc<"readings">;
	readonly fusions: readonly GrammarConceptFusionLike[];
};

function extractFusionsFromMembers(
	members: readonly Doc<"segments">[],
): readonly GrammarConceptFusionLike[] {
	const fusions: GrammarConceptFusionLike[] = [];
	const seen = new Set<string>();
	for (const member of members) {
		const membership = member.attestationMembership;
		if (membership?.orthography !== "Fused" || !membership.fusion) continue;
		const key = `${membership.fusion.spelling}:${membership.fusion.components.map((c) => c.surface).join("+")}`;
		if (seen.has(key)) continue;
		seen.add(key);
		fusions.push(membership.fusion);
	}
	return fusions;
}

/** Loads the shared dictionary & member evidence once per occurrence commit/advance batch. */
export async function loadFacetOccurrenceContext(
	ctx: MutationCtx,
	attestationId: Id<"attestations">,
	known?: {
		readonly attestation?: Doc<"attestations">;
		readonly surface?: Doc<"surfaces">;
		readonly lemma?: Doc<"lemmas">;
		readonly reading?: Doc<"readings">;
		readonly members?: readonly Doc<"segments">[];
	},
): Promise<PreloadedFacetOccurrence | null> {
	const attestation = known?.attestation ?? (await ctx.db.get(attestationId));
	if (!attestation) return null;

	const surface = known?.surface ?? (await ctx.db.get(attestation.surfaceId));
	const reading = known?.reading ?? (await ctx.db.get(attestation.readingId));
	const memberSegments: readonly Doc<"segments">[] =
		known?.members ??
		(await ctx.db
			.query("segments")
			.withIndex("by_attestation_id", (q) =>
				q.eq("attestationMembership.attestationId", attestationId),
			)
			.take(MAX_SEGMENTS_PER_SENTENCE + 1));
	if (!surface || !reading) return null;
	const lemma: Doc<"lemmas"> | null =
		known?.lemma ?? (await ctx.db.get(surface.lemmaId));
	if (!lemma) return null;

	return {
		attestation,
		surface,
		lemma,
		reading,
		fusions: extractFusionsFromMembers(memberSegments),
	};
}

function isTwoWayAdpLemma(lemma: Doc<"lemmas">): boolean {
	return (
		adpositionReadingMeta({
			language: lemma.language,
			family: lemma.family,
			kind: lemma.kind,
			canonicalForm: lemma.canonicalForm,
		})?.isTwoWayAdp === true
	);
}

function readAuxiliaryEvidence(attestation: Doc<"attestations">) {
	const raw = (
		attestation as unknown as {
			readonly auxiliaryEvidence?: readonly {
				readonly canonicalForm: string;
				readonly emojiDescription?: string;
			}[];
		}
	).auxiliaryEvidence;
	return Array.isArray(raw) ? raw : undefined;
}

function readRealizedValency(attestation: Doc<"attestations">) {
	const raw = attestation.realizedValencyPattern;
	if (!Array.isArray(raw) || raw.length === 0) return undefined;
	return [
		raw as readonly {
			readonly kind: string;
			readonly governedCase?: string;
			readonly preposition?: { readonly canonicalForm: string };
		}[],
	];
}

/**
 * Replaces the bounded (`<= 8`) inverse-index facet rows for one Visitor
 * Encounter (ADR 0060). Safe to call repeatedly (idempotent per `encounterId`).
 */
export async function syncEncounterFacets(
	ctx: MutationCtx,
	encounter: {
		readonly _id: Id<"visitorEncounters">;
		readonly visitorId: string;
		readonly scrollId: Id<"scrolls">;
		readonly sentenceId: Id<"sentences">;
		readonly encounteredAt: number;
	},
	context: PreloadedFacetOccurrence,
): Promise<number> {
	const existing = await ctx.db
		.query("visitorEncounterFacets")
		.withIndex("by_encounter_id", (q) => q.eq("encounterId", encounter._id))
		.collect();
	if (existing.length > 0) {
		await Promise.all(existing.map((row) => ctx.db.delete(row._id)));
	}

	const facets = extractEncounterFacets({
		language: context.lemma.language,
		family: context.lemma.family,
		kind: context.lemma.kind,
		canonicalForm: context.lemma.canonicalForm,
		...(context.lemma.syncretic !== undefined
			? { syncretic: context.lemma.syncretic }
			: {}),
		surface: {
			normalizedSurface: context.surface.normalizedSurface,
			spelling: context.surface.spelling,
			...(context.surface.syncretic !== undefined
				? { syncretic: context.surface.syncretic }
				: {}),
		},
		coreFeatures:
			(context.lemma.coreFeatures as Readonly<
				Record<string, unknown>
			> | null) ?? null,
		inflectionalFeatures:
			(context.surface.inflectionalFeatures as Readonly<
				Record<string, unknown>
			> | null) ?? null,
		attestation: {
			fusions: context.fusions,
			auxiliaryEvidence: readAuxiliaryEvidence(context.attestation),
		},
		valency: readRealizedValency(context.attestation),
		readingMeta: {
			isTwoWayAdp: isTwoWayAdpLemma(context.lemma),
			...(context.reading.emojiDescription !== undefined
				? { emojiDescription: context.reading.emojiDescription }
				: {}),
		},
	});

	if (facets.length === 0) return 0;

	await Promise.all(
		facets.map((facet) =>
			ctx.db.insert("visitorEncounterFacets", {
				visitorId: encounter.visitorId,
				language: context.lemma.language,
				facetKey: facet.facetKey,
				salient: facet.salient,
				encounteredAt: encounter.encounteredAt,
				encounterId: encounter._id,
				attestationId: context.attestation._id,
				sentenceId: encounter.sentenceId,
				scrollId: encounter.scrollId,
				readingId: context.reading._id,
				readingKey: context.reading.readingKey,
				surfaceId: context.surface._id,
			}),
		),
	);
	return facets.length;
}
