import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import { readingIdentityKey } from "../../../server/linguisticIdentity";
import {
	type AuthoredCatalogPort,
	grammaticalComponentKey,
} from "../../../shared/authored-catalog";
import { SUBJECT_EXPLETIVE_ES_COMPONENT_KEY } from "../../../shared/languages/de";
import { sharedLanguageAdapter } from "../../../shared/languages/registry";
import type { QueryCtx } from "../../_generated/server";
import type {
	presentLemma,
	presentParsedAttestation,
	presentSurface,
} from "../../model/presentedDumling";
import {
	loadProjectedGuides,
	loadVisitorExplanationLanguage,
} from "./guideProjection";

export async function loadAuxiliaryDrillDowns(
	ctx: QueryCtx,
	attestation: Dumling.Attestation,
) {
	const buildAuxLemma = sharedLanguageAdapter(
		attestation.surface.language,
	)?.auxiliaryDrillDownLemma;
	if (
		!buildAuxLemma ||
		!("auxiliaryEvidence" in attestation) ||
		!Array.isArray(attestation.auxiliaryEvidence) ||
		attestation.auxiliaryEvidence.length === 0
	) {
		return [];
	}
	const entries = attestation.auxiliaryEvidence as readonly {
		readonly canonicalForm: string;
		readonly emojiDescription: string;
	}[];
	const resolved = await Promise.all(
		entries.map(async ({ canonicalForm, emojiDescription }) => {
			const readingKey = readingIdentityKey({
				unitKind: "Reading",
				emojiDescription,
				lemma: buildAuxLemma(canonicalForm),
			});
			const stored = await ctx.db
				.query("readings")
				.withIndex("by_reading_key", (q) =>
					q.eq("readingKey", readingKey),
				)
				.unique();
			if (!stored) return null;
			return {
				canonicalForm,
				emojiDescription: stored.emojiDescription ?? emojiDescription,
				target: {
					kind: "Reading" as const,
					readingId: stored._id,
				},
			};
		}),
	);
	return resolved.filter(
		(entry): entry is NonNullable<typeof entry> => entry !== null,
	);
}

export async function loadExpletiveDrillDown(
	ctx: QueryCtx,
	surface: Dumling.Surface,
	catalog: AuthoredCatalogPort,
) {
	if (
		grammaticalComponentKey(surface) !== SUBJECT_EXPLETIVE_ES_COMPONENT_KEY
	) {
		return undefined;
	}
	const derived = await catalog.deriveGrammaticalComponent(surface);
	if (derived?.reading.lemma.kind !== "PRON") return undefined;
	const readingKey = readingIdentityKey(derived.reading);
	const stored = await ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) => q.eq("readingKey", readingKey))
		.unique();
	if (!stored) return undefined;
	return {
		canonicalForm: derived.reading.lemma.canonicalForm,
		emojiDescription:
			stored.emojiDescription ?? derived.reading.emojiDescription,
		target: {
			kind: "Reading" as const,
			readingId: stored._id,
		},
	};
}

type RouteValency = Parameters<typeof loadProjectedGuides>[1]["valency"];

export async function loadAttestationGuideField(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
		readonly readingEmojiDescription?: string;
		readonly presented: Awaited<
			ReturnType<typeof presentParsedAttestation>
		>;
		readonly valency: RouteValency | null;
		readonly visitorId?: string;
	},
) {
	const guides = await loadProjectedGuides(
		ctx,
		{
			noteScope: "Attestation",
			language: input.language,
			explanationLanguage: input.explanationLanguage,
			reading: { emojiDescription: input.readingEmojiDescription },
			lemma: {
				family: input.presented.surface.lemma.family,
				kind: input.presented.surface.lemma.kind,
				canonicalForm: input.presented.surface.lemma.canonicalForm,
				coreFeatures: input.presented.surface.lemma.coreFeatures,
			},
			surface: {
				normalizedSurface: input.presented.surface.normalizedSurface,
				spelling: input.presented.surface.spelling,
				inflectionalFeatures:
					input.presented.surface.inflectionalFeatures,
			},
			attestation: {
				members: input.presented.members,
				realizationCoverage: input.presented.realizationCoverage,
				expletiveEvidence: input.presented.expletiveEvidence,
				auxiliaryEvidence: input.presented.auxiliaryEvidence,
				fusions: input.presented.fusions,
			},
			...(input.valency ? { valency: input.valency } : {}),
		},
		input.visitorId,
	);
	return guides.length > 0 ? { guides: [...guides] } : {};
}

export async function loadSurfaceGuideField(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly primaryPresented?: ReturnType<typeof presentSurface>;
		readonly activeReading: {
			readonly emojiDescription?: string;
			readonly valency: RouteValency | null;
		} | null;
		readonly visitorId?: string;
	},
) {
	if (!input.primaryPresented) return {};
	const explanationLanguage = await loadVisitorExplanationLanguage(
		ctx,
		input.visitorId,
	);
	const guides = await loadProjectedGuides(
		ctx,
		{
			noteScope: "Surface",
			language: input.language,
			explanationLanguage,
			...(input.activeReading
				? {
						reading: {
							emojiDescription:
								input.activeReading.emojiDescription,
						},
					}
				: {}),
			lemma: {
				family: input.primaryPresented.lemma.family,
				kind: input.primaryPresented.lemma.kind,
				canonicalForm: input.primaryPresented.lemma.canonicalForm,
				coreFeatures: input.primaryPresented.lemma.coreFeatures,
			},
			surface: {
				normalizedSurface: input.primaryPresented.normalizedSurface,
				spelling: input.primaryPresented.spelling,
				inflectionalFeatures:
					input.primaryPresented.inflectionalFeatures,
			},
			...(input.activeReading?.valency
				? { valency: input.activeReading.valency }
				: {}),
		},
		input.visitorId,
	);
	return guides.length > 0 ? { guides: [...guides] } : {};
}

export async function loadLemmaGuideField(
	ctx: QueryCtx,
	language: string,
	presentedLemma: ReturnType<typeof presentLemma>,
	visitorId: string | undefined,
) {
	const explanationLanguage = await loadVisitorExplanationLanguage(
		ctx,
		visitorId,
	);
	const guides = await loadProjectedGuides(
		ctx,
		{
			noteScope: "Lemma",
			language,
			explanationLanguage,
			lemma: {
				family: presentedLemma.family,
				kind: presentedLemma.kind,
				canonicalForm: presentedLemma.canonicalForm,
				coreFeatures: presentedLemma.coreFeatures,
			},
		},
		visitorId,
	);
	return guides.length > 0 ? { guides: [...guides] } : {};
}
