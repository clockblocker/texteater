import type { Infer } from "convex/values";
import { reflexiveMarker } from "dumcorpus/runtime";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import { readingIdentityKey } from "../../../server/linguisticIdentity";
import { sharedLanguageAdapter } from "../../../shared/languages/registry";
import { reflexiveSlotOf } from "../../../shared/reflexive-slot";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { loadOccurrenceAttestation } from "../../model/occurrenceAttestations";
import {
	loadProjectedGuides,
	loadReadingUsageTip,
	loadVisitorExplanationLanguage,
	type projectedGuideCueValidator,
	type projectedUsageTipValidator,
} from "./guideProjection";

export function formatGuideProjectionFields(
	projection: Awaited<ReturnType<typeof loadReadingGuidesAndTip>>,
): {
	explanationLanguage?: Dumrel.TranslationLanguage;
	usageTip?: Infer<typeof projectedUsageTipValidator>;
	guides?: Infer<typeof projectedGuideCueValidator>[];
} {
	return {
		explanationLanguage: projection.explanationLanguage,
		...(projection.usageTip ? { usageTip: projection.usageTip } : {}),
		...(projection.guides.length > 0
			? { guides: [...projection.guides] }
			: {}),
	};
}

const cachedReflexiveReadingKeys = new Map<string, string>();

function reflexiveReadingKeyFor(
	language: string,
	lemma: Dumling.Lemma,
): string {
	let cached = cachedReflexiveReadingKeys.get(language);
	if (cached === undefined) {
		cached = readingIdentityKey({
			unitKind: "Reading",
			emojiDescription: reflexiveMarker,
			lemma,
		});
		cachedReflexiveReadingKeys.set(language, cached);
	}
	return cached;
}

export async function loadReflexiveDrillDown(
	ctx: QueryCtx,
	ownerReadingKey: string,
	language: string,
	valency: Dumrel.ReadingKnowledge["valency"],
	emojiDescription?: string,
) {
	const reflexiveLemma =
		sharedLanguageAdapter(language)?.reflexiveDrillDownLemma;
	if (!reflexiveLemma) return undefined;
	if (reflexiveSlotOf(valency, emojiDescription, language) === null) {
		return undefined;
	}
	const targetKey = reflexiveReadingKeyFor(language, reflexiveLemma);
	if (ownerReadingKey === targetKey) return undefined;
	const stored = await ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) => q.eq("readingKey", targetKey))
		.unique();
	if (!stored) return undefined;
	return {
		canonicalForm: reflexiveLemma.canonicalForm,
		emojiDescription: stored.emojiDescription ?? reflexiveMarker,
		target: {
			kind: "Reading" as const,
			readingId: stored._id,
		},
	};
}

export async function loadReadingGuidesAndTip(
	ctx: QueryCtx,
	input: {
		readonly reading: Doc<"readings">;
		readonly lemma: Doc<"lemmas">;
		readonly readingValue: Dumling.Reading;
		readonly valency: Dumrel.ReadingKnowledge["valency"];
		readonly visitorId: string;
		readonly activeContext?: {
			readonly activeSurfaceId?: Id<"surfaces">;
			readonly activeAttestationId?: Id<"attestations">;
		};
	},
) {
	const [explanationLanguage, activeSurfaceDoc, activeOccurrence] =
		await Promise.all([
			loadVisitorExplanationLanguage(ctx, input.visitorId),
			input.activeContext?.activeSurfaceId
				? ctx.db.get(input.activeContext.activeSurfaceId)
				: Promise.resolve(null),
			input.activeContext?.activeAttestationId
				? loadOccurrenceAttestation(
						ctx,
						input.activeContext.activeAttestationId,
					)
				: Promise.resolve(null),
		]);
	const guideSurface = extractReadingGuideSurface(
		input.lemma._id,
		activeSurfaceDoc,
		activeOccurrence,
	);
	const guideAttestation = extractReadingGuideAttestation(activeOccurrence);
	const [usageTip, guides] = await Promise.all([
		loadReadingUsageTip(ctx, input.reading.readingKey, explanationLanguage),
		loadProjectedGuides(
			ctx,
			{
				noteScope: "Reading",
				language: input.readingValue.lemma.language,
				explanationLanguage,
				reading: { emojiDescription: input.reading.emojiDescription },
				lemma: {
					family: input.readingValue.lemma.family,
					kind: input.readingValue.lemma.kind,
					canonicalForm: input.readingValue.lemma.canonicalForm,
					coreFeatures: input.readingValue.lemma
						.coreFeatures as Readonly<Record<string, unknown>>,
				},
				...(guideSurface ? { surface: guideSurface } : {}),
				...(guideAttestation ? { attestation: guideAttestation } : {}),
				...(input.valency ? { valency: input.valency } : {}),
			},
			input.visitorId,
		),
	]);
	return { explanationLanguage, usageTip, guides };
}

function extractReadingGuideSurface(
	lemmaId: Id<"lemmas">,
	activeSurfaceDoc: Doc<"surfaces"> | null,
	activeOccurrence: Awaited<ReturnType<typeof loadOccurrenceAttestation>>,
) {
	const attSurface = activeOccurrence?.publicAttestation.surface;
	if (attSurface) {
		return {
			normalizedSurface: attSurface.normalizedSurface,
			spelling: attSurface.spelling,
			inflectionalFeatures:
				"inflectionalFeatures" in attSurface
					? (attSurface.inflectionalFeatures as Readonly<
							Record<string, unknown>
						> | null)
					: null,
		};
	}
	if (activeSurfaceDoc && activeSurfaceDoc.lemmaId === lemmaId) {
		return {
			normalizedSurface: activeSurfaceDoc.normalizedSurface,
			spelling: activeSurfaceDoc.spelling,
			inflectionalFeatures:
				(activeSurfaceDoc.inflectionalFeatures as Readonly<
					Record<string, unknown>
				> | null) ?? null,
		};
	}
	return undefined;
}

function extractReadingGuideAttestation(
	activeOccurrence: Awaited<ReturnType<typeof loadOccurrenceAttestation>>,
) {
	const att = activeOccurrence?.publicAttestation;
	if (!att) return undefined;
	return {
		members: att.members,
		realizationCoverage: att.realizationCoverage,
		expletiveEvidence:
			"expletiveEvidence" in att ? att.expletiveEvidence : undefined,
		auxiliaryEvidence:
			"auxiliaryEvidence" in att
				? (att.auxiliaryEvidence as readonly {
						readonly canonicalForm: string;
						readonly emojiDescription: string;
					}[])
				: undefined,
		valencyEvidence:
			"valencyEvidence" in att
				? (att.valencyEvidence as readonly {
						readonly complement?: {
							readonly kind: string;
							readonly governedCase?: string;
							readonly preposition?: {
								readonly canonicalForm: string;
							};
						};
						readonly realizedCase?: string;
					}[])
				: undefined,
	};
}
