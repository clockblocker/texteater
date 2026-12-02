import { ParsingError } from "common-utils/validation";
import { foldCase, parseUnit } from "dumling";
import type * as Dumling from "dumling/types";
import { structuralKeys } from "./fingerprint.js";
import { issue, type Path, prefixIssues } from "./issue.js";
import type {
	ValencyComplement,
	ValencyFrame,
	ValencyPattern,
} from "./types.js";
import { allowedComplementKinds } from "./valency-policy.js";
import {
	adverbialStandInValues,
	clauseFormValues,
	dutchAdverbialStandInValues,
	dutchClauseFormValues,
	dutchPredicativeMarkerValues,
	predicativeMarkerValues,
} from "./vocabulary.js";

const germanStandIns: ReadonlySet<string> = new Set(adverbialStandInValues);
const germanPredicativeMarkers: ReadonlySet<string> = new Set(
	predicativeMarkerValues,
);
const germanClauseForms: ReadonlySet<string> = new Set(clauseFormValues);
const dutchStandIns: ReadonlySet<string> = new Set(dutchAdverbialStandInValues);
const dutchPredicativeMarkers: ReadonlySet<string> = new Set(
	dutchPredicativeMarkerValues,
);
const dutchClauseForms: ReadonlySet<string> = new Set(dutchClauseFormValues);

type ComplementLanguageCheck = (
	complement: ValencyComplement,
	path: Path,
) => ParsingError | undefined;

/**
 * Per-language complement shape checks over the shared `ValencyComplement`
 * union so one language's complement payload (such as German `governedCase`,
 * `standIn`, `marker`, or `form`) can never leak into another language's
 * Reading even when both languages allow the same complement `kind`.
 */
const complementLanguageChecks: {
	readonly [L in Dumling.Language]: ComplementLanguageCheck;
} = {
	de(complement, path) {
		switch (complement.kind) {
			case "Preposition":
				return "governedCase" in complement
					? undefined
					: issue(
							path,
							"A German Preposition complement names its governedCase",
						);
			case "Reflexive":
				return "governedCase" in complement
					? undefined
					: issue(
							path,
							"A German Reflexive names its case; another language's names none",
						);
			case "Adverbial":
				return germanStandIns.has(complement.standIn)
					? undefined
					: issue(
							[...path, "standIn"],
							`Unsupported German Adverbial stand-in: ${complement.standIn}`,
						);
			case "Predicative":
				return germanPredicativeMarkers.has(complement.marker)
					? undefined
					: issue(
							[...path, "marker"],
							`Unsupported German Predicative marker: ${complement.marker}`,
						);
			case "Clause":
				return germanClauseForms.has(complement.form)
					? undefined
					: issue(
							[...path, "form"],
							`Unsupported German Clause form: ${complement.form}`,
						);
			case "Case":
				return undefined;
			default:
				return issue(
					[...path, "kind"],
					`German Readings take no ${complement.kind} complement`,
				);
		}
	},
	en(complement, path) {
		switch (complement.kind) {
			case "Preposition":
				return "governedCase" in complement
					? issue(
							path,
							"An English Preposition complement names no governedCase",
						)
					: undefined;
			case "Reflexive":
				return "governedCase" in complement
					? issue(
							path,
							"A German Reflexive names its case; another language's names none",
						)
					: undefined;
			case "Subject":
			case "DirectObject":
			case "IndirectObject":
				return undefined;
			default:
				return issue(
					[...path, "kind"],
					`English Readings take no ${complement.kind} complement`,
				);
		}
	},
	he(complement, path) {
		switch (complement.kind) {
			case "Preposition":
				return "governedCase" in complement
					? issue(
							path,
							"A Hebrew Preposition complement names no governedCase",
						)
					: undefined;
			case "Subject":
			case "DirectObject":
				return undefined;
			default:
				return issue(
					[...path, "kind"],
					`Hebrew Readings take no ${complement.kind} complement`,
				);
		}
	},
	nl(complement, path) {
		switch (complement.kind) {
			case "Preposition":
				return "governedCase" in complement
					? issue(
							path,
							"A Dutch Preposition complement names no governedCase",
						)
					: undefined;
			case "Reflexive":
				return "governedCase" in complement
					? issue(
							path,
							"A German Reflexive names its case; another language's names none",
						)
					: undefined;
			case "Adverbial":
				return dutchStandIns.has(complement.standIn)
					? undefined
					: issue(
							[...path, "standIn"],
							`Unsupported Dutch Adverbial stand-in: ${complement.standIn}`,
						);
			case "Predicative":
				return dutchPredicativeMarkers.has(complement.marker)
					? undefined
					: issue(
							[...path, "marker"],
							`Unsupported Dutch Predicative marker: ${complement.marker}`,
						);
			case "Clause":
				return dutchClauseForms.has(complement.form)
					? undefined
					: issue(
							[...path, "form"],
							`Unsupported Dutch Clause form: ${complement.form}`,
						);
			case "Subject":
			case "DirectObject":
			case "IndirectObject":
				return undefined;
			default:
				return issue(
					[...path, "kind"],
					`Dutch Readings take no ${complement.kind} complement`,
				);
		}
	},
};

/**
 * A complement the source's route allows. A Preposition complement names an
 * ADP Lemma of the source Language. A German one names an oblique case, and
 * dumcorpus checks it against the ADP Case Table (ADR 0041). A Hebrew,
 * English or Dutch one names no case (`סמך על`, `depend on`, `wachten op`). A
 * German Reflexive names its case, another language's none. A Reflexive that
 * is the object of a fixed phrase's preposition names that ADP Lemma too, and
 * the preposition is a word of the source's Canonical Form (`außer sein`, `op
 * nemen`); dumcorpus checks German's case (ADR 0052). A German or Dutch Clause
 * with a `da(r)-`/`er-` correlate names that ADP Lemma as its `preposition`.
 */
function parseValencyComplement<R extends Dumling.Reading>(
	source: R,
	complement: ValencyComplement,
	path: Path,
): ValencyComplement | ParsingError {
	const { family, kind, language } = source.lemma;
	if (!allowedComplementKinds(source.lemma).includes(complement.kind))
		return issue(
			[...path, "kind"],
			`${family} ${kind} Readings take no ${complement.kind} complement`,
		);
	const languageFailure = complementLanguageChecks[language](
		complement,
		path,
	);
	if (languageFailure) return languageFailure;
	if (!("preposition" in complement) || complement.preposition === undefined)
		return complement;
	const preposition = parsePreposition(source, complement.preposition, [
		...path,
		"preposition",
	]);
	if (preposition instanceof ParsingError) return preposition;
	if (
		complement.kind === "Reflexive" &&
		!source.lemma.canonicalForm
			.split(" ")
			.some(
				(word) =>
					foldCase(word, language) ===
					foldCase(preposition.canonicalForm, language),
			)
	)
		return issue(
			[...path, "preposition"],
			"A Reflexive's preposition is a word of its Reading's Canonical Form",
		);
	// parseUnit keeps the input's Language, so the parsed ADP Lemma fits the
	// variant complement came from; TypeScript can't correlate the two unions.
	return { ...complement, preposition } as ValencyComplement;
}

/** A complement's preposition: an ADP Lemma of the source Language. */
function parsePreposition<R extends Dumling.Reading>(
	source: R,
	value: unknown,
	path: Path,
): Dumling.Lemma | ParsingError {
	const parsed = parseUnit(value);
	if (!parsed.success) return prefixIssues(parsed.error, path);
	const { chain } = parsed;
	if (
		chain.unitKind !== "Lemma" ||
		chain.family !== "Lexeme" ||
		chain.kind !== "ADP"
	)
		return issue(path, "A governed preposition must be an ADP Lemma");
	if (chain.value.language !== source.lemma.language)
		return issue(
			[...path, "language"],
			"A governed preposition must use the source Language",
		);
	return chain.value;
}

/** The complements a single pattern names at most once (ADRs 0034, 0052, 0057). */
const onceInPattern: ReadonlySet<ValencyComplement["kind"]> = new Set([
	"Preposition",
	"Subject",
	"DirectObject",
	"IndirectObject",
]);

type PatternLanguageCheck = (
	pattern: ValencyPattern,
	path: Path,
) => ParsingError | undefined;

/**
 * Per-language pattern-level invariants (e.g., German `Nom` stands only first
 * in a Valency Pattern, as its subject).
 */
const patternLanguageChecks: {
	readonly [L in Dumling.Language]?: PatternLanguageCheck;
} = {
	de(pattern, path) {
		for (const [index, complement] of pattern.entries()) {
			if (
				index > 0 &&
				complement.kind === "Case" &&
				complement.governedCase === "Nom"
			)
				return issue(
					[...path, index, "governedCase"],
					"A Nom Case complement stands only first in a Valency Pattern, as its subject",
				);
		}
		return undefined;
	},
};

/**
 * Checks structural invariants of one concrete pattern: at most one Reflexive
 * per pattern universally, plus any language-specific pattern invariants.
 */
function checkPatternInvariants(
	pattern: ValencyPattern,
	language: Dumling.Language,
	path: Path,
): ParsingError | undefined {
	let seenReflexive = false;
	for (const [index, complement] of pattern.entries()) {
		if (complement.kind === "Reflexive") {
			if (seenReflexive)
				return issue(
					[...path, index],
					"A Valency Pattern has at most one Reflexive",
				);
			seenReflexive = true;
		}
	}
	return patternLanguageChecks[language]?.(pattern, path);
}

/**
 * One concrete Valency Pattern whose complements the source's route allows
 * (ADR 0034). Each Preposition, Subject, DirectObject, IndirectObject or
 * Reflexive appears at most once per pattern; a German Case (such as double
 * Acc in `jemanden etwas fragen`), Adverbial, Predicative or Clause may recur.
 * A German Nom stands only at index 0.
 */
export function parseValencyPattern<R extends Dumling.Reading>(
	source: R,
	pattern: ValencyPattern,
	path: Path,
): ValencyPattern | ParsingError {
	const key = structuralKeys();
	const complements: ValencyComplement[] = [];
	const seenOnce = new Set<string>();
	for (const [index, value] of pattern.entries()) {
		const complementPath = [...path, index];
		const complement = parseValencyComplement(
			source,
			value,
			complementPath,
		);
		if (complement instanceof ParsingError) return complement;
		if (onceInPattern.has(complement.kind)) {
			const identity = key(complement);
			if (seenOnce.has(identity))
				return issue(
					complementPath,
					"A Valency Pattern lists each Preposition, Subject or object complement once",
				);
			seenOnce.add(identity);
		}
		complements.push(complement);
	}
	const invariantFailure = checkPatternInvariants(
		complements,
		source.lemma.language,
		path,
	);
	if (invariantFailure) return invariantFailure;
	return complements;
}

/**
 * A Reading's accumulated Valency Patterns: each pattern validated against
 * the source's route, with every pattern distinct by structural identity.
 */
export function parseValencyFrame<R extends Dumling.Reading>(
	source: R,
	frame: ValencyFrame,
	path: Path,
): ValencyFrame | ParsingError {
	const key = structuralKeys();
	const patterns: ValencyPattern[] = [];
	const seen = new Set<string>();
	for (const [index, pattern] of frame.entries()) {
		const patternPath = [...path, index];
		const parsed = parseValencyPattern(source, pattern, patternPath);
		if (parsed instanceof ParsingError) return parsed;
		const identity = key(parsed);
		if (seen.has(identity))
			return issue(
				patternPath,
				"Reading valency lists each Valency Pattern once",
			);
		seen.add(identity);
		patterns.push(parsed);
	}
	return patterns;
}

export function checkValencyFrameInvariants(
	frame: ValencyFrame,
	language: Dumling.Language,
	path: Path,
): ParsingError | undefined {
	const key = structuralKeys();
	const seen = new Set<string>();
	for (const [index, pattern] of frame.entries()) {
		const patternPath = [...path, index];
		const failure = checkPatternInvariants(pattern, language, patternPath);
		if (failure) return failure;
		const identity = key(pattern);
		if (seen.has(identity))
			return issue(
				patternPath,
				"Reading valency lists each Valency Pattern once",
			);
		seen.add(identity);
	}
	return undefined;
}
