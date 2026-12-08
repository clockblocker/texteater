import {
	coreGenders,
	GRAMMATICAL_GENDERS,
	type GrammaticalGender,
} from "./grammatical-gender";
import { sharedLanguageAdapter } from "./languages/registry";
import { SCROLL_TARGET_LANGUAGE } from "./supported-target-language";

/**
 * Which Cards of a click's Deck say something about how the clicked text led
 * to its Reading (#1164). A Card whose step says nothing is not dealt; the
 * Reading always is. The Deck and each Card's caption read the same rules,
 * so a caption names the Card that is actually dealt in front of it.
 */

/**
 * The Attestation says something when its unit is more than the clicked
 * word, or a word not in its standard spelling: a Typo, a Shorthand or a
 * piece of a fused word. A split unit has more than one member.
 */
export function attestationSaysSomething(
	members: readonly { readonly orthography: string }[],
): boolean {
	return (
		members.length > 1 ||
		members.some(({ orthography }) => orthography !== "Standard")
	);
}

/**
 * What a click knows before Grammar has read it: a stored unit of more than
 * one Segment makes the Attestation say something.
 */
export function unitSaysSomething(
	unitSegments: readonly number[] | undefined,
): boolean {
	return (unitSegments?.length ?? 0) > 1;
}

/**
 * The Surface says something when it is spelled as a Variant, or when it is
 * not its Lemma's Grundform and has something to show for it: a feature the
 * caption names (`formFeatures`), or words other than its Lemma's. Grundform
 * is the stored assessment, never a comparison of strings: dative `Wald` is
 * spelled like `Wald` and still says `dative`. A Surface the assessment could
 * not judge (null) or that differs only where nothing is stored to name it,
 * such as `je desto` against `je … desto`, says nothing when it is spelled
 * like its Lemma. Without its inflection (a running Session's), a Surface
 * that is not Grundform says something.
 */
export function surfaceSaysSomething(surface: {
	readonly language?: string;
	readonly grundform: boolean | null;
	readonly spelling: { readonly kind: string };
	readonly normalizedSurface: string;
	readonly inflectionalFeatures?: FormFeatureBag;
	readonly lemma: FormLemma & {
		readonly language?: string;
		readonly canonicalForm: string;
	};
}): boolean {
	if (surface.spelling.kind === "Variant") return true;
	if (surface.grundform === true) return false;
	const language =
		surface.language ?? surface.lemma.language ?? SCROLL_TARGET_LANGUAGE;
	const { inflectionalFeatures } = surface;
	if (inflectionalFeatures === undefined)
		return (
			surface.grundform === false ||
			spelledOtherwise(surface.normalizedSurface, surface.lemma, language)
		);
	return (
		namesForm(
			formFeatures({ ...surface, language, inflectionalFeatures }),
		) ||
		spelledOtherwise(surface.normalizedSurface, surface.lemma, language)
	);
}

/**
 * Whether a Surface's letters differ from its Lemma's, case-folded and
 * read without spaces, punctuation or `…` gaps: `wo mit` spells `womit`,
 * and `je desto` spells `je … desto`.
 */
function spelledOtherwise(
	normalizedSurface: string,
	lemma: { readonly canonicalForm: string },
	language: string,
): boolean {
	return (
		wordsOf(normalizedSurface, language).join("") !==
		wordsOf(lemma.canonicalForm, language).join("")
	);
}

/**
 * Whether a Surface quotes only some of its Lemma's words, in order: `Wer im
 * Glashaus sitzt` of a Saying, `zum` of `zum Teufel`. A verbal Surface is
 * stored in base order, the Lemma's words in the Citation's order with the
 * verb last (#1293), so `mit zu tun hatte` quotes all of `mit zu tun
 * haben` and is no part.
 */
function quotesPart(
	normalizedSurface: string,
	lemma: { readonly canonicalForm: string },
	language: string,
): boolean {
	const quoted = wordsOf(normalizedSurface, language);
	const cited = wordsOf(lemma.canonicalForm, language);
	if (quoted.length === 0 || quoted.length >= cited.length) return false;
	let next = 0;
	for (const word of cited) if (word === quoted[next]) next++;
	return next === quoted.length;
}

// A word is letters, marks and digits, joined inside by an apostrophe or a
// hyphen, as dumcorpus's Grundform check reads them.
const WORD = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;

/** A form's words, case-folded for `language`, without punctuation or `…` gaps. */
function wordsOf(form: string, language: string): string[] {
	const locale = language || SCROLL_TARGET_LANGUAGE;
	const adapter = sharedLanguageAdapter(locale);
	const folded = adapter
		? adapter.foldWord(form)
		: form.toLocaleLowerCase(locale);
	return folded.match(WORD) ?? [];
}

type FormFeatureBag = Readonly<Record<string, unknown>>;
type FormLemma = {
	readonly family: string;
	readonly kind: string;
	readonly coreFeatures: unknown;
};

/** A verb form's tense, mood or non-finite form, as a caption names it. */
export type VerbFormKey =
	| "present"
	| "past"
	| "perfect"
	| "pastPerfect"
	| "future"
	| "futurePerfect"
	| "subjunctive"
	| "perfectSubjunctive"
	| "futureSubjunctive"
	| "imperative"
	| "infinitive"
	| "perfectInfinitive"
	| "participle"
	| "presentParticiple";

type Case = "Nom" | "Acc" | "Dat" | "Gen" | "Par";
type Gender = GrammaticalGender;

/**
 * What a Surface's inflection tells a learner, by its Lemma's Kind. Each
 * field is a feature value a caption names; a feature that adds nothing is
 * left out.
 *
 * - A verb: its tense, mood or non-finite form, whether it is passive, and
 *   its person and number.
 * - A noun: its case unless nominative, its number when plural, and, for a
 *   noun whose Lemma has no gender (`Verletzte`), the singular form's.
 * - An adjective: its degree when comparative or superlative, and its
 *   declension: the case, the nominative too (and Dutch partitive `-s`),
 *   since its citation form is undeclined; its gender (suppressed on German
 *   and Dutch plurals, where gender is neutralized); the number when plural.
 * - An adverb: its degree.
 * - A determiner, pronoun or numeral: its degree (`weniger`), its case
 *   unless nominative, its gender when not masculine (its citation form's;
 *   suppressed on German and Dutch plurals), its number when plural.
 * - Any Surface not its Grundform that quotes only some of its Lemma's
 *   words, in order: that it is a part.
 */
export type VerbFormFeatures = {
	readonly form: VerbFormKey | (string & {});
	readonly passive: boolean;
	/** Non-active voice label when present (`"Pass"`, `"Cau"`, `"CauPass"`, etc., #1397). */
	readonly voice?: string;
};

export type FormFeatures = {
	/** The Surface quotes only some of its Lemma's words. */
	readonly part?: true;
	readonly verb?: VerbFormFeatures;
	readonly person?:
		| { readonly kind: "Expletive" }
		| {
				readonly kind: "Cell";
				readonly person: "1" | "2" | "3";
				readonly number: "Sing" | "Plur";
				readonly imperative: boolean;
		  };
	readonly degree?: "Cmp" | "Sup";
	readonly case?: readonly Case[];
	readonly gender?: readonly Gender[];
	readonly plural?: true;
};

export function formFeatures(surface: {
	readonly language?: string;
	readonly grundform: boolean | null;
	readonly normalizedSurface: string;
	readonly inflectionalFeatures: FormFeatureBag;
	readonly lemma: FormLemma & {
		readonly language?: string;
		readonly canonicalForm: string;
	};
}): FormFeatures {
	const language =
		surface.language ?? surface.lemma.language ?? SCROLL_TARGET_LANGUAGE;
	const part =
		surface.grundform !== true &&
		quotesPart(surface.normalizedSurface, surface.lemma, language)
			? { part: true as const }
			: {};
	return {
		...part,
		...inflectionOf(
			surface.lemma,
			surface.inflectionalFeatures,
			holdsExpletive(surface.normalizedSurface, language),
			language,
		),
	};
}

/**
 * Whether a stored Surface holds the language's overt expletive subject
 * pronoun (`es` in German, `het` in Dutch). An expletive subject is a member
 * of its unit, so its Surface holds it (`es regnet`, `het regent`); a
 * referential pronoun is a free unit of its own and never does
 * (de/ADR-0003, nl/ADR-0001, #1293).
 */
function holdsExpletive(normalizedSurface: string, language: string): boolean {
	const expletive = sharedLanguageAdapter(language)?.expletivePronoun;
	return expletive !== null && expletive !== undefined
		? wordsOf(normalizedSurface, language).includes(expletive)
		: false;
}

function verbVoiceOf(features: FormFeatureBag): string | undefined {
	const rawVoice =
		typeof features.voice === "string" ? features.voice : undefined;
	const causative = features.causative === "Yes";
	if (causative) {
		return rawVoice === "Pass" ? "CauPass" : "Cau";
	}
	if (rawVoice !== undefined && rawVoice !== "Act") return rawVoice;
	return undefined;
}

function verbFeaturesOf(
	features: FormFeatureBag,
	expletiveHeld: boolean,
	language: string,
): FormFeatures {
	const adapterVerb =
		sharedLanguageAdapter(language)?.describeVerbForm?.(features);
	const person = personOf(features, expletiveHeld);
	if (adapterVerb) {
		return {
			verb: {
				form: adapterVerb.form,
				passive: adapterVerb.passive,
				...(adapterVerb.voice !== undefined
					? { voice: adapterVerb.voice }
					: {}),
			},
			...(person ? { person } : {}),
		};
	}
	const form = verbFormKey(features);
	const voice = verbVoiceOf(features);
	const passive = voice === "Pass" || voice === "CauPass";
	return {
		...(form
			? {
					verb: {
						form,
						passive,
						...(voice !== undefined ? { voice } : {}),
					},
				}
			: {}),
		...(person ? { person } : {}),
	};
}

function inflectionOf(
	lemma: FormLemma,
	features: FormFeatureBag,
	expletiveHeld: boolean,
	language: string,
): FormFeatures {
	const plural = features.number === "Plur";
	const cases = valuesOf(features.case, ["Nom", "Acc", "Dat", "Gen", "Par"]);
	const neutralizesPluralGender =
		sharedLanguageAdapter(language)?.neutralizesGenderInPlural ?? false;
	const genders =
		neutralizesPluralGender && plural
			? []
			: valuesOf(features.gender, GRAMMATICAL_GENDERS);
	const declension = ({
		nominative,
		masculine,
	}: {
		readonly nominative: boolean;
		readonly masculine: boolean;
	}): FormFeatures => {
		const named = cases.filter((value) => nominative || value !== "Nom");
		const gendered = genders.filter(
			(value) => masculine || value !== "Masc",
		);
		return {
			...(named.length > 0 ? { case: named } : {}),
			...(gendered.length > 0 ? { gender: gendered } : {}),
			...(plural ? { plural: true as const } : {}),
		};
	};
	const named = features.degree;
	const degree: FormFeatures =
		named === "Cmp" || named === "Sup" ? { degree: named } : {};
	switch (lemma.kind) {
		case "VERB":
		case "AUX":
			return verbFeaturesOf(features, expletiveHeld, language);
		case "NOUN":
		case "PROPN": {
			const form = declension({ nominative: false, masculine: true });
			if (coreGenders(lemma).length === 0) return form;
			return {
				...(form.case ? { case: form.case } : {}),
				...(form.plural ? { plural: form.plural } : {}),
			};
		}
		case "ADJ":
			return {
				...degree,
				...declension({ nominative: true, masculine: true }),
			};
		case "ADV":
			return degree;
		case "DET":
		case "PRON":
		case "NUM":
			return {
				...degree,
				...declension({ nominative: false, masculine: false }),
			};
		default:
			return {};
	}
}

/** Whether a Surface's inflection names anything. */
function namesForm(features: FormFeatures): boolean {
	return Object.keys(features).length > 0;
}

function valuesOf<Value extends string>(
	value: unknown,
	known: readonly Value[],
): Value[] {
	return (Array.isArray(value) ? value : [value]).filter(
		(member): member is Value => known.includes(member as Value),
	);
}

function verbFormKey(features: FormFeatureBag): VerbFormKey | null {
	const perfect = features.perfect === "Yes";
	const future = features.future === "Yes";
	if (features.verbForm === "Part")
		return features.participleForm === "Present"
			? "presentParticiple"
			: "participle";
	if (features.verbForm === "Inf")
		return perfect ? "perfectInfinitive" : "infinitive";
	if (features.mood === "Imp") return "imperative";
	if (features.mood === "Sub")
		return future
			? "futureSubjunctive"
			: perfect
				? "perfectSubjunctive"
				: "subjunctive";
	if (future) return perfect ? "futurePerfect" : "future";
	if (perfect) return features.tense === "Past" ? "pastPerfect" : "perfect";
	if (features.tense === "Past") return "past";
	if (features.tense === "Pres") return "present";
	return null;
}

/**
 * A finite form's person. An expletive subject names the language's expletive
 * pronoun (`es` / `het`) only when the Surface holds it; one judged expletive
 * without it is read by its cell.
 */
function personOf(
	features: FormFeatureBag,
	expletiveHeld: boolean,
): FormFeatures["person"] | null {
	if (features.expletive === "Subject" && expletiveHeld)
		return { kind: "Expletive" };
	const { person, number } = features;
	if (
		(person !== "1" && person !== "2" && person !== "3") ||
		(number !== "Sing" && number !== "Plur")
	)
		return null;
	return {
		kind: "Cell",
		person,
		number,
		imperative: features.mood === "Imp",
	};
}

/** The Lemma says something when it holds more than one stored Reading. */
export function lemmaSaysSomething(readingCount: number): boolean {
	return readingCount > 1;
}
