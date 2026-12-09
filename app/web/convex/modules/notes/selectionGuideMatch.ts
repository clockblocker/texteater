import type * as Dumrel from "dumrel/types";
import { resolveGuideCopy } from "../../../shared/guide-matcher";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import { loadOccurrenceAttestation } from "../../model/occurrenceAttestations";
import { presentParsedAttestation } from "../../model/presentedDumling";
import { loadStoredSegments } from "../../model/storedSegments";
import { loadProjectedGuides } from "./guideProjection";
import { loadReadingFrame } from "./readingFrame";

export type MatchedSelectionGuide = {
	readonly guideId: string;
	readonly title: string;
	readonly oneLiner: string;
	readonly body: string;
	readonly locale: Dumrel.TranslationLanguage;
};

type PhraseRule = {
	readonly guideId: string;
	readonly pattern: RegExp;
};

const GERMAN_SELECTION_PHRASE_RULES: readonly PhraseRule[] = [
	{
		guideId: "de/es-gibt",
		pattern:
			/\b(?:es\s+(?:gibt|gab|gäbe)|(?:gibt|gab|gäbe)\s+(?:es|'s)|es\s+hat\b.*\bgegeben)\b/iu,
	},
	{
		guideId: "de/es-geht-um",
		pattern: /\b(?:es\s+(?:geht|ging)\s+um|(?:geht|ging)\s+es\s+um)\b/iu,
	},
	{
		guideId: "de/sich-lassen",
		pattern:
			/\b(?:(?:lässt|läßt|ließ|liess|lassen)\s+sich|sich\s+(?:lässt|läßt|ließ|liess|lassen))\b/iu,
	},
	{
		guideId: "de/wuerde-konjunktiv",
		pattern: /\b(?:würde|würdest|würden|würdet)\b/iu,
	},
	{
		guideId: "de/preposition-article-fusions",
		pattern:
			/^(?:am|im|zum|zur|vom|beim|ins|ans|aufs|fürs|durchs|ums|überm|unterm|vorm|hinterm)$/iu,
	},
	{
		guideId: "de/modal-particles",
		pattern: /^(?:mal|doch|halt|eben|schon|wohl|ja|denn)$/iu,
	},
];

/**
 * Pure phrase-level curated Guide lookup for raw selected text (0 ms / $0),
 * so selecting e.g. `"es gibt"`, `"es gab"`, `"am"`, or `"würde"` in a brand-new
 * Scroll short-circuits immediately even before resolution has run (ADR 0058).
 */
export function matchPhraseGuideId(
	language: string,
	selectedText: string,
): string | null {
	const trimmed = selectedText.trim();
	if (trimmed.length === 0 || trimmed.length > 80) return null;
	if (language !== "de") return null;
	for (const rule of GERMAN_SELECTION_PHRASE_RULES) {
		if (rule.pattern.test(trimmed)) return rule.guideId;
	}
	return null;
}

async function formatMatchedGuide(
	ctx: QueryCtx,
	guideId: string,
	explanationLanguage: Dumrel.TranslationLanguage,
): Promise<MatchedSelectionGuide | null> {
	const catalog = convexAuthoredCatalogPort(ctx);
	const guide = await catalog.guideById(guideId);
	if (!guide) return null;
	const { locale, copy } = resolveGuideCopy(guide, explanationLanguage);
	const beatLines = copy.beats.map((b) => `*${b.heading}:* ${b.body}`);
	const body =
		beatLines.length > 0
			? [copy.oneLiner, ...beatLines].join("\n\n")
			: copy.oneLiner;
	return {
		guideId: guide.id,
		title: copy.title,
		oneLiner: copy.oneLiner,
		body,
		locale,
	};
}

/**
 * Matches curated Authored Guides for a resolved Attestation in a Sentence,
 * returning both the top active Guide ID and all dismissed matching Guide IDs.
 */
export async function matchGuidesForAttestation(
	ctx: QueryCtx,
	attestationId: Id<"attestations">,
	explanationLanguage: Dumrel.TranslationLanguage,
	visitorId: string | undefined,
): Promise<{
	readonly activeGuideId: string | null;
	readonly dismissedGuideIds: readonly string[];
	readonly allGuideIds: readonly string[];
}> {
	const occurrence = await loadOccurrenceAttestation(ctx, attestationId);
	if (!occurrence) {
		return { activeGuideId: null, dismissedGuideIds: [], allGuideIds: [] };
	}
	const catalog = convexAuthoredCatalogPort(ctx);
	const [presented, valency] = await Promise.all([
		presentParsedAttestation(occurrence.publicAttestation, catalog),
		loadReadingFrame(ctx, occurrence.reading.readingKey),
	]);
	const guides = await loadProjectedGuides(
		ctx,
		{
			noteScope: "Attestation",
			language: occurrence.surface.language,
			explanationLanguage,
			reading: { emojiDescription: occurrence.reading.emojiDescription },
			lemma: {
				family: presented.surface.lemma.family,
				kind: presented.surface.lemma.kind,
				canonicalForm: presented.surface.lemma.canonicalForm,
				coreFeatures: presented.surface.lemma.coreFeatures,
			},
			surface: {
				normalizedSurface: presented.surface.normalizedSurface,
				spelling: presented.surface.spelling,
				inflectionalFeatures: presented.surface.inflectionalFeatures,
			},
			attestation: {
				members: presented.members,
				realizationCoverage: presented.realizationCoverage,
				expletiveEvidence: presented.expletiveEvidence,
				auxiliaryEvidence: presented.auxiliaryEvidence,
				fusions: presented.fusions,
			},
			...(valency ? { valency } : {}),
		},
		visitorId,
	);
	const active = guides.find((g) => g.status !== "Dismissed");
	const dismissedGuideIds = guides
		.filter((g) => g.status === "Dismissed")
		.map((g) => g.guideId);
	return {
		activeGuideId: active?.guideId ?? null,
		dismissedGuideIds,
		allGuideIds: guides.map((g) => g.guideId),
	};
}

/**
 * Tier-1 curated Guide match for a Reader text selection (Selection -> Context
 * short-circuit, ADR 0058). Checks overlapping resolved Attestations first,
 * then falls back to deterministic phrase matching.
 */
export async function matchCuratedGuideForSelection(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly selectedText: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
		readonly sentenceId?: Id<"sentences">;
		readonly visitorId?: string;
	},
): Promise<MatchedSelectionGuide | null> {
	const phraseId = matchPhraseGuideId(input.language, input.selectedText);
	if (phraseId) {
		const formatted = await formatMatchedGuide(
			ctx,
			phraseId,
			input.explanationLanguage,
		);
		if (formatted) return formatted;
	}

	if (!input.sentenceId) return null;
	const segments = await loadStoredSegments(ctx, input.sentenceId);
	const normalizedSelected = input.selectedText.trim().toLowerCase();
	const overlapping = segments.find(
		(seg) =>
			seg.attestationMembership?.attestationId !== undefined &&
			seg.text.trim().toLowerCase() === normalizedSelected,
	);
	const attestationId = overlapping?.attestationMembership?.attestationId;
	if (!attestationId) return null;

	const matched = await matchGuidesForAttestation(
		ctx,
		attestationId,
		input.explanationLanguage,
		input.visitorId,
	);
	const guideId = matched.activeGuideId ?? matched.allGuideIds[0];
	if (!guideId) return null;
	return formatMatchedGuide(ctx, guideId, input.explanationLanguage);
}

/**
 * Curated Guide lookup for Cmd-click Explainer on any Reader Segment (ADR 0058):
 * checks the Segment's Attestation first, then its Sentence unit / text phrase match.
 */
export async function matchGuideForSentenceSegment(
	ctx: QueryCtx,
	input: {
		readonly sentenceId: Id<"sentences">;
		readonly segmentIndex: number;
		readonly language: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
		readonly visitorId?: string;
	},
): Promise<string | null> {
	const [sentence, segments] = await Promise.all([
		ctx.db.get(input.sentenceId),
		loadStoredSegments(ctx, input.sentenceId),
	]);
	const segment = segments.find((s) => s.index === input.segmentIndex);
	if (!segment) return null;

	const attestationId = segment.attestationMembership?.attestationId;
	if (attestationId) {
		const matched = await matchGuidesForAttestation(
			ctx,
			attestationId,
			input.explanationLanguage,
			input.visitorId,
		);
		const first = matched.activeGuideId ?? matched.allGuideIds[0];
		if (first) return first;
	}

	const unitSegments = sentence?.units?.find((u) =>
		u.segments.includes(input.segmentIndex),
	)?.segments;
	const unitText =
		unitSegments && unitSegments.length > 0
			? unitSegments
					.map((idx) => segments.find((s) => s.index === idx)?.text)
					.filter((t): t is string => t !== undefined)
					.join(" ")
			: segment.text;
	const phraseId =
		matchPhraseGuideId(input.language, unitText) ??
		matchPhraseGuideId(input.language, segment.text);
	if (!phraseId) return null;
	const catalog = convexAuthoredCatalogPort(ctx);
	const guide = await catalog.guideById(phraseId);
	return guide?.id ?? null;
}
