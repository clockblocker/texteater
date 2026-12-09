import type * as Dumrel from "dumrel/types";
import type {
	CompiledAuthoredGuide,
	CompiledLocalizedGuideCopy,
	FeatureMatch,
	GuideCandidateInput,
	GuidePredicate,
	GuidePriority,
	GuideScope,
	GuideTriggerRow,
} from "./guide-types";

const PRIORITY_RANK: Readonly<Record<GuidePriority, number>> = {
	High: 3,
	Normal: 2,
	Low: 1,
	Suppress: 0,
};

const SCOPE_RANK: Readonly<Record<GuideScope, number>> = {
	LexicalUsage: 4,
	Contrast: 3,
	Grammar: 2,
	Orthography: 1,
};

function matchesFeatureValue(actual: unknown, expected: FeatureMatch): boolean {
	if (
		typeof expected === "object" &&
		expected !== null &&
		"present" in expected
	) {
		const isPresent = actual !== null && actual !== undefined;
		return isPresent === expected.present;
	}
	if (
		typeof expected === "object" &&
		expected !== null &&
		"oneOf" in expected
	) {
		if (Array.isArray(actual)) {
			return actual.some((item) => expected.oneOf.includes(item));
		}
		return expected.oneOf.includes(actual as string | boolean | null);
	}
	if (Array.isArray(actual)) {
		return actual.includes(expected);
	}
	return actual === expected;
}

function matchesFeatureMap(
	bag: Readonly<Record<string, unknown>> | null | undefined,
	expected: Readonly<Record<string, FeatureMatch>>,
): boolean {
	for (const [key, matcher] of Object.entries(expected)) {
		if (!matchesFeatureValue(bag?.[key] ?? null, matcher)) return false;
	}
	return true;
}

function normalizedComplementList(
	input: GuideCandidateInput,
): readonly (readonly {
	readonly kind: string;
	readonly governedCase?: string;
	readonly preposition?: { readonly canonicalForm: string };
}[])[] {
	const patterns: (readonly {
		readonly kind: string;
		readonly governedCase?: string;
		readonly preposition?: { readonly canonicalForm: string };
	}[])[] = [];

	// Click-1 Invariant #2: read Attestation `valencyEvidence` first at t=0.4s.
	const evidenceComplements = (input.attestation?.valencyEvidence ?? [])
		.map((entry) => entry.complement)
		.filter(
			(complement): complement is NonNullable<typeof complement> =>
				complement !== undefined,
		);
	if (evidenceComplements.length > 0) {
		patterns.push(evidenceComplements);
	}
	for (const pattern of input.valency ?? []) {
		if (pattern.length > 0) patterns.push(pattern);
	}
	return patterns;
}

function hasSubjectComplement(
	pattern: readonly {
		readonly kind: string;
		readonly governedCase?: string;
	}[],
): boolean {
	return pattern.some(
		(item) =>
			item.kind === "Subject" ||
			(item.kind === "Case" && item.governedCase === "Nom"),
	);
}

function matchesValencyPredicate(
	valencyPred: NonNullable<GuidePredicate["valency"]>,
	input: GuideCandidateInput,
): boolean {
	const patterns = normalizedComplementList(input);
	const allComplements = patterns.flat();

	if (valencyPred.hasComplementKind !== undefined) {
		if (
			!allComplements.some(
				(item) => item.kind === valencyPred.hasComplementKind,
			)
		) {
			return false;
		}
	}
	if (valencyPred.governedCase !== undefined) {
		const evidenceHasCase = (input.attestation?.valencyEvidence ?? []).some(
			(ev) => ev.realizedCase === valencyPred.governedCase,
		);
		const patternHasCase = allComplements.some(
			(item) => item.governedCase === valencyPred.governedCase,
		);
		if (!evidenceHasCase && !patternHasCase) return false;
	}
	if (valencyPred.governedPreposition !== undefined) {
		if (
			!allComplements.some(
				(item) =>
					item.preposition?.canonicalForm ===
					valencyPred.governedPreposition,
			)
		) {
			return false;
		}
	}
	if (valencyPred.lacksComplement !== undefined) {
		// Click-1 Invariant #3 (3-valued `lacksComplement`):
		// Returns `false` whenever accumulated `valency` is absent or empty so
		// Click-1 async Knowledge loading never fires a false positive.
		const accumulated = (input.valency ?? []).filter((p) => p.length > 0);
		if (accumulated.length === 0) return false;
		if (valencyPred.lacksComplement === "Subject") {
			if (accumulated.some(hasSubjectComplement)) return false;
		} else {
			const targetCase = valencyPred.lacksComplement;
			if (
				accumulated.some((pattern) =>
					pattern.some((item) => item.governedCase === targetCase),
				)
			) {
				return false;
			}
		}
	}
	return true;
}

function matchesLemmaPredicate(
	pred: NonNullable<GuidePredicate["lemma"]>,
	input: GuideCandidateInput,
): boolean {
	const { lemma } = input;
	if (!lemma) return false;
	if (pred.family !== undefined && lemma.family !== pred.family) return false;
	if (pred.kind !== undefined && lemma.kind !== pred.kind) return false;
	if (
		pred.canonicalForm !== undefined &&
		lemma.canonicalForm !== pred.canonicalForm
	) {
		return false;
	}
	if (
		pred.coreFeatures !== undefined &&
		!matchesFeatureMap(lemma.coreFeatures, pred.coreFeatures)
	) {
		return false;
	}
	return true;
}

function matchesSurfacePredicate(
	pred: NonNullable<GuidePredicate["surface"]>,
	input: GuideCandidateInput,
): boolean {
	const { surface } = input;
	if (!surface) return false;
	if (
		pred.spellingKind !== undefined &&
		surface.spelling?.kind !== pred.spellingKind
	) {
		return false;
	}
	if (pred.variantTagsAny !== undefined) {
		const tags = surface.spelling?.variantTags ?? [];
		if (!pred.variantTagsAny.some((tag) => tags.includes(tag))) {
			return false;
		}
	}
	if (
		pred.inflectionalFeatures !== undefined &&
		!matchesFeatureMap(
			surface.inflectionalFeatures,
			pred.inflectionalFeatures,
		)
	) {
		return false;
	}
	if (pred.holdsToken !== undefined) {
		const words = (surface.normalizedSurface ?? "").split(/\s+/u);
		if (!words.includes(pred.holdsToken)) return false;
	}
	return true;
}

function matchesAttestationPredicate(
	pred: NonNullable<GuidePredicate["attestation"]>,
	input: GuideCandidateInput,
): boolean {
	const att = input.attestation;
	if (!att) return false;
	if (pred.hasExpletiveEvidence !== undefined) {
		const has =
			att.expletiveEvidence !== null &&
			att.expletiveEvidence !== undefined;
		if (has !== pred.hasExpletiveEvidence) return false;
	}
	if (
		pred.hasArticleEvidence !== undefined &&
		att.articleEvidence?.kind !== pred.hasArticleEvidence
	) {
		return false;
	}
	if (pred.hasAuxiliaryEvidence !== undefined) {
		const { canonicalForm, emojiDescription } = pred.hasAuxiliaryEvidence;
		const matched = (att.auxiliaryEvidence ?? []).some(
			(ev) =>
				(canonicalForm === undefined ||
					ev.canonicalForm === canonicalForm) &&
				(emojiDescription === undefined ||
					ev.emojiDescription === emojiDescription),
		);
		if (!matched) return false;
	}
	if (
		pred.hasOrthography !== undefined &&
		!(att.members ?? []).some((m) => m.orthography === pred.hasOrthography)
	) {
		return false;
	}
	if (pred.isSplit !== undefined && Boolean(att.isSplit) !== pred.isSplit) {
		return false;
	}
	if (
		pred.realizationCoverage !== undefined &&
		att.realizationCoverage !== pred.realizationCoverage
	) {
		return false;
	}
	return true;
}

/** Evaluates a pure JSON `GuidePredicate` against a Note candidate context. */
export function evaluateGuidePredicate(
	predicate: GuidePredicate | undefined,
	input: GuideCandidateInput,
): boolean {
	if (!predicate) return true;
	if (
		predicate.allOf &&
		!predicate.allOf.every((child) => evaluateGuidePredicate(child, input))
	) {
		return false;
	}
	if (
		predicate.anyOf &&
		!predicate.anyOf.some((child) => evaluateGuidePredicate(child, input))
	) {
		return false;
	}
	if (predicate.lemma && !matchesLemmaPredicate(predicate.lemma, input)) {
		return false;
	}
	if (
		predicate.surface &&
		!matchesSurfacePredicate(predicate.surface, input)
	) {
		return false;
	}
	if (
		predicate.attestation &&
		!matchesAttestationPredicate(predicate.attestation, input)
	) {
		return false;
	}
	if (
		predicate.valency &&
		!matchesValencyPredicate(predicate.valency, input)
	) {
		return false;
	}
	if (
		predicate.relation?.hasKind !== undefined &&
		!(input.relationKinds ?? []).includes(predicate.relation.hasKind)
	) {
		return false;
	}
	if (predicate.morpheme) {
		const { kind, form } = predicate.morpheme;
		const found = (input.morphemes ?? []).some(
			(m) =>
				(kind === undefined || m.kind === kind) &&
				(form === undefined || m.form === form),
		);
		if (!found) return false;
	}
	return true;
}

/** Resolves a Guide's copy in the learner's Explanation Language with English fallback. */
export function resolveGuideCopy(
	guide: CompiledAuthoredGuide,
	explanationLanguage: Dumrel.TranslationLanguage,
): {
	readonly locale: Dumrel.TranslationLanguage;
	readonly copy: CompiledLocalizedGuideCopy;
} {
	const localized = guide.copy[explanationLanguage];
	if (localized) {
		return { locale: explanationLanguage, copy: localized };
	}
	return { locale: "en", copy: guide.copy.en };
}

export type MatchedGuideEntry = {
	readonly guide: CompiledAuthoredGuide;
	readonly surfaceOnFront: boolean;
	readonly priority: number;
};

/**
 * Isolate-safe matcher (<5 KB, pure TypeScript, zero `dumcorpus/guides`
 * imports): filters candidate trigger rows by Note scope & JSON predicate,
 * applies L1 `Suppress`, resolves transitive `supersedes` DAG, and returns
 * deterministically ranked guides.
 */
export function matchGuides(
	input: GuideCandidateInput,
	candidateTriggers: readonly GuideTriggerRow[],
	guidesById: ReadonlyMap<string, CompiledAuthoredGuide>,
): readonly MatchedGuideEntry[] {
	const matched = new Map<string, MatchedGuideEntry>();

	for (const trigger of candidateTriggers) {
		if (!trigger.noteScopes.includes(input.noteScope)) continue;
		const guide = guidesById.get(trigger.guideId);
		if (!guide) continue;
		const l1Priority = guide.priorityByL1?.[input.explanationLanguage];
		if (l1Priority === "Suppress") continue;
		if (!evaluateGuidePredicate(trigger.where, input)) continue;

		const existing = matched.get(guide.id);
		const surfaceOnFront = Boolean(
			trigger.surfaceOnFront || existing?.surfaceOnFront,
		);
		const priority = Math.max(
			trigger.priority ?? 0,
			existing?.priority ?? Number.NEGATIVE_INFINITY,
		);
		matched.set(guide.id, {
			guide,
			surfaceOnFront,
			priority: Number.isFinite(priority) ? priority : 0,
		});
	}

	// Transitive `supersedes` DAG elimination.
	const suppressed = new Set<string>();
	const suppressDescendants = (guideId: string) => {
		const guide = guidesById.get(guideId);
		for (const target of guide?.supersedes ?? []) {
			if (!suppressed.has(target)) {
				suppressed.add(target);
				suppressDescendants(target);
			}
		}
	};
	for (const guideId of matched.keys()) {
		suppressDescendants(guideId);
	}
	for (const id of suppressed) {
		matched.delete(id);
	}

	return [...matched.values()].sort((a, b) => {
		const aL1 =
			PRIORITY_RANK[
				a.guide.priorityByL1?.[input.explanationLanguage] ?? "Normal"
			];
		const bL1 =
			PRIORITY_RANK[
				b.guide.priorityByL1?.[input.explanationLanguage] ?? "Normal"
			];
		if (bL1 !== aL1) return bL1 - aL1;
		if (b.priority !== a.priority) return b.priority - a.priority;
		const scopeDiff = SCOPE_RANK[b.guide.scope] - SCOPE_RANK[a.guide.scope];
		if (scopeDiff !== 0) return scopeDiff;
		return a.guide.id.localeCompare(b.guide.id);
	});
}
