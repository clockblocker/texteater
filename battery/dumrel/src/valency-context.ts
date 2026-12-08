import { ParsingError } from "common-utils/validation";
import { foldCase, parseUnit } from "dumling";
import type * as Dumling from "dumling/types";
import { structuralKeys } from "./fingerprint.js";
import { issue, type Path, prefixIssues } from "./issue.js";
import { dumrelLanguagePacks } from "./languages/registry.js";
import type {
	ValencyComplement,
	ValencyFrame,
	ValencyPattern,
} from "./types.js";
import { allowedComplementKinds } from "./valency-policy.js";

/**
 * A complement the source's route allows. A Preposition complement names an
 * ADP Lemma of the source Language. Each language's pack validates its own
 * complement payload shapes (`languages/<L>/pack.ts`), keeping one language's
 * fields (such as German `governedCase`, `marker`, or `form`) from leaking
 * into another language's Reading even when both allow the same `kind`. A
 * Reflexive that is the object of a fixed phrase's preposition names that ADP
 * Lemma too, and the preposition is a word of the source's Canonical Form
 * (`außer sein`, `op nemen`) (ADR 0052).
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
	const languageFailure = dumrelLanguagePacks[
		language
	].valency.checkComplement(complement, path);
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

/**
 * Globally once-per-pattern complements (#1397): Subject and Reflexive appear
 * at most once in any language's Valency Pattern. Recurrence caps for
 * DirectObject, IndirectObject, and Preposition live in each language pack's
 * `valency.checkPattern`.
 */
const onceInPattern: ReadonlySet<ValencyComplement["kind"]> = new Set([
	"Subject",
]);

/**
 * Checks structural invariants of one concrete pattern: at most one Reflexive
 * per pattern universally, plus any language-specific pattern invariants
 * registered in `languages/<L>/pack.ts`.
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
	const { valency } = dumrelLanguagePacks[language];
	return "checkPattern" in valency
		? valency.checkPattern?.(pattern, path)
		: undefined;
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
