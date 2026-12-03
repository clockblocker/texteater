/**
 * Dutch closed-class inventories and lexical predicates shared by the
 * declarative Dutch segmentation profile and its rescue pass.
 */
import { dutchModalVerbs, dutchParticleMember } from "dumcorpus/inventories";
import type { EnginePiece, EngineSentence } from "../engine/types.js";
import { dutchWordOf } from "./normalize.js";

export const NL_ARTICLES: ReadonlySet<string> = new Set([
	"de",
	"het",
	"'t",
	"een",
	"'n",
]);

export const NL_MODAL_FORMS: ReadonlySet<string> = new Set(
	[...dutchModalVerbs].flatMap((verb) => {
		if (verb === "kunnen")
			return ["kunnen", "kan", "kunt", "kun", "kon", "konden", "gekund"];
		if (verb === "moeten")
			return ["moeten", "moet", "moest", "moesten", "gemoeten"];
		if (verb === "mogen")
			return ["mogen", "mag", "mocht", "mochten", "gemogen"];
		if (verb === "willen")
			return [
				"willen",
				"wil",
				"wilt",
				"wilde",
				"wilden",
				"wou",
				"wouden",
				"gewild",
			];
		if (verb === "hoeven")
			return ["hoeven", "hoef", "hoeft", "hoefde", "hoefden", "gehoefd"];
		return [verb];
	}),
);

export const NL_MODAL_INFINITIVES: ReadonlySet<string> = new Set([
	...dutchModalVerbs,
]);

export const NL_ZIJN_FORMS: ReadonlySet<string> = new Set([
	"zijn",
	"ben",
	"bent",
	"is",
	"was",
	"waren",
	"zij",
	"ware",
	"wees",
]);

export const NL_HEBBEN_FORMS: ReadonlySet<string> = new Set([
	"hebben",
	"heb",
	"hebt",
	"heeft",
	"had",
	"hadden",
]);

export const NL_ZULLEN_FORMS: ReadonlySet<string> = new Set([
	"zullen",
	"zal",
	"zult",
	"zul",
	"zou",
	"zouden",
]);

export const NL_LATEN_FORMS: ReadonlySet<string> = new Set([
	"laten",
	"laat",
	"liet",
	"lieten",
]);

export const NL_KRIJGEN_FORMS: ReadonlySet<string> = new Set([
	"krijgen",
	"krijg",
	"krijgt",
	"kreeg",
	"kregen",
]);

export const NL_WORDEN_RESCUE_FORMS: ReadonlySet<string> = new Set([
	"word",
	"wordt",
	"werd",
	"werden",
]);

export const NL_PARTICIPLE_SHAPE =
	/^(\p{Ll}*ge\p{Ll}{2,}(t|d|en|n)|(be|ver|er|her|ont)\p{Ll}{2,}(t|d|en|n))$/u;

const NL_NON_REFLEXIVE_PRONOUNS: ReadonlySet<string> = new Set([
	"hem",
	"haar",
	"hen",
	"hun",
	"elkaar",
	"'m",
	"'r",
	"d'r",
]);

export const NL_GOV_PREPS: ReadonlySet<string> = new Set([
	"aan",
	"op",
	"in",
	"met",
	"naar",
	"over",
	"uit",
	"van",
	"voor",
	"tegen",
	"bij",
	"om",
	"tot",
]);

export const NL_NON_VERB_CLOSED: ReadonlySet<string> = new Set([
	"te",
	"niet",
	"en",
	"of",
	"dat",
	"om",
	"als",
	"dan",
	"toen",
	"maar",
	"want",
	"dus",
	"ook",
	"nog",
	"al",
	"wel",
	"er",
	"hier",
	"daar",
	"waar",
	"wie",
	"wat",
	"hoe",
	"ik",
	"jij",
	"je",
	"hij",
	"zij",
	"ze",
	"wij",
	"we",
	"jullie",
	"u",
	"hem",
	"haar",
	"hen",
	"hun",
	"mij",
	"me",
	"ons",
	"zich",
	"elkaar",
	"deze",
	"die",
	"dit",
	"geen",
	"mijn",
	"onze",
]);

export const ALLOWED_TWO_WORD_NEG_NL = new Set(["eens", "waar"]);
export const BINOMIAL_WORDS_NL = new Set(["en", "of"]);
export const NL_CORRELATOR_PAIRS: readonly (readonly [string, string])[] = [
	["zowel", "als"],
	["noch", "noch"],
];

export const nlWord = (piece: EnginePiece): string =>
	dutchWordOf({ text: piece.text, surface: piece.surface });

export function isNlAuthoredParticle(word: string): boolean {
	return (
		dutchParticleMember({
			canonicalForm: word,
			coreFeatures: { partType: "Mod", polarity: null },
		}) !== undefined ||
		dutchParticleMember({
			canonicalForm: word,
			coreFeatures: { partType: "Inf", polarity: null },
		}) !== undefined ||
		dutchParticleMember({
			canonicalForm: word,
			coreFeatures: { partType: null, polarity: "Neg" },
		}) !== undefined
	);
}

export function isClauseCoreferentNl(
	sentence: EngineSentence,
	clauseOf: ReadonlyMap<number, number>,
	piece: EnginePiece,
): boolean {
	const w = nlWord(piece);
	if (NL_NON_REFLEXIVE_PRONOUNS.has(w)) return false;
	if (w === "zich" || w === "zichzelf") return true;
	const cid = clauseOf.get(piece.id) ?? piece.clause;
	const hasSubject = (targets: readonly string[]) =>
		sentence.pieces.some(
			(other) =>
				(clauseOf.get(other.id) ?? other.clause) === cid &&
				targets.includes(nlWord(other)),
		);
	if (w === "me" || w === "mij" || w === "mezelf" || w === "mijzelf") {
		return hasSubject(["ik", "'k"]);
	}
	if (w === "ons" || w === "onszelf") return hasSubject(["wij", "we"]);
	if (w === "je" || w === "jou" || w === "jezelf" || w === "jouzelf") {
		return hasSubject(["jij", "je", "u"]);
	}
	if (w === "jullie" || w === "julliezelf") return hasSubject(["jullie"]);
	if (w === "u" || w === "uzelf") return hasSubject(["u"]);
	return true;
}
