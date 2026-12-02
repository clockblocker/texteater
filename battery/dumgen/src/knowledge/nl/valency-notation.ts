/**
 * The Dutch word table of the concrete valency pattern notation
 * (`../valency-notation.ts`), caseless (nl/ADR-0009):
 *
 * - `S` = Subject, `O` = DirectObject, `IO` = IndirectObject.
 * - `<prep> NP` = governed Preposition (e.g. `op NP`, `aan NP`, `met NP`).
 * - `zich` = lexical Reflexive; `<prep> zich` inside a fixed phrase (`op zich`).
 * - `dat`, `of`, `w`, `te+Inf`, `Inf` = Clause, optionally prefixed with a
 *   correlate preposition (`op dat`, `aan te+Inf`, `over of`).
 * - `ergens`, `ergens naartoe`, `op een manier`, `zolang`, `zoveel` = Adverbial.
 * - `ADJ`, `als ADJ`, `voor ADJ` = Predicative.
 * - `het` = opener for a subjectless verb with at least one complement; `-` = empty.
 */
import { canonicalJson } from "common-utils";
import { dutchCorePrepositions } from "dumcorpus/inventories";
import type * as Dumrel from "dumrel/types";
import {
	type PatternWords,
	parsePattern,
	printPattern,
	type RawComplement,
	type RawPattern,
} from "../valency-notation.js";

export type ProposedDutchComplement =
	| { readonly kind: "Subject" }
	| { readonly kind: "DirectObject" }
	| { readonly kind: "IndirectObject" }
	| { readonly kind: "Preposition"; readonly preposition: string }
	| {
			readonly kind: "Adverbial";
			readonly standIn:
				| "Ergens"
				| "ErgensNaartoe"
				| "OpEenManier"
				| "Zolang"
				| "Zoveel";
	  }
	| {
			readonly kind: "Predicative";
			readonly marker: "None" | "Als" | "Voor";
	  }
	| {
			readonly kind: "Clause";
			readonly form:
				| "TeInfinitive"
				| "BareInfinitive"
				| "Dat"
				| "Of"
				| "W";
			readonly preposition?: string;
	  }
	| {
			readonly kind: "Reflexive";
			readonly preposition?: string;
	  };

export type ProposedDutchPattern = readonly ProposedDutchComplement[];

export type DutchPatternContext = { readonly verb: boolean };

type DutchParse =
	| { readonly ok: true; readonly pattern: ProposedDutchComplement[] }
	| { readonly ok: false; readonly error: string };

const clauseWord = {
	Dat: "dat",
	Of: "of",
	W: "w",
	TeInfinitive: "te+Inf",
	BareInfinitive: "Inf",
} as const;

const clauseOfWord = new Map<string, keyof typeof clauseWord>(
	Object.entries(clauseWord).map(([form, word]) => [
		word,
		form as keyof typeof clauseWord,
	]),
);

const adverbialWords = {
	Ergens: "ergens",
	ErgensNaartoe: "ergens naartoe",
	OpEenManier: "op een manier",
	Zolang: "zolang",
	Zoveel: "zoveel",
} as const;

const adverbialOfWords = new Map<string, keyof typeof adverbialWords>(
	Object.entries(adverbialWords).map(([standIn, words]) => [
		words,
		standIn as keyof typeof adverbialWords,
	]),
);

const markerWord = { Als: "als", Voor: "voor" } as const;
const markerOfPrefix: Readonly<Record<string, "Als" | "Voor">> = {
	als: "Als",
	voor: "Voor",
};

const governablePreps = [...dutchCorePrepositions].sort();

const singleHeads = new Set([
	"S",
	"O",
	"IO",
	"NP",
	"zich",
	"ADJ",
	...clauseOfWord.keys(),
	"ergens",
	"zolang",
	"zoveel",
]);

const dutchWords: PatternWords = {
	isPrefix: (word) =>
		word === "als" || word === "voor" || dutchCorePrepositions.has(word),
	headLength: (words, index) => {
		const w0 = words[index];
		if (w0 === undefined) return 0;
		const triple = `${w0} ${words[index + 1] ?? ""} ${words[index + 2] ?? ""}`;
		if (adverbialOfWords.has(triple)) return 3;
		const pair = `${w0} ${words[index + 1] ?? ""}`;
		if (adverbialOfWords.has(pair)) return 2;
		return singleHeads.has(w0) ? 1 : 0;
	},
	isOpener: (word) => word === "het",
	empty: "-",
};

type Read = ProposedDutchComplement | string;

const bareRoleComplements: Readonly<Record<string, ProposedDutchComplement>> = {
	S: { kind: "Subject" },
	O: { kind: "DirectObject" },
	IO: { kind: "IndirectObject" },
};

function prefixedComplement(
	head: string,
	prefix: string | undefined,
): Read | undefined {
	if (head === "NP")
		return prefix !== undefined && dutchCorePrepositions.has(prefix)
			? { kind: "Preposition", preposition: prefix }
			: `«${prefix ?? ""} NP» needs a Dutch governable preposition`;
	if (head === "zich") {
		if (prefix === undefined) return { kind: "Reflexive" };
		return dutchCorePrepositions.has(prefix)
			? { kind: "Reflexive", preposition: prefix }
			: `«${prefix} zich» is no fixed phrase reflexive`;
	}
	if (head === "ADJ") {
		const marker = prefix === undefined ? "None" : markerOfPrefix[prefix];
		return marker === undefined
			? `«${prefix} ADJ» is no predicative`
			: { kind: "Predicative", marker };
	}
	return undefined;
}

function complementOf(raw: RawComplement): Read {
	const { head, prefix } = raw;
	const bare = bareRoleComplements[head];
	if (bare !== undefined)
		return prefix === undefined
			? bare
			: `«${prefix} ${head}» is no complement`;
	const special = prefixedComplement(head, prefix);
	if (special !== undefined) return special;
	const clause = clauseOfWord.get(head);
	if (clause !== undefined) {
		if (prefix === undefined) return { kind: "Clause", form: clause };
		return dutchCorePrepositions.has(prefix)
			? { kind: "Clause", form: clause, preposition: prefix }
			: `«${prefix} ${head}»: ${prefix} is no Dutch governable preposition`;
	}
	const standIn = adverbialOfWords.get(head);
	if (standIn !== undefined) {
		return prefix === undefined
			? { kind: "Adverbial", standIn }
			: `«${prefix} ${head}» is no adverbial`;
	}
	return `«${head}» is no Dutch complement`;
}

export function parseDutchPattern(text: string): DutchParse {
	const parsed = parsePattern(text, dutchWords);
	if (!parsed.ok) return parsed;
	const pattern: ProposedDutchComplement[] = [];
	for (const raw of parsed.pattern.complements) {
		const read = complementOf(raw);
		if (typeof read === "string") return { ok: false, error: read };
		pattern.push(read);
	}
	return { ok: true, pattern };
}

function rawComplementOf(complement: ProposedDutchComplement): RawComplement {
	switch (complement.kind) {
		case "Subject":
			return { head: "S" };
		case "DirectObject":
			return { head: "O" };
		case "IndirectObject":
			return { head: "IO" };
		case "Preposition":
			return { prefix: complement.preposition, head: "NP" };
		case "Reflexive":
			return {
				head: "zich",
				...(complement.preposition === undefined
					? {}
					: { prefix: complement.preposition }),
			};
		case "Clause":
			return {
				head: clauseWord[complement.form],
				...(complement.preposition === undefined
					? {}
					: { prefix: complement.preposition }),
			};
		case "Adverbial":
			return { head: adverbialWords[complement.standIn] };
		case "Predicative":
			return complement.marker === "None"
				? { head: "ADJ" }
				: { prefix: markerWord[complement.marker], head: "ADJ" };
	}
}

function rawPatternOf(
	pattern: ProposedDutchPattern,
	context: DutchPatternContext,
): RawPattern {
	const subjectless =
		context.verb &&
		pattern.length > 0 &&
		!pattern.some((complement) => complement.kind === "Subject");
	return {
		...(subjectless ? { opener: "het" } : {}),
		complements: pattern.map(rawComplementOf),
	};
}

export function printDutchPattern(
	pattern: ProposedDutchPattern,
	context: DutchPatternContext,
): string {
	return printPattern(rawPatternOf(pattern, context), dutchWords);
}

function proposedDutchComplementOf(
	complement: Dumrel.DutchValencyComplement,
): ProposedDutchComplement {
	if (complement.kind === "Preposition")
		return {
			kind: "Preposition",
			preposition: complement.preposition.canonicalForm,
		};
	if (complement.kind === "Reflexive")
		return complement.preposition === undefined
			? { kind: "Reflexive" }
			: {
					kind: "Reflexive",
					preposition: complement.preposition.canonicalForm,
				};
	if (complement.kind === "Clause")
		return complement.preposition === undefined
			? { kind: "Clause", form: complement.form }
			: {
					kind: "Clause",
					form: complement.form,
					preposition: complement.preposition.canonicalForm,
				};
	return complement;
}

export function printStoredDutchPattern(
	pattern: Dumrel.ValencyPattern,
	context: DutchPatternContext,
): string {
	return printDutchPattern(
		pattern.map((complement) =>
			proposedDutchComplementOf(
				complement as Dumrel.DutchValencyComplement,
			),
		),
		context,
	);
}

function complementOrderKey(complement: Dumrel.DutchValencyComplement): string {
	switch (complement.kind) {
		case "Subject":
			return "0";
		case "Reflexive":
			return `1:${complement.preposition?.canonicalForm ?? ""}`;
		case "IndirectObject":
			return "2";
		case "DirectObject":
			return "3";
		case "Preposition":
			return `4:${complement.preposition.canonicalForm}`;
		case "Adverbial":
			return `5:${complement.standIn}`;
		case "Predicative":
			return `6:${complement.marker}`;
		case "Clause":
			return `7:${complement.preposition?.canonicalForm ?? ""}:${complement.form}`;
	}
}

export function canonicalizeDutchPattern(
	pattern: readonly Dumrel.DutchValencyComplement[],
): Dumrel.DutchValencyComplement[] {
	return [...pattern].sort((left, right) =>
		complementOrderKey(left).localeCompare(complementOrderKey(right)),
	);
}

export function dutchPatternKey(pattern: Dumrel.ValencyPattern): string {
	const canonical = canonicalizeDutchPattern(
		pattern as readonly Dumrel.DutchValencyComplement[],
	);
	return canonicalJson(canonical.map(proposedDutchComplementOf));
}

export const dutchPatternRegex = (() => {
	const prepAlt = `(?:${governablePreps.join("|")})`;
	const clause = "(?:dat|of|w|te\\+Inf|Inf)";
	const comp = [
		"(?:S|IO|O)",
		`${prepAlt} NP`,
		"zich",
		`${prepAlt} zich`,
		clause,
		`${prepAlt} ${clause}`,
		"ergens(?: naartoe)?",
		"op een manier",
		"zolang",
		"zoveel",
		"(?:(?:als|voor) )?ADJ",
	].join("|");
	return `^(?:-|(?:het )?(?:${comp})(?: (?:${comp}))*)$`;
})();
