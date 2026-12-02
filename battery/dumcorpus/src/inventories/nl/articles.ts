import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import type {
	ArticleAgreement,
	ArticleMember,
} from "../../article-evidence.js";
import type { AuthoredMember } from "../member.js";
import { nlMember } from "./builder.js";

export type DutchDetCore = Dumling.Lemma<"nl", "Lexeme", "DET">["coreFeatures"];

export const emptyDutchDetCore: DutchDetCore = {
	gender: null,
	number: null,
	person: null,
	polite: null,
	poss: null,
	pronType: null,
};

const articleLemma = (
	canonicalForm: string,
	core: Partial<DutchDetCore>,
): Dumling.Lemma<"nl", "Lexeme", "DET"> => ({
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "DET",
	canonicalForm,
	coreFeatures: { ...emptyDutchDetCore, pronType: "Art", ...core },
});

/**
 * Dutch definite (`de`, `het`) and indefinite (`een`) article pillar cells
 * (nl/ADR-0008). Dutch articles carry no grammatical case.
 */
export const dutchArticles: readonly AuthoredMember<"nl">[] = [
	nlMember({
		lemma: articleLemma("de", { gender: "Com", number: "Sing" }),
		emoji: "👆",
		ipa: "də",
		definition:
			"Bepaald lidwoord bij enkelvoudige de-woorden (de man, de tafel).",
		en: ["the"],
		ru: ["определённый артикль (общий род, ед. ч.)"],
	}),
	nlMember({
		lemma: articleLemma("de", { gender: null, number: "Plur" }),
		emoji: "👆👥",
		ipa: "də",
		definition:
			"Bepaald lidwoord bij alle meervoudige zelfstandige naamwoorden (de huizen, de mannen).",
		en: ["the"],
		ru: ["определённый артикль (мн. ч.)"],
	}),
	nlMember({
		lemma: articleLemma("het", { gender: "Neut", number: "Sing" }),
		emoji: "👆⬜",
		ipa: "ɦɛt",
		definition:
			"Bepaald lidwoord bij enkelvoudige het-woorden en verkleinwoorden (het huis, het hondje).",
		en: ["the"],
		ru: ["определённый артикль (средний род, ед. ч.)"],
	}),
	nlMember({
		lemma: articleLemma("een", { gender: null, number: "Sing" }),
		emoji: "☝",
		ipa: "ən",
		definition:
			"Onbepaald lidwoord bij enkelvoudige telbare zelfstandige naamwoorden (een huis, een man).",
		en: ["a", "an"],
		ru: ["неопределённый артикль (ед. ч.)"],
	}),
];

/** Shortened standalone Dutch article clitics (`'t` → `het`, `'n` → `een`). */
const shorthands: Readonly<Record<string, readonly string[]>> = {
	"'t": ["het"],
	"’t": ["het"],
	"'n": ["een"],
	"’n": ["een"],
};

/**
 * The Dutch article forms a member spells, read through its Fusion (`zo'n` →
 * `een`) or Shorthand (`'t` → `het`, `'n` → `een`), compared via Dutch case
 * folding. A Typo returns undefined.
 */
export function dutchArticleSpellings(
	member: ArticleMember,
): readonly string[] | undefined {
	if (member.orthography === "Typo") return undefined;
	if (member.orthography === "Fused") {
		const surface =
			member.component === undefined
				? undefined
				: member.fusion?.components[member.component]?.surface;
		return surface === undefined ? [] : [foldCase(surface, "nl")];
	}
	const spelling = foldCase(member.attested, "nl");
	if (member.orthography === "Shorthand") return shorthands[spelling] ?? [];
	return [spelling];
}

/**
 * The Dutch DET article cell that agrees with `head` (nl/ADR-0008): `de` for
 * `Com` singular or any plural, `het` for `Neut` singular, `een` for any
 * singular. Dual-gender (`mixed`) nouns accept either `de` or `het`.
 */
export function dutchArticleCell(
	member: ArticleMember,
	head: ArticleAgreement,
): AuthoredMember<"nl"> | undefined {
	const spellings = dutchArticleSpellings(member) ?? [];
	return dutchArticles.find(({ lemma }) => {
		const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
		return (
			spellings.includes(lemma.canonicalForm) &&
			(head.number === null || core.number === head.number) &&
			(head.gender === null ||
				core.gender === null ||
				core.number === "Plur" ||
				(typeof head.gender === "string"
					? core.gender === head.gender
					: head.gender.some((gender) => core.gender === gender)))
		);
	});
}
