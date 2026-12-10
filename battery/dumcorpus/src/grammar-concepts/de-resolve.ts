import {
	collectFusions,
	featureStrings,
	GERMAN_CASE_TO_FACET,
	GERMAN_CASE_TO_GUIDE,
	GERMAN_DA_WO_COMPOUNDS,
	GERMAN_TWO_WAY_PREPOSITIONS,
	hasGermanCorrelatedClause,
	hasSeparablePrefix,
	isGermanCorrelateEs,
	isGermanErsatzinfinitiv,
	isGermanHistoricalSsVariant,
	isGermanStrongVerbShift,
	isGermanWeakMasculineDeclension,
	isGermanZuInfinitive,
	isPrepArticleFusion,
	isVerbDuFusion,
	scalarString,
	stripEmojiVariation,
} from "./de-helpers.js";
import type { GrammarConceptChip, GrammarConceptInput } from "./types.js";

type ChipEmitter = (
	guideId: string,
	reason: GrammarConceptChip["reason"],
	facetKey?: string,
) => void;

function emitNominalInflectionChips(
	input: GrammarConceptInput,
	push: ChipEmitter,
): void {
	const { kind, inflectionalFeatures: inf } = input;
	const cases = featureStrings(inf, "case");
	const isDeclinedAdjOrPron =
		kind === "ADJ" || kind === "DET" || kind === "PRON";
	if (cases.length === 1) {
		const grammaticalCase = cases[0];
		if (
			grammaticalCase &&
			(grammaticalCase !== "Nom" || isDeclinedAdjOrPron)
		) {
			const guideId = GERMAN_CASE_TO_GUIDE[grammaticalCase];
			if (guideId) {
				push(
					guideId,
					"inflection",
					GERMAN_CASE_TO_FACET[grammaticalCase],
				);
			}
		}
	}

	const numbers = featureStrings(inf, "number");
	if (numbers.includes("Plur") && kind === "NOUN") {
		push("de/plural", "inflection", "de:number:plur");
	}

	if (
		kind === "ADJ" &&
		(cases.length > 0 ||
			featureStrings(inf, "gender").length > 0 ||
			numbers.length > 0)
	) {
		push("de/adj-declension", "inflection", "de:adj:declension");
	}

	const degrees = featureStrings(inf, "degree");
	if (degrees.includes("Cmp") || degrees.includes("Sup")) {
		push("de/adj-comparison", "inflection", "de:adj:comparison");
	}

	if (isGermanWeakMasculineDeclension(input)) {
		push("de/n-deklination", "inflection", "de:noun:n-deklination");
	}
}

function emitVerbalTenseMoodChips(
	inf: Readonly<Record<string, unknown>> | null | undefined,
	push: ChipEmitter,
): void {
	const moods = featureStrings(inf, "mood");
	const tenses = featureStrings(inf, "tense");
	const perfect = inf?.perfect === "Yes";
	const future = inf?.future === "Yes";

	if (moods.includes("Sub") && tenses.includes("Past")) {
		push("de/konjunktiv-2", "inflection", "de:mood:konjunktiv-2");
	} else if (moods.includes("Sub") && tenses.includes("Pres")) {
		push("de/konjunktiv-1", "inflection", "de:mood:konjunktiv-1");
	} else if (moods.includes("Imp")) {
		push("de/imperativ", "inflection", "de:mood:imperativ");
	} else if (perfect && tenses.includes("Past")) {
		push(
			"de/tense-plusquamperfekt",
			"inflection",
			"de:tense:plusquamperfekt",
		);
	} else if (perfect) {
		push("de/tense-perfekt", "inflection", "de:tense:perfekt");
	} else if (future) {
		push("de/tense-futur", "inflection", "de:tense:futur");
	} else if (tenses.includes("Past") && !moods.includes("Sub")) {
		push("de/tense-praeteritum", "inflection", "de:tense:praeteritum");
	}
}

function emitVerbalChips(input: GrammarConceptInput, push: ChipEmitter): void {
	if (input.kind !== "VERB" && input.kind !== "AUX") return;
	const inf = input.inflectionalFeatures;
	emitVerbalTenseMoodChips(inf, push);

	if (featureStrings(inf, "verbForm").includes("Part")) {
		push("de/participles", "inflection", "de:verb:participle");
	}
	const passive = scalarString(inf, "passive");
	if (passive === "Process") {
		push("de/vorgangspassiv", "inflection", "de:passive:process");
	} else if (passive === "Recipient") {
		push("de/rezipientenpassiv", "inflection", "de:passive:recipient");
	}
	if (inf?.expletive === "Subject") {
		push("de/subject-expletive-es", "inflection", "de:syntax:expletive-es");
	}
	if (isGermanErsatzinfinitiv(input)) {
		push("de/ersatzinfinitiv", "inflection", "de:verb:ersatzinfinitiv");
	}
	if (
		input.kind === "VERB" &&
		isGermanStrongVerbShift(
			input.canonicalForm,
			input.surface?.normalizedSurface,
			hasSeparablePrefix(input.coreFeatures),
		)
	) {
		push("de/strong-verbs", "inflection", "de:verb:strong");
	}
}

function emitAttestationChips(
	input: GrammarConceptInput,
	push: ChipEmitter,
): void {
	for (const fusion of collectFusions(input)) {
		if (isPrepArticleFusion(fusion)) {
			push(
				"de/preposition-article-fusions",
				"fusion",
				"de:fusion:prep-article",
			);
		}
		if (isVerbDuFusion(fusion)) {
			push("de/du-fusions", "fusion", "de:fusion:verb-du");
		}
	}
	if (isGermanHistoricalSsVariant(input)) {
		push(
			"de/historical-spelling-ss",
			"orthography",
			"de:orthography:historical-ss",
		);
	}
	if (isGermanZuInfinitive(input)) {
		push("de/zu-infinitive", "attestation", "de:verb:zu-infinitive");
	}
	for (const aux of input.attestation?.auxiliaryEvidence ?? []) {
		const emoji = aux.emojiDescription
			? stripEmojiVariation(aux.emojiDescription)
			: "";
		const key = `${aux.canonicalForm}:${emoji}`;
		if (key === "werden:💭") {
			push("de/wuerde-konjunktiv", "attestation", "de:aux:wuerde");
		} else if (key === "haben:📌" || key === "sein:📋") {
			push("de/haben-sein-zu", "attestation", "de:aux:haben-sein-zu");
		} else if (key === "sein:⏳") {
			push("de/sein-am", "attestation", "de:aux:sein-am");
		}
	}
}

function emitValencySlotChips(
	valency: GrammarConceptInput["valency"],
	includeValencyCases: boolean,
	push: ChipEmitter,
): void {
	for (const pattern of valency ?? []) {
		for (const complement of pattern) {
			if (complement.kind === "Reflexive") {
				push(
					"de/lexical-reflexive-sich",
					"valency",
					"de:verb:reflexive",
				);
			}
			if (!includeValencyCases || !complement.governedCase) continue;
			const guideId = GERMAN_CASE_TO_GUIDE[complement.governedCase];
			if (guideId) {
				push(
					guideId,
					"valency",
					GERMAN_CASE_TO_FACET[complement.governedCase],
				);
			}
		}
	}
}

function emitAdpAndValencyChips(
	input: GrammarConceptInput,
	canonicalLower: string | undefined,
	push: ChipEmitter,
): void {
	if (
		input.readingMeta?.isTwoWayAdp ||
		(input.kind === "ADP" &&
			canonicalLower !== undefined &&
			GERMAN_TWO_WAY_PREPOSITIONS.has(canonicalLower))
	) {
		push("de/wechselpraepositionen", "adp", "de:adp:two-way");
	}
	for (const allowedCase of input.readingMeta?.adpAllowedCases ?? []) {
		const guideId = GERMAN_CASE_TO_GUIDE[allowedCase];
		if (guideId) push(guideId, "adp", GERMAN_CASE_TO_FACET[allowedCase]);
	}

	// Keep governed valency case chips inside the Reading Valency block; never
	// leak verb valency cases onto Surface or Attestation inflection sub-headers.
	const includeValencyCases =
		input.surface === undefined && input.attestation === undefined;
	emitValencySlotChips(input.valency, includeValencyCases, push);
	if (hasGermanCorrelatedClause(input)) {
		push("de/correlates", "valency", "de:syntax:correlate");
	}
}

function emitCoreAndValencyChips(
	input: GrammarConceptInput,
	push: ChipEmitter,
): void {
	const { kind, coreFeatures: core } = input;
	const canonicalLower = input.canonicalForm?.trim().toLocaleLowerCase("de");

	if (kind === "NOUN" && scalarString(core, "gender") !== null) {
		push("de/gender", "core", "de:noun:gender");
	}
	if (kind === "VERB" && hasSeparablePrefix(core)) {
		push("de/separable-verbs", "core", "de:verb:separable");
	}
	if (input.readingMeta?.hasParticipialAdjectives) {
		push("de/participles", "participle", "de:verb:participle");
	}
	const pronType = scalarString(core, "pronType");
	if (isGermanCorrelateEs(input)) {
		push("de/correlates", "core", "de:syntax:correlate");
	} else if (pronType === "Prs") {
		push("de/personal-pronouns", "core", "de:pron:personal");
	} else if (pronType === "Rel") {
		push("de/relative-pronouns", "core", "de:pron:relative");
	} else if (pronType === "Art" || kind === "DET") {
		push("de/articles-determiners", "core", "de:det:article");
	}
	if (
		kind === "ADV" &&
		canonicalLower !== undefined &&
		GERMAN_DA_WO_COMPOUNDS.has(canonicalLower)
	) {
		push("de/da-wo-compounds", "core", "de:adv:da-wo");
	}

	emitAdpAndValencyChips(input, canonicalLower, push);
}

/**
 * Pure German Grammar Reference Graph concept resolver (ADR 0060).
 */
export function resolveGermanGrammarConcepts(
	input: GrammarConceptInput,
): readonly GrammarConceptChip[] {
	const chips: GrammarConceptChip[] = [];
	const seen = new Set<string>();
	const push: ChipEmitter = (guideId, reason, facetKey) => {
		if (seen.has(guideId)) return;
		seen.add(guideId);
		chips.push(
			facetKey !== undefined
				? { guideId, reason, facetKey }
				: { guideId, reason },
		);
	};

	emitNominalInflectionChips(input, push);
	emitVerbalChips(input, push);
	emitAttestationChips(input, push);
	emitCoreAndValencyChips(input, push);
	return chips;
}
