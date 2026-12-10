import {
	collectFusions,
	GERMAN_CASE_TO_FACET,
	GERMAN_DA_WO_COMPOUNDS,
	GERMAN_TWO_WAY_PREPOSITIONS,
	hasGermanCorrelatedClause,
	hasSeparablePrefix,
	isGermanCorrelateEs,
	isGermanErsatzinfinitiv,
	isGermanStrongVerbShift,
	isGermanWeakMasculineDeclension,
	isGermanZuInfinitive,
	isPrepArticleFusion,
	isVerbDuFusion,
	MAX_ENCOUNTER_FACETS_PER_ENCOUNTER,
	scalarString,
	stripEmojiVariation,
	stripVerbStem,
} from "./de-helpers.js";
import type {
	EncounterFacetEmission,
	GrammarConceptInput,
	SurfaceAnchorStrip,
	SurfaceAnchorStripInput,
} from "./types.js";

const SALIENT_ACC_FORMS = new Set([
	"den",
	"einen",
	"keinen",
	"meinen",
	"deinen",
	"seinen",
	"ihren",
	"unseren",
	"euren",
	"diesen",
	"jeden",
	"welchen",
	"mich",
	"dich",
	"ihn",
	"wen",
]);

const SALIENT_DAT_FORMS = new Set([
	"dem",
	"den",
	"einem",
	"einer",
	"keinem",
	"keiner",
	"meinem",
	"meiner",
	"deinem",
	"deiner",
	"seinem",
	"seiner",
	"ihrem",
	"ihrer",
	"unserem",
	"unserer",
	"diesem",
	"dieser",
	"mir",
	"dir",
	"ihm",
	"ihr",
	"ihnen",
	"wem",
	"denen",
]);

type FacetEmitter = (facetKey: string, salient: boolean) => void;

function isGermanCaseSalient(
	grammaticalCase: string,
	input: GrammarConceptInput,
): boolean {
	const { kind, inflectionalFeatures: inf, coreFeatures: core } = input;
	const gender = scalarString(inf, "gender") ?? scalarString(core, "gender");
	const number = scalarString(inf, "number");
	const lower = input.surface?.normalizedSurface
		?.trim()
		.toLocaleLowerCase("de");

	if (grammaticalCase === "Gen") return true;
	if (grammaticalCase === "Acc") {
		return (
			kind === "ADJ" ||
			(gender === "Masc" && number !== "Plur") ||
			(lower !== undefined && SALIENT_ACC_FORMS.has(lower))
		);
	}
	if (grammaticalCase === "Dat") {
		return (
			kind === "ADJ" ||
			kind === "DET" ||
			kind === "PRON" ||
			(lower !== undefined && SALIENT_DAT_FORMS.has(lower)) ||
			(kind === "NOUN" &&
				number === "Plur" &&
				Boolean(lower?.endsWith("n"))) ||
			isGermanWeakMasculineDeclension(input)
		);
	}
	return (
		grammaticalCase === "Nom" &&
		(kind === "ADJ" || (gender === "Masc" && number !== "Plur"))
	);
}

function emitNominalFacets(
	input: GrammarConceptInput,
	isSyncreticPronoun: boolean,
	emit: FacetEmitter,
): void {
	const { kind, inflectionalFeatures: inf } = input;
	const canonicalLower = input.canonicalForm?.trim().toLocaleLowerCase("de");
	const surfaceLower = input.surface?.normalizedSurface
		?.trim()
		.toLocaleLowerCase("de");

	if (!isSyncreticPronoun) {
		const grammaticalCase = scalarString(inf, "case");
		const facetKey = grammaticalCase
			? GERMAN_CASE_TO_FACET[grammaticalCase]
			: undefined;
		if (grammaticalCase && facetKey) {
			emit(facetKey, isGermanCaseSalient(grammaticalCase, input));
		}

		if (
			scalarString(inf, "number") === "Plur" &&
			(kind === "NOUN" ||
				kind === "ADJ" ||
				kind === "DET" ||
				kind === "PRON")
		) {
			emit(
				"de:number:plur",
				surfaceLower !== undefined &&
					canonicalLower !== undefined &&
					surfaceLower !== canonicalLower,
			);
		}
	}

	if (
		kind === "ADJ" &&
		(scalarString(inf, "case") !== null ||
			scalarString(inf, "gender") !== null ||
			scalarString(inf, "number") !== null)
	) {
		emit(
			"de:adj:declension",
			surfaceLower !== undefined &&
				canonicalLower !== undefined &&
				surfaceLower !== canonicalLower,
		);
	}

	const degree = scalarString(inf, "degree");
	if (degree === "Cmp" || degree === "Sup") {
		emit("de:adj:comparison", true);
	}
	if (isGermanWeakMasculineDeclension(input)) {
		emit("de:noun:n-deklination", true);
	}
}

function emitVerbalFacets(
	input: GrammarConceptInput,
	emit: FacetEmitter,
): void {
	if (input.kind !== "VERB" && input.kind !== "AUX") return;
	const inf = input.inflectionalFeatures;
	const mood = scalarString(inf, "mood");
	const tense = scalarString(inf, "tense");
	const perfect = inf?.perfect === "Yes";
	const future = inf?.future === "Yes";

	if (mood === "Sub" && tense === "Past") emit("de:mood:konjunktiv-2", true);
	else if (mood === "Sub" && tense === "Pres") {
		emit("de:mood:konjunktiv-1", true);
	} else if (mood === "Imp") emit("de:mood:imperativ", true);
	else if (perfect && tense === "Past")
		emit("de:tense:plusquamperfekt", true);
	else if (perfect) emit("de:tense:perfekt", true);
	else if (future) emit("de:tense:futur", true);
	else if (tense === "Past") emit("de:tense:praeteritum", true);
	else if (tense === "Pres" && mood === "Ind")
		emit("de:tense:praesens", false);

	if (scalarString(inf, "verbForm") === "Part") {
		emit("de:verb:participle", true);
	}
	const passive = scalarString(inf, "passive");
	if (passive === "Process") emit("de:passive:process", true);
	else if (passive === "Recipient") emit("de:passive:recipient", true);

	if (inf?.expletive === "Subject") emit("de:syntax:expletive-es", true);
	if (isGermanErsatzinfinitiv(input)) emit("de:verb:ersatzinfinitiv", true);
	if (
		input.kind === "VERB" &&
		isGermanStrongVerbShift(
			input.canonicalForm,
			input.surface?.normalizedSurface,
			hasSeparablePrefix(input.coreFeatures),
		)
	) {
		emit("de:verb:strong", true);
	}
}

function emitAttestationFacets(
	input: GrammarConceptInput,
	emit: FacetEmitter,
): void {
	for (const fusion of collectFusions(input)) {
		if (isPrepArticleFusion(fusion)) emit("de:fusion:prep-article", true);
		if (isVerbDuFusion(fusion)) emit("de:fusion:verb-du", true);
	}
	if (
		input.surface?.spelling?.kind === "Variant" &&
		input.surface.spelling.variantTags?.includes("Historical")
	) {
		emit("de:orthography:historical-ss", true);
	}
	if (isGermanZuInfinitive(input)) emit("de:verb:zu-infinitive", true);

	for (const aux of input.attestation?.auxiliaryEvidence ?? []) {
		const emoji = aux.emojiDescription
			? stripEmojiVariation(aux.emojiDescription)
			: "";
		const key = `${aux.canonicalForm}:${emoji}`;
		if (key === "werden:💭") emit("de:aux:wuerde", true);
		else if (key === "haben:📌" || key === "sein:📋") {
			emit("de:aux:haben-sein-zu", true);
		} else if (key === "sein:⏳") emit("de:aux:sein-am", true);
	}
}

function emitCoreFacets(
	input: GrammarConceptInput,
	isSyncreticPronoun: boolean,
	emit: FacetEmitter,
): void {
	const { kind, coreFeatures: core } = input;
	const canonicalLower = input.canonicalForm?.trim().toLocaleLowerCase("de");
	if (kind === "NOUN" && scalarString(core, "gender") !== null) {
		emit("de:noun:gender", false);
	}
	if (kind === "VERB" && hasSeparablePrefix(core)) {
		emit("de:verb:separable", true);
	}
	const pronType = scalarString(core, "pronType");
	if (isGermanCorrelateEs(input)) {
		emit("de:syntax:correlate", true);
	} else if (pronType === "Prs" && !isSyncreticPronoun)
		emit("de:pron:personal", false);
	else if (pronType === "Rel" && !isSyncreticPronoun) {
		emit("de:pron:relative", true);
	} else if (pronType === "Art" || kind === "DET") {
		emit("de:det:article", false);
	}
	if (
		kind === "ADV" &&
		canonicalLower !== undefined &&
		GERMAN_DA_WO_COMPOUNDS.has(canonicalLower)
	) {
		emit("de:adv:da-wo", true);
	}
	if (
		input.readingMeta?.isTwoWayAdp ||
		(kind === "ADP" &&
			canonicalLower !== undefined &&
			GERMAN_TWO_WAY_PREPOSITIONS.has(canonicalLower))
	) {
		emit("de:adp:two-way", true);
	}
	for (const pattern of input.valency ?? []) {
		for (const complement of pattern) {
			if (complement.kind === "Reflexive")
				emit("de:verb:reflexive", true);
		}
	}
	if (hasGermanCorrelatedClause(input)) {
		emit("de:syntax:correlate", true);
	}
}

function emitAttestationAndCoreFacets(
	input: GrammarConceptInput,
	isSyncreticPronoun: boolean,
	emit: FacetEmitter,
): void {
	emitAttestationFacets(input, emit);
	emitCoreFacets(input, isSyncreticPronoun, emit);
}

/**
 * Pure bounded encounter-facet extractor for German (ADR 0060).
 */
export function extractGermanEncounterFacets(
	input: GrammarConceptInput,
): readonly EncounterFacetEmission[] {
	const byKey = new Map<string, boolean>();
	const emit: FacetEmitter = (facetKey, salient) => {
		const prev = byKey.get(facetKey);
		if (prev === undefined || (!prev && salient)) {
			byKey.set(facetKey, salient);
		}
	};
	const isSyncreticPronoun =
		input.kind === "PRON" &&
		((input.syncretic?.length ?? 0) > 0 ||
			(input.surface?.syncretic?.length ?? 0) > 0 ||
			input.coreFeatures?.syncretic === true ||
			input.inflectionalFeatures?.syncretic === true);

	emitNominalFacets(input, isSyncreticPronoun, emit);
	emitVerbalFacets(input, emit);
	emitAttestationAndCoreFacets(input, isSyncreticPronoun, emit);

	return [...byKey.entries()]
		.map(([facetKey, salient]) => ({ facetKey, salient }))
		.sort((a, b) => Number(b.salient) - Number(a.salient))
		.slice(0, MAX_ENCOUNTER_FACETS_PER_ENCOUNTER);
}

function deriveGermanStemDiff(
	baseForm: string,
	currentForm: string,
	kind: string | undefined,
): {
	readonly stemDiff?: { readonly stem: string; readonly ending: string };
	readonly isStemChange?: true;
} {
	if (baseForm.includes(" ") || currentForm.includes(" ")) return {};
	const baseLower = baseForm.toLocaleLowerCase("de");
	const currentLower = currentForm.toLocaleLowerCase("de");

	if (
		currentLower.startsWith(baseLower) &&
		currentForm.length > baseForm.length
	) {
		return {
			stemDiff: {
				stem: currentForm.slice(0, baseForm.length),
				ending: currentForm.slice(baseForm.length),
			},
		};
	}
	if (
		kind === "ADJ" &&
		(baseLower.endsWith("el") || baseLower.endsWith("er")) &&
		baseLower.length > 3
	) {
		const syncopated = `${baseLower.slice(0, -2)}${baseLower.at(-1) ?? ""}`;
		if (
			currentLower.startsWith(syncopated) &&
			currentForm.length > syncopated.length
		) {
			return {
				stemDiff: {
					stem: currentForm.slice(0, syncopated.length),
					ending: currentForm.slice(syncopated.length),
				},
			};
		}
	}
	if (kind === "VERB") {
		const verbStem = stripVerbStem(baseForm);
		if (
			verbStem.length >= 2 &&
			currentLower.startsWith(verbStem) &&
			currentForm.length > verbStem.length
		) {
			return {
				stemDiff: {
					stem: currentForm.slice(0, verbStem.length),
					ending: currentForm.slice(verbStem.length),
				},
			};
		}
	}
	return { isStemChange: true };
}

/**
 * Projects a compact deterministic German Surface Anchor Strip (ADR 0060).
 */
export function projectGermanSurfaceAnchorStrip(
	input: SurfaceAnchorStripInput,
): SurfaceAnchorStrip | null {
	const baseForm = input.canonicalForm.trim();
	const currentForm = input.normalizedSurface.trim();
	if (!baseForm || !currentForm) return null;

	const siblings = (input.siblingSurfaces ?? [])
		.filter(
			(sibling) =>
				sibling.normalizedSurface.toLocaleLowerCase("de") !==
				currentForm.toLocaleLowerCase("de"),
		)
		.slice(0, 4);

	if (
		baseForm.toLocaleLowerCase("de") === currentForm.toLocaleLowerCase("de")
	) {
		return siblings.length > 0
			? { baseForm, currentForm, siblingSurfaces: siblings }
			: null;
	}

	const diff = deriveGermanStemDiff(baseForm, currentForm, input.kind);
	return {
		baseForm,
		currentForm,
		...diff,
		...(siblings.length > 0 ? { siblingSurfaces: siblings } : {}),
	};
}
