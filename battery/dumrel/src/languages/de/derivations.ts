import type { ConjugationClass, PluralPattern } from "../../generated/types.js";

const UMLAUT: Readonly<Record<string, string>> = { a: "ä", o: "ö", u: "ü" };

function umlautings(singular: string): string[] {
	const results: string[] = [];
	for (let index = 0; index < singular.length; index++) {
		const letter = singular.charAt(index);
		const umlaut = UMLAUT[letter];
		if (!umlaut) continue;
		const doubled = singular.charAt(index + 1) === letter && letter !== "u";
		results.push(
			singular.slice(0, index) +
				umlaut +
				singular.slice(index + (doubled ? 2 : 1)),
		);
	}
	return results;
}

const FOREIGN_ENDINGS = ["a", "o", "um", "us", "on", "is"] as const;

/**
 * The Plural Pattern that turns a German noun's nominative singular into this
 * nominative plural (#597).
 */
export function germanPluralPattern(
	singular: string,
	plural: string,
): PluralPattern {
	const base = singular.toLocaleLowerCase("de");
	const form = plural.toLocaleLowerCase("de");
	if (form === base) return "NoEnding";
	const stems = /(in|s)$/.test(base) ? [base, base + base.at(-1)] : [base];
	for (const stem of stems) {
		if (form === `${stem}e`) return "E";
		if (form === `${stem}n` || form === `${stem}en`) return "En";
	}
	if (form === `${base}er`) return "Er";
	if (form === `${base}s`) return "S";
	for (const ending of FOREIGN_ENDINGS)
		if (
			base.endsWith(ending) &&
			base.length > ending.length &&
			form === `${base.slice(0, -ending.length)}en`
		)
			return "En";
	for (const umlauted of umlautings(base)) {
		if (form === umlauted) return "UmlautOnly";
		if (form === `${umlauted}e`) return "UmlautE";
		if (form === `${umlauted}er`) return "UmlautEr";
	}
	return "Other";
}

const words = (form: string) =>
	form
		.toLocaleLowerCase("de")
		.split(/\s+/u)
		.filter((word) => word !== "");

const stemOf = (infinitive: string) =>
	infinitive.endsWith("en")
		? infinitive.slice(0, -2)
		: infinitive.endsWith("n")
			? infinitive.slice(0, -1)
			: infinitive;

/**
 * The conjugation class this Präteritum form attests for a German verb (ADR
 * 0038), judged on the stem.
 */
export function germanConjugationClass(
	infinitive: string,
	praeteritum: string,
): ConjugationClass {
	const [finite = "", ...particles] = words(praeteritum);
	let stem = stemOf(words(infinitive).join(""));
	const particle = particles.join("");
	if (particle && stem.startsWith(particle))
		stem = stem.slice(particle.length);
	if (!finite.endsWith("te")) return "Strong";
	const base = finite.slice(0, -2);
	const keeps = (candidate: string) =>
		candidate !== "" && (stem === candidate || stem.endsWith(candidate));
	return keeps(base) || (base.endsWith("e") && keeps(base.slice(0, -1)))
		? "Weak"
		: "Mixed";
}
