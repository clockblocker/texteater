import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import { inflectionalBagOf } from "../../inflectional-bag.js";
import { dutchFiniteAuxiliaries } from "../../inventories/nl/auxiliaries.js";

/** A Dutch word form (noun, adjective, adverb) with optional Context article (`de`, `het`, `de/het`). */
type DutchWordForm = {
	readonly kind: "Word";
	readonly word: string;
	readonly article?: string;
};

/**
 * A Dutch verb form with its parts kept apart (`ik bel … op`, `heeft
 * gewacht`, `het heeft geregend`, `opgebeld`; nl/ADR-0004, nl/ADR-0007).
 */
type DutchVerbForm = {
	readonly kind: "Verb";
	readonly pronoun?: string;
	readonly expletive?: string;
	readonly finite?: string;
	readonly nonFinite?: string;
	readonly particle?: string;
};

export type DutchForm = DutchWordForm | DutchVerbForm;

export type DutchDisplayRun = {
	readonly text: string;
	readonly role: "Form" | "Context" | "Gap";
};

function wordsOf(form: DutchForm): string[] {
	if (form.kind === "Word") return [form.word];
	return [form.expletive, form.finite, form.nonFinite, form.particle].filter(
		(word): word is string => word !== undefined && word !== "",
	);
}

/** Form key for deduplication and matching met Surfaces against derived cells. */
export function dutchFormKey(form: DutchForm): string {
	return foldCase(wordsOf(form).join(" "), "nl");
}

/** Renders a Dutch form as DisplayRuns (Context article/pronoun, Form words, Gap `…` before split particle). */
export function displayDutchForm(form: DutchForm): DutchDisplayRun[] {
	if (form.kind === "Word")
		return [
			...(form.article === undefined
				? []
				: [{ text: `${form.article} `, role: "Context" as const }]),
			{ text: form.word, role: "Form" },
		];
	const runs: DutchDisplayRun[] =
		form.pronoun === undefined
			? []
			: [{ text: `${form.pronoun} `, role: "Context" }];
	const words = [form.expletive, form.finite, form.nonFinite].filter(
		(word): word is string => word !== undefined && word !== "",
	);
	for (const [index, word] of words.entries())
		runs.push({ text: index === 0 ? word : ` ${word}`, role: "Form" });
	if (form.particle !== undefined && form.particle !== "") {
		if (form.finite !== undefined && words.length > 0)
			runs.push({ text: " … ", role: "Gap" });
		else if (words.length > 0) runs.push({ text: " ", role: "Form" });
		runs.push({ text: form.particle, role: "Form" });
	}
	return runs;
}

type Bag = Readonly<Record<string, unknown>>;

const bagOf = (surface: Dumling.Surface<"nl">): Bag =>
	inflectionalBagOf(surface) ?? {};

/**
 * Finds the finite auxiliary in a Dutch base-order periphrastic Surface
 * (auxiliary-first *red* order, e.g. `heeft gewacht`, `wordt gelezen`,
 * `zou kunnen komen`; nl/ADR-0007).
 */
function firstAuxiliaryOf(words: readonly string[]): number {
	for (let index = 0; index < words.length; index++) {
		if (dutchFiniteAuxiliaries.has(foldCase(words[index] ?? "", "nl")))
			return index;
	}
	return 0;
}

const expletiveForms = new Set(["het", "'t", "’t"]);

function verbFormOf(surface: Dumling.Surface<"nl">): DutchVerbForm {
	const core: Bag = surface.lemma.coreFeatures;
	const bag = bagOf(surface);
	const particle =
		typeof core.hasSepPrefix === "string"
			? foldCase(core.hasSepPrefix, "nl")
			: undefined;
	const rawWords = surface.normalizedSurface.split(" ").filter(Boolean);
	const hasLeadingExpletive =
		bag.expletive === "Subject" &&
		rawWords.length > 1 &&
		expletiveForms.has(foldCase(rawWords[0] ?? "", "nl"));
	const expletive = hasLeadingExpletive ? rawWords[0] : undefined;
	const words = hasLeadingExpletive ? rawWords.slice(1) : rawWords;
	let split: string | undefined;
	const rest: string[] = [];
	for (const word of words) {
		if (
			words.length > 1 &&
			split === undefined &&
			foldCase(word, "nl") === particle
		)
			split = word;
		else rest.push(word);
	}
	const periphrastic =
		rest.length > 1 &&
		["perfect", "future", "passive", "voice"].some(
			(name) => bag[name] !== null && bag[name] !== undefined,
		);
	const finiteAt =
		bag.verbForm !== "Fin" ? -1 : periphrastic ? firstAuxiliaryOf(rest) : 0;
	let finite = finiteAt < 0 ? undefined : rest[finiteAt];
	if (
		finite !== undefined &&
		split === undefined &&
		particle !== undefined &&
		!periphrastic &&
		foldCase(finite, "nl").startsWith(particle) &&
		finite.length > particle.length
	) {
		split = finite.slice(0, particle.length);
		finite = finite.slice(particle.length);
	}
	const others = rest.filter((_, index) => index !== finiteAt).join(" ");
	return {
		kind: "Verb",
		...(expletive === undefined ? {} : { expletive }),
		...(finite === undefined ? {} : { finite }),
		...(others === "" ? {} : { nonFinite: others }),
		...(split === undefined ? {} : { particle: split }),
	};
}

/** Definite article a Dutch noun cell displays (`de`, `het`, or `de/het`). */
export function dutchNounArticle(
	gender: unknown,
	number: "Sing" | "Plur",
): string | undefined {
	if (number === "Plur") return "de";
	if (gender === "Com") return "de";
	if (gender === "Neut") return "het";
	if (
		typeof gender === "object" &&
		gender !== null &&
		"mixed" in gender &&
		Array.isArray(gender.mixed)
	)
		return "de/het";
	return undefined;
}

export function dutchFormOfSurface(surface: Dumling.Surface<"nl">): DutchForm {
	const { lemma } = surface;
	if (lemma.kind === "VERB" || lemma.kind === "AUX")
		return verbFormOf(surface);
	const bag = bagOf(surface);
	const core: Bag = lemma.coreFeatures;
	const article =
		lemma.kind === "NOUN" &&
		(bag.number === "Sing" || bag.number === "Plur")
			? dutchNounArticle(core.gender, bag.number)
			: undefined;
	return {
		kind: "Word",
		word: surface.normalizedSurface,
		...(article === undefined ? {} : { article }),
	};
}
