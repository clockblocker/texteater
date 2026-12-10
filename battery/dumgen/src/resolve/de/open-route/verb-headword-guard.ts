/**
 * Deterministic headword guards on German verbal open routes (`Lexeme/VERB`
 * and `Locution/VERB`):
 *
 * 1. A `Lexeme/VERB` Canonical Form is a single word, except for the Duden-spaced
 *    Lexeme-prefix verbs whose judged `hasSepPrefix` is a `germanSeparableLexemeParts`
 *    member written apart before the base verb (e.g. `übrig bleiben`). This rejects
 *    multi-word hallucinations like `"gefasst sein"` on a `Lexeme/VERB` unit.
 * 2. When a verbal unit attests a non-Typo/non-Shorthand lexical verb head (not in
 *    `judged.auxiliaries`, `outsideHeadword`, or subject `es`), canonicalization
 *    must not swap that attested verb head to an unrelated verb lemma (e.g.
 *    `[mach, gefasst]` → `"gefasst sein"`). Closed paradigms (`sein`, `haben`,
 *    `werden`, modals) are checked against `closedVerbForms`; open verbs allow
 *    all genuine German strong, umlaut, ablaut, `ge-` participle, `gegessen`,
 *    and separable-prefix morphology without false positives.
 */

import {
	closedVerbForms,
	germanIrregularPresents,
	germanSeparableParticles,
	germanSeparablePrefixes,
} from "dumcorpus/inventories";
import type * as Dumling from "dumling/types";
import { InvalidModelOutput } from "../../../errors.js";
import type { Judged } from "../canonical-form.js";
import { fixedSpelling, type Member, type Target } from "../target.js";
import { fold, type Shape, spellingOf } from "./shape.js";

const ADJECTIVE_ENDINGS = ["", "e", "en", "er", "es", "em"] as const;
const INFINITIVE_END = /^(?:sein|tun|[a-zäöüß]+(?:en|ln|rn|sein|tun))$/u;

/** Expanded allowed forms for each closed German verb lemma (`sein`, `haben`, `werden`, modals). */
const closedVerbAllowedForms: ReadonlyMap<
	string,
	ReadonlySet<string>
> = new Map(
	Object.entries(closedVerbForms).map(([lemma, forms]) => {
		const allowed = new Set<string>();
		for (const raw of forms) {
			const form = fold(raw);
			allowed.add(form);
			if (form.endsWith("e") && form.length >= 3)
				allowed.add(form.slice(0, -1));
			if (form.startsWith("ge"))
				for (const ending of ADJECTIVE_ENDINGS)
					allowed.add(`${form}${ending}`);
		}
		const partBase = lemma === "sein" ? "seiend" : `${fold(lemma)}d`;
		for (const ending of ADJECTIVE_ENDINGS)
			allowed.add(`${partBase}${ending}`);
		return [fold(lemma), allowed];
	}),
);

/** Irregular open verbs whose inflected forms are explicitly cataloged in dumcorpus. */
const irregularVerbForms: ReadonlyMap<string, ReadonlySet<string>> = new Map(
	Object.entries(germanIrregularPresents).map(([lemma, forms]) => [
		fold(lemma),
		new Set([fold(lemma), ...forms.map(fold)]),
	]),
);

const onsetOf = (word: string): string =>
	(/^[^aeiouäöüy]*/u.exec(word)?.[0] ?? "").replace(/^ph/u, "f");

function singleVerbCompatible(token: string, verb: string): boolean {
	if (token === verb) return true;
	const closed = closedVerbAllowedForms.get(verb);
	if (closed !== undefined) return closed.has(token);
	if (verb === "essen" && token.startsWith("gegess")) return true;
	if (irregularVerbForms.get(verb)?.has(token)) return true;
	const verbOnset = onsetOf(verb);
	if (onsetOf(token) === verbOnset) return true;
	if (token.startsWith("ge") && token.length >= 4) {
		if (onsetOf(token.slice(2)) === verbOnset) return true;
	}
	return false;
}

function matchesWithPrefix(
	token: string,
	verb: string,
	prefix: string,
): boolean {
	if (!verb.startsWith(prefix) || verb.length < prefix.length + 3)
		return false;
	const baseVerb = verb.slice(prefix.length);
	if (singleVerbCompatible(token, baseVerb)) return true;
	if (!token.startsWith(prefix) || token.length <= prefix.length + 1)
		return false;
	const stripped = token.slice(prefix.length);
	if (singleVerbCompatible(stripped, baseVerb)) return true;
	return (
		stripped.startsWith("zu") &&
		stripped.length > 3 &&
		singleVerbCompatible(stripped.slice(2), baseVerb)
	);
}

function verbTokenCompatible(
	rawToken: string,
	canonicalVerb: string,
	knownPrefix: string | undefined,
): boolean {
	const token = fold(rawToken);
	const verb = fold(canonicalVerb);
	if (singleVerbCompatible(token, verb)) return true;

	const prefixes = new Set<string>();
	if (knownPrefix !== undefined) prefixes.add(fold(knownPrefix));
	for (const candidate of germanSeparablePrefixes) {
		if (verb.startsWith(candidate) && verb.length >= candidate.length + 3)
			prefixes.add(candidate);
	}
	for (const prefix of prefixes) {
		if (matchesWithPrefix(token, verb, prefix)) return true;
	}
	return false;
}

function separablePrefixOf(
	core: Dumling.Lemma<"de">["coreFeatures"],
): string | undefined {
	const value: unknown =
		"hasSepPrefix" in core ? core.hasSepPrefix : undefined;
	return typeof value === "string" ? value : undefined;
}

/**
 * Aligns fixed non-verb words of a multi-word Canonical Form to kept members
 * 1-to-1 so fixed words like `gefasst` in `gefasst sein` are not mistaken for
 * the attested verb head.
 */
function unalignedMembers(
	kept: readonly Member[],
	fixedWords: readonly string[],
	normalized: readonly string[],
	readings: ReadonlyMap<number, string>,
): readonly Member[] {
	if (fixedWords.length === 0) return kept;
	const matched = new Set<number>();
	for (const fixedWord of fixedWords) {
		const cited = fold(fixedWord);
		const found = kept.find((member) => {
			if (matched.has(member.position)) return false;
			const attested = fold(
				fixedSpelling(member, readings) ?? spellingOf(member),
			);
			const norm = fold(normalized[member.position] ?? "");
			return attested === cited || norm === cited;
		});
		if (found) matched.add(found.position);
	}
	return kept.filter((member) => !matched.has(member.position));
}

/**
 * Checks German verbal Canonical Forms against single-word `Lexeme/VERB` and
 * head-verb preservation invariants; returns `InvalidModelOutput` when broken.
 */
export function checkGermanVerbHeadword(input: {
	readonly target: Target;
	readonly shape: Shape;
	readonly canonicalForm: string;
	readonly core: Dumling.Lemma<"de">["coreFeatures"];
	readonly normalized: readonly string[];
	readonly judged: Judged;
	readonly outside: ReadonlySet<number>;
	readonly expletivePosition: number | undefined;
}): InvalidModelOutput | undefined {
	const {
		target,
		shape,
		canonicalForm,
		core,
		normalized,
		judged,
		outside,
		expletivePosition,
	} = input;
	if (!shape.verbal) return undefined;

	const sepPrefix = shape.lexeme ? separablePrefixOf(core) : undefined;
	const tokens = canonicalForm.split(/\s+/u).filter(Boolean);

	// 1. Single-word Lexeme/VERB guard (allowing only Duden-spaced Lexeme-prefix verbs like `übrig bleiben`).
	if (shape.lexeme && /\s/u.test(canonicalForm)) {
		const foldedPrefix = sepPrefix === undefined ? "" : fold(sepPrefix);
		const spacedLexemePrefix =
			tokens.length === 2 &&
			sepPrefix !== undefined &&
			fold(tokens[0] ?? "") === foldedPrefix &&
			germanSeparablePrefixes.has(foldedPrefix) &&
			!germanSeparableParticles.has(foldedPrefix);
		if (!spacedLexemePrefix) {
			return new InvalidModelOutput({
				stage: "canonical",
				message: `German Lexeme/VERB Canonical Form «${canonicalForm}» must be a single word`,
			});
		}
	}

	// 2. Head-verb preservation guard on Lexeme/VERB and Locution/VERB.
	const lastToken = tokens.at(-1) ?? "";
	if (!INFINITIVE_END.test(lastToken)) return undefined;

	const kept = target.members.filter(
		(member) =>
			!outside.has(member.position) &&
			!(judged.auxiliaries?.has(member.position) ?? false) &&
			member.position !== expletivePosition,
	);
	if (kept.length === 0) return undefined;

	const remaining = unalignedMembers(
		kept,
		tokens.slice(0, -1),
		normalized,
		judged.readings,
	);
	if (remaining.length === 0) return undefined;

	const compatible = remaining.some((member) => {
		const word =
			fixedSpelling(member, judged.readings) ?? spellingOf(member);
		return verbTokenCompatible(word, lastToken, sepPrefix);
	});
	if (compatible) return undefined;

	// Never false-positive when an unaligned member is a Typo or an unfixed Shorthand.
	if (
		remaining.some((member) => {
			const orth = judged.orthographies[member.position];
			if (orth === "Typo") return true;
			return (
				orth === "Shorthand" &&
				fixedSpelling(member, judged.readings) === undefined
			);
		})
	)
		return undefined;

	const attestedWords = remaining.map((m) => m.text).join(", ");
	return new InvalidModelOutput({
		stage: "canonical",
		message: `German ${target.route.family}/VERB Canonical Form «${canonicalForm}» swapped attested head [${attestedWords}] to unrelated verb «${lastToken}»`,
	});
}
