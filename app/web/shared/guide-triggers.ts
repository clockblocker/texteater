import { EXTRA_GUIDE_TRIGGERS_BY_LANGUAGE } from "./guide-triggers-de";
import type { GuideCandidateInput, GuideFusionLike } from "./guide-types";
import { sharedLanguageAdapter } from "./languages/registry";

function collectFeatureTriggers(
	keys: Set<string>,
	prefix: string,
	bag: Readonly<Record<string, unknown>> | null | undefined,
): void {
	if (!bag) return;
	for (const [feature, value] of Object.entries(bag)) {
		if (value === null || value === undefined) continue;
		if (typeof value === "string" || typeof value === "boolean") {
			keys.add(`${prefix}:${feature}=${String(value)}`);
		} else if (Array.isArray(value)) {
			for (const item of value) {
				if (typeof item === "string") {
					keys.add(`${prefix}:${feature}=${item}`);
				}
			}
		}
	}
}

function collectFusions(
	input: GuideCandidateInput,
): readonly GuideFusionLike[] {
	const out: GuideFusionLike[] = [];
	if (input.attestation?.fusions) {
		out.push(...input.attestation.fusions);
	}
	if (input.attestation?.members) {
		for (const member of input.attestation.members) {
			if (member.orthography === "Fused" && member.fusion) {
				out.push(member.fusion);
			}
		}
	}
	return out;
}

function collectValencyAndAttestationTriggers(
	keys: Set<string>,
	input: GuideCandidateInput,
): void {
	const { language, attestation, valency } = input;
	// Click-1 Invariant #2: emit valency triggers from `valencyEvidence` first,
	// then merge any accumulated Reading valency patterns.
	for (const evidence of attestation?.valencyEvidence ?? []) {
		if (evidence.complement?.kind) {
			keys.add(`valency:${language}:${evidence.complement.kind}`);
		}
	}
	for (const pattern of valency ?? []) {
		for (const complement of pattern) {
			keys.add(`valency:${language}:${complement.kind}`);
		}
	}
	if (attestation?.articleEvidence?.kind) {
		keys.add(
			`articleEvidence:${language}:${attestation.articleEvidence.kind}`,
		);
	}
	for (const fusion of collectFusions(input)) {
		keys.add(`fusion:${language}:${fusion.spelling.toLowerCase()}`);
		const surfaces = fusion.components.map((c) => c.surface);
		for (const surfaceForm of surfaces) {
			keys.add(`fusionComponent:${language}:${surfaceForm}`);
		}
		if (surfaces.length > 0) {
			keys.add(`fusionCombo:${language}:${surfaces.join("+")}`);
		}
	}
}

/**
 * Pure, isolate-safe trigger key extraction for `authoredCatalogGuideTriggers`
 * indexed lookups (ADR 0058). Evaluates `valencyEvidence` first at Click 1
 * (`t = 0.4s`), never reads async `displayForm` or `LemmaParadigm`, and merges
 * language-specific triggers via `SharedLanguageAdapter.extraGuideTriggers`.
 */
export function extractGuideTriggerKeys(
	input: GuideCandidateInput,
): readonly string[] {
	const keys = new Set<string>();
	const { language, lemma, reading, surface } = input;

	if (lemma) {
		keys.add(`route:${language}:${lemma.family}:${lemma.kind}`);
		keys.add(
			`lemma:${language}:${lemma.family}:${lemma.kind}:${lemma.canonicalForm}`,
		);
		if (reading?.emojiDescription) {
			keys.add(
				`reading:${language}:${lemma.family}:${lemma.kind}:${lemma.canonicalForm}:${reading.emojiDescription}`,
			);
		}
		const featurePrefix = `feature:${language}:${lemma.family}:${lemma.kind}`;
		collectFeatureTriggers(keys, featurePrefix, lemma.coreFeatures);
		collectFeatureTriggers(
			keys,
			featurePrefix,
			surface?.inflectionalFeatures,
		);
	}

	if (surface?.spelling?.kind === "Variant") {
		for (const tag of surface.spelling.variantTags ?? []) {
			keys.add(`orthography:${language}:${tag}`);
		}
	}

	collectValencyAndAttestationTriggers(keys, input);

	for (const relationKind of input.relationKinds ?? []) {
		keys.add(`relation:${language}:${relationKind}`);
	}
	for (const morpheme of input.morphemes ?? []) {
		keys.add(`morpheme:${language}:${morpheme.kind}:${morpheme.form}`);
	}

	const extraTriggers =
		sharedLanguageAdapter(language)?.extraGuideTriggers ??
		EXTRA_GUIDE_TRIGGERS_BY_LANGUAGE[language];
	for (const key of extraTriggers?.(input) ?? []) {
		keys.add(key);
	}

	return [...keys];
}
