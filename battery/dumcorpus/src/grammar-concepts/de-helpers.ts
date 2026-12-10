import type { GrammarConceptFusionLike, GrammarConceptInput } from "./types.js";

/** Maximum facets emitted per Visitor Encounter (ADR 0060). */
export const MAX_ENCOUNTER_FACETS_PER_ENCOUNTER = 8;

export const GERMAN_TWO_WAY_PREPOSITIONS = new Set([
	"an",
	"auf",
	"hinter",
	"in",
	"neben",
	"über",
	"unter",
	"vor",
	"zwischen",
]);

const GERMAN_PREP_ARTICLE_FUSION_FORMS = new Set([
	"am",
	"ans",
	"aufs",
	"beim",
	"durchs",
	"fürs",
	"hinters",
	"im",
	"ins",
	"übers",
	"ums",
	"unters",
	"vom",
	"vors",
	"zum",
	"zur",
]);

export const GERMAN_DA_WO_COMPOUNDS = new Set([
	"dabei",
	"dadurch",
	"dafür",
	"dagegen",
	"dahin",
	"damit",
	"danach",
	"daneben",
	"daran",
	"darauf",
	"daraus",
	"darin",
	"darüber",
	"darum",
	"darunter",
	"davon",
	"davor",
	"dazu",
	"dazwischen",
	"wobei",
	"wodurch",
	"wofür",
	"wogegen",
	"wohin",
	"womit",
	"wonach",
	"woneben",
	"woran",
	"worauf",
	"woraus",
	"worin",
	"worüber",
	"worum",
	"worunter",
	"wovon",
	"wovor",
	"wozu",
	"wozwischen",
]);

const GERMAN_WEAK_MASC_BASE_NOUNS = new Set([
	"bär",
	"bauer",
	"buchstabe",
	"christ",
	"elefant",
	"friede",
	"fürst",
	"gedanke",
	"graf",
	"held",
	"herr",
	"herz",
	"junge",
	"kollege",
	"kunde",
	"mensch",
	"nachbar",
	"name",
	"narr",
	"neffe",
	"prinz",
	"student",
	"wille",
	"zeuge",
]);

const GERMAN_WEAK_MASC_SUFFIXES = [
	"ant",
	"ent",
	"ist",
	"at",
	"et",
	"ot",
	"oge",
	"graf",
	"graph",
	"nom",
	"soph",
];

const GERMAN_ERSATZ_VERBS = new Set([
	"dürfen",
	"können",
	"mögen",
	"müssen",
	"sollen",
	"wollen",
	"lassen",
	"hören",
	"sehen",
]);

const GERMAN_INSEPARABLE_PREFIXES = [
	"be",
	"emp",
	"ent",
	"er",
	"ge",
	"miss",
	"ver",
	"zer",
];

const GERMAN_SEPARABLE_PREFIXES = [
	"zurück",
	"zusammen",
	"weiter",
	"vorbei",
	"herein",
	"heraus",
	"hinaus",
	"hinein",
	"wieder",
	"durch",
	"unter",
	"über",
	"gegen",
	"nach",
	"fest",
	"fort",
	"hoch",
	"teil",
	"auf",
	"aus",
	"bei",
	"ein",
	"hin",
	"her",
	"los",
	"mit",
	"vor",
	"weg",
	"ab",
	"an",
	"da",
	"um",
	"zu",
];

const GERMAN_AUX_SKIP_STRONG = new Set([
	"haben",
	"sein",
	"werden",
	"können",
	"müssen",
	"dürfen",
	"sollen",
	"wollen",
	"mögen",
]);

export const GERMAN_CASE_TO_GUIDE: Readonly<Record<string, string>> = {
	Nom: "de/case-nom",
	Acc: "de/case-acc",
	Dat: "de/case-dat",
	Gen: "de/case-gen",
};

export const GERMAN_CASE_TO_FACET: Readonly<Record<string, string>> = {
	Nom: "de:case:nom",
	Acc: "de:case:acc",
	Dat: "de:case:dat",
	Gen: "de:case:gen",
};

export function stripEmojiVariation(value: string): string {
	return value.replace(/\uFE0F/gu, "");
}

/**
 * Extracts a single deterministic scalar string from a feature bag. Returns
 * `null` for ADR 0049 disjunctive `OR` arrays (`length > 1`).
 */
export function scalarString(
	bag: Readonly<Record<string, unknown>> | null | undefined,
	key: string,
): string | null {
	const value = bag?.[key];
	if (typeof value === "string") return value;
	if (
		Array.isArray(value) &&
		value.length === 1 &&
		typeof value[0] === "string"
	) {
		return value[0];
	}
	return null;
}

/** Extracts whether a German verb carries a separable prefix (`string` or legacy `true`). */
export function hasSeparablePrefix(
	core: Readonly<Record<string, unknown>> | null | undefined,
): boolean {
	const value = core?.hasSepPrefix;
	return (
		value === true || (typeof value === "string" && value.trim().length > 0)
	);
}

/** Extracts unique string values for passive UI chip projection. */
export function featureStrings(
	bag: Readonly<Record<string, unknown>> | null | undefined,
	key: string,
): readonly string[] {
	const value = bag?.[key];
	if (typeof value === "string") return [value];
	if (Array.isArray(value)) {
		return value.filter((item): item is string => typeof item === "string");
	}
	return [];
}

export function collectFusions(
	input: GrammarConceptInput,
): readonly GrammarConceptFusionLike[] {
	const out: GrammarConceptFusionLike[] = [];
	if (input.attestation?.fusions) {
		out.push(...input.attestation.fusions);
	}
	for (const member of input.attestation?.members ?? []) {
		if (member.orthography === "Fused" && member.fusion) {
			out.push(member.fusion);
		}
	}
	return out;
}

export function isPrepArticleFusion(fusion: GrammarConceptFusionLike): boolean {
	return GERMAN_PREP_ARTICLE_FUSION_FORMS.has(
		fusion.spelling.toLocaleLowerCase("de"),
	);
}

export function isVerbDuFusion(fusion: GrammarConceptFusionLike): boolean {
	return fusion.components.some(
		(component) =>
			component.surface === "du" &&
			component.span.toLocaleLowerCase("de") === "e",
	);
}

export function stripVerbStem(infinitive: string): string {
	const lower = infinitive.trim().toLocaleLowerCase("de");
	if (lower.endsWith("en") && lower.length > 3) return lower.slice(0, -2);
	if (lower.endsWith("n") && lower.length > 2) return lower.slice(0, -1);
	return lower;
}

function stripLeadingPrefix(word: string, hasSepPrefix: boolean): string {
	const lower = word.toLocaleLowerCase("de");
	if (hasSepPrefix) {
		for (const prefix of GERMAN_SEPARABLE_PREFIXES) {
			if (lower.startsWith(prefix) && lower.length > prefix.length + 2) {
				return lower.slice(prefix.length);
			}
		}
	}
	for (const prefix of GERMAN_INSEPARABLE_PREFIXES) {
		if (lower.startsWith(prefix) && lower.length > prefix.length + 2) {
			return lower.slice(prefix.length);
		}
	}
	return lower;
}

function firstVowelNucleus(stem: string): string | null {
	const match = /(?:ie|ei|au|äu|eu|[aeiouäöü])/u.exec(stem);
	return match?.[0] ?? null;
}

export function isGermanStrongVerbShift(
	canonicalForm: string | undefined,
	normalizedSurface: string | undefined,
	hasSepPrefix: boolean,
): boolean {
	if (!canonicalForm || !normalizedSurface) return false;
	const lemmaLower = canonicalForm.trim().toLocaleLowerCase("de");
	if (lemmaLower.includes(" ") || GERMAN_AUX_SKIP_STRONG.has(lemmaLower)) {
		return false;
	}
	const words = normalizedSurface
		.trim()
		.toLocaleLowerCase("de")
		.split(/\s+/u);
	const candidate = words.length === 1 ? (words[0] ?? "") : "";
	if (!candidate || candidate === lemmaLower) return false;

	const baseCore = stripLeadingPrefix(
		stripVerbStem(lemmaLower),
		hasSepPrefix,
	);
	const surfaceCore = stripLeadingPrefix(candidate, hasSepPrefix);
	const baseVowel = firstVowelNucleus(baseCore);
	const surfaceVowel = firstVowelNucleus(surfaceCore);
	if (!baseVowel || !surfaceVowel || baseVowel === surfaceVowel) {
		return false;
	}
	const baseOnset = baseCore.slice(0, baseCore.indexOf(baseVowel));
	const surfaceOnset = surfaceCore.slice(
		0,
		surfaceCore.indexOf(surfaceVowel),
	);
	return baseOnset === surfaceOnset;
}

export function isGermanWeakMasculineDeclension(
	input: GrammarConceptInput,
): boolean {
	if (input.kind !== "NOUN" || input.coreFeatures?.gender !== "Masc") {
		return false;
	}
	const number = scalarString(input.inflectionalFeatures, "number");
	const grammaticalCase = scalarString(input.inflectionalFeatures, "case");
	if (
		number !== "Sing" ||
		(grammaticalCase !== "Acc" &&
			grammaticalCase !== "Dat" &&
			grammaticalCase !== "Gen")
	) {
		return false;
	}
	const lemma = input.canonicalForm?.trim().toLocaleLowerCase("de");
	const surface = input.surface?.normalizedSurface
		?.trim()
		.toLocaleLowerCase("de");
	if (!lemma || !surface || lemma === surface || lemma.endsWith("en")) {
		return false;
	}
	const endsLikeWeak =
		(grammaticalCase === "Gen" &&
			(surface === `${lemma}n` ||
				surface === `${lemma}en` ||
				surface === `${lemma}ns` ||
				surface === `${lemma}ens`)) ||
		(grammaticalCase !== "Gen" &&
			(surface === `${lemma}n` || surface === `${lemma}en`));
	if (!endsLikeWeak) return false;

	return (
		GERMAN_WEAK_MASC_BASE_NOUNS.has(lemma) ||
		lemma.endsWith("e") ||
		GERMAN_WEAK_MASC_SUFFIXES.some((suffix) => lemma.endsWith(suffix))
	);
}

export function isGermanErsatzinfinitiv(input: GrammarConceptInput): boolean {
	if (input.kind !== "VERB") return false;
	const bag = input.inflectionalFeatures;
	if (bag?.perfect !== "Yes") return false;
	const canonical = input.canonicalForm?.trim().toLocaleLowerCase("de") ?? "";
	const words = (input.surface?.normalizedSurface ?? "")
		.trim()
		.toLocaleLowerCase("de")
		.split(/\s+/u);
	const lastWord = words.at(-1) ?? "";
	return (
		words.length >= 2 &&
		((GERMAN_ERSATZ_VERBS.has(canonical) && lastWord === canonical) ||
			(bag.voice === "Cau" && lastWord === "lassen"))
	);
}

export function isGermanZuInfinitive(input: GrammarConceptInput): boolean {
	if (input.attestation?.hasZuInfinitive) return true;
	if (input.kind !== "VERB") return false;
	if (scalarString(input.inflectionalFeatures, "verbForm") !== "Inf") {
		return false;
	}
	const surface = input.surface?.normalizedSurface
		?.trim()
		.toLocaleLowerCase("de");
	if (!surface) return false;
	if (/\bzu\s+\p{L}+/u.test(surface)) return true;
	const canonical = input.canonicalForm?.trim().toLocaleLowerCase("de") ?? "";
	return (
		hasSeparablePrefix(input.coreFeatures) &&
		canonical.length > 0 &&
		surface.includes("zu") &&
		!canonical.includes("zu")
	);
}

/** Whether a Historical German spelling variant specifically involves `ß` / `ss` (guards against unrelated variants like `Thür`). */
export function isGermanHistoricalSsVariant(
	input: GrammarConceptInput,
): boolean {
	if (
		input.surface?.spelling?.kind !== "Variant" ||
		!input.surface.spelling.variantTags?.includes("Historical")
	) {
		return false;
	}
	const surface =
		input.surface.normalizedSurface?.toLocaleLowerCase("de") ?? "";
	const lemma = input.canonicalForm?.toLocaleLowerCase("de") ?? "";
	return (
		surface.includes("ß") ||
		lemma.includes("ß") ||
		surface.includes("ss") ||
		lemma.includes("ss")
	);
}

/** Whether the input is the German cataphoric clausal correlate `es 👉`. */
export function isGermanCorrelateEs(input: GrammarConceptInput): boolean {
	return (
		input.kind === "PRON" &&
		input.canonicalForm?.trim().toLocaleLowerCase("de") === "es" &&
		stripEmojiVariation(input.readingMeta?.emojiDescription ?? "") === "👉"
	);
}

/** Whether any valency pattern or valencyEvidence entry carries a correlated `Clause` (`preposition` set). */
export function hasGermanCorrelatedClause(input: GrammarConceptInput): boolean {
	for (const pattern of input.valency ?? []) {
		if (
			pattern.some(
				(complement) =>
					complement.kind === "Clause" &&
					complement.preposition !== undefined,
			)
		) {
			return true;
		}
	}
	for (const entry of input.attestation?.valencyEvidence ?? []) {
		const complement = entry.complement;
		if (
			complement?.kind === "Clause" &&
			complement.preposition !== undefined
		) {
			return true;
		}
	}
	return false;
}
