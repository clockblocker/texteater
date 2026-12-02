/**
 * Dutch Breakdown segmenters (`segment.inConstituents` and `segment.inMorphemes`,
 * nl/ADR-0004, nl/ADR-0006, ADR 0050, ADR 0051):
 * - Constituents: splits transparent single-word Dutch separable verbs,
 *   diminutives (all allomorphs `-je`/`-tje`/`-etje`/`-pje`/`-kje` linking to
 *   the single Suffix Lemma `"-je"`), prefixed verbs, and derivational nouns/adjs.
 * - Morphemes: strips leading separable/inseparable prefixes, splits monosyllabic
 *   `-n` verbs (`zien` → `zie` + `-n`, `doen` → `doe` + `-n`) and regular `-en`
 *   infinitives, diminutive suffixes (`-je`), and zero ending `∅`.
 */
import {
	dutchInseparablePrefixes,
	dutchMorphemePolicy,
	dutchSeparableParticles,
} from "dumcorpus/inventories";
import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { type Ask, type AskFailure, choice, choiceOf } from "../ask.js";
import {
	type BreakdownInput,
	breakdownState,
	type Constituents,
	isSingleWordLexeme,
	type ProducedPiece,
} from "../breakdown-pieces.js";

const diminutiveAllomorphs = ["etje", "tje", "pje", "kje", "je"] as const;
const derivationalSuffixes = [
	"heid",
	"schap",
	"lijk",
	"baar",
	"loos",
	"zaam",
	"nis",
	"ster",
	"ig",
] as const;

/** Monosyllabic Dutch verbs whose infinitive ending is `-n` rather than `-en` (nl/ADR-0006). */
const dutchNEndingVerbs = new Set(["zien", "doen", "gaan", "staan", "slaan"]);

const morphemeShadow = (
	kind: Dumling.Kind<"nl", "Morpheme">,
	canonicalForm: string,
): Dumrel.UnitShadow => ({
	language: "nl",
	family: "Morpheme",
	kind,
	canonicalForm,
});

const lexemeShadow = (
	kind: Dumling.Kind<"nl", "Lexeme">,
	canonicalForm: string,
): Dumrel.UnitShadow => ({
	language: "nl",
	family: "Lexeme",
	kind,
	canonicalForm,
});

function splitSeparableVerb(
	lemma: Dumling.Lemma,
	form: string,
	lower: string,
): readonly ProducedPiece[] | undefined {
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	if (lemma.kind !== "VERB" || typeof core.hasSepPrefix !== "string")
		return undefined;
	const prefix = foldCase(core.hasSepPrefix, "nl");
	if (!lower.startsWith(prefix) || lower.length <= prefix.length + 2)
		return undefined;
	const headLetters = form.slice(0, prefix.length);
	const restLetters = form.slice(prefix.length);
	return [
		{
			letters: headLetters,
			target: dutchSeparableParticles.has(prefix)
				? morphemeShadow("Prefix", `${prefix}-`)
				: lexemeShadow("NOUN", prefix),
		},
		{ letters: restLetters, target: lexemeShadow("VERB", restLetters) },
	];
}

function splitDiminutiveNoun(
	lemma: Dumling.Lemma,
	form: string,
	lower: string,
): readonly ProducedPiece[] | undefined {
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	if (lemma.kind !== "NOUN" || core.gender !== "Neut") return undefined;
	for (const allomorph of diminutiveAllomorphs) {
		if (lower.endsWith(allomorph) && lower.length > allomorph.length + 2) {
			const stem = form.slice(0, -allomorph.length);
			return [
				{ letters: stem, target: lexemeShadow("NOUN", stem) },
				{
					letters: form.slice(-allomorph.length),
					// All Dutch diminutive allomorphs link to the single Suffix Lemma `-je` (nl/ADR-0004).
					target: morphemeShadow("Suffix", "-je"),
				},
			];
		}
	}
	return undefined;
}

function splitInseparableVerb(
	lemma: Dumling.Lemma,
	form: string,
	lower: string,
): readonly ProducedPiece[] | undefined {
	if (lemma.kind !== "VERB") return undefined;
	for (const prefix of dutchInseparablePrefixes) {
		if (!lower.startsWith(prefix) || lower.length <= prefix.length + 3)
			continue;
		const rest = form.slice(prefix.length);
		if (/[aeiouy]/u.test(rest.slice(0, -2))) {
			return [
				{
					letters: form.slice(0, prefix.length),
					target: morphemeShadow("Prefix", `${prefix}-`),
				},
				{ letters: rest, target: lexemeShadow("VERB", rest) },
			];
		}
	}
	return undefined;
}

function splitDerivationalSuffix(
	form: string,
	lower: string,
): readonly ProducedPiece[] | undefined {
	for (const suffix of derivationalSuffixes) {
		if (!lower.endsWith(suffix) || lower.length <= suffix.length + 3)
			continue;
		const stem = form.slice(0, -suffix.length);
		const baseKind: Dumling.Kind<"nl", "Lexeme"> =
			suffix === "heid" ? "ADJ" : "NOUN";
		return [
			{ letters: stem, target: lexemeShadow(baseKind, stem) },
			{
				letters: form.slice(-suffix.length),
				target: morphemeShadow("Suffix", `-${suffix}`),
			},
		];
	}
	return undefined;
}

/** Proposes a one-step Dutch Constituent split for a transparent derived or separable word. */
function candidateWordSplit(
	lemma: Dumling.Lemma,
): readonly ProducedPiece[] | undefined {
	const form = lemma.canonicalForm;
	const lower = foldCase(form, "nl");
	return (
		splitSeparableVerb(lemma, form, lower) ??
		splitDiminutiveNoun(lemma, form, lower) ??
		splitInseparableVerb(lemma, form, lower) ??
		splitDerivationalSuffix(form, lower)
	);
}

/** Body of `segment.inConstituents` for Dutch. */
export const dutchConstituents = (
	input: BreakdownInput,
	ask: Ask,
): Effect.Effect<Constituents, AskFailure> =>
	Effect.gen(function* () {
		const { lemma } = input.reading;
		if (!isSingleWordLexeme(lemma)) return { kind: "NoConstituents" };
		const proposed = candidateWordSplit(lemma);
		if (!proposed) return { kind: "NoConstituents" };
		const splitDesc = proposed.map((p) => p.letters).join(" + ");
		const answers = yield* ask({
			stage: "nl-constituents",
			state: breakdownState(input, "word"),
			questions: {
				split: choice(
					`In Dutch, is ${JSON.stringify(lemma.canonicalForm)} transparently formed as ${JSON.stringify(splitDesc)}, or is it a single unanalyzable root word?`,
					{
						Split: `Yes, transparently formed as ${splitDesc}`,
						Bottom: "No, it is a single root word (no one-step split)",
					},
				),
			},
		});
		const ans = choiceOf(answers, "split");
		return ans.choice === "Split" && ans.confidence >= 0.65
			? { kind: "Constituents", pieces: proposed }
			: { kind: "NoConstituents" };
	});

function stripLeadingPrefix(
	lemma: Dumling.Lemma,
	form: string,
	lower: string,
): { readonly piece?: ProducedPiece; readonly cursor: number } {
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	if (lemma.kind === "VERB" && typeof core.hasSepPrefix === "string") {
		const sep = foldCase(core.hasSepPrefix, "nl");
		if (lower.startsWith(sep) && lower.length > sep.length + 2) {
			return {
				piece: {
					letters: form.slice(0, sep.length),
					target: morphemeShadow("Prefix", `${sep}-`),
				},
				cursor: sep.length,
			};
		}
	}
	if (lemma.kind === "VERB") {
		for (const prefix of dutchInseparablePrefixes) {
			if (lower.startsWith(prefix) && lower.length > prefix.length + 3) {
				const rem = lower.slice(prefix.length);
				if (/[aeiouy]/u.test(rem.slice(0, -2))) {
					return {
						piece: {
							letters: form.slice(0, prefix.length),
							target: morphemeShadow("Prefix", `${prefix}-`),
						},
						cursor: prefix.length,
					};
				}
			}
		}
	}
	return { cursor: 0 };
}

function stripVerbEnding(
	form: string,
	lower: string,
	cursor: number,
	end: number,
): { readonly piece?: ProducedPiece; readonly end: number } {
	const rem = lower.slice(cursor, end);
	if (dutchNEndingVerbs.has(rem)) {
		return {
			piece: {
				letters: form.slice(end - 1, end),
				target: morphemeShadow("Ending", "-en"),
			},
			end: end - 1,
		};
	}
	for (const [
		endingLetters,
		canonicalEnding,
	] of dutchMorphemePolicy.endings) {
		if (
			rem.endsWith(endingLetters) &&
			end - cursor > endingLetters.length + 1
		) {
			return {
				piece: {
					letters: form.slice(end - endingLetters.length, end),
					target: morphemeShadow("Ending", canonicalEnding),
				},
				end: end - endingLetters.length,
			};
		}
	}
	return { end };
}

/** Body of `segment.inMorphemes` for a single-word Dutch Lexeme (nl/ADR-0006). */
export const dutchMorphemes = (
	input: BreakdownInput,
	_ask: Ask,
): Effect.Effect<readonly ProducedPiece[], AskFailure> => {
	const { lemma } = input.reading;
	const form = lemma.canonicalForm;
	const lower = foldCase(form, "nl");
	const pieces: ProducedPiece[] = [];
	const lead = stripLeadingPrefix(lemma, form, lower);
	if (lead.piece) pieces.push(lead.piece);
	const cursor = lead.cursor;
	let end = form.length;

	let trailingEnding: ProducedPiece | undefined;
	if (lemma.kind === "VERB") {
		const stripped = stripVerbEnding(form, lower, cursor, end);
		trailingEnding = stripped.piece;
		end = stripped.end;
	}

	let trailingSuffix: ProducedPiece | undefined;
	if (lemma.kind === "NOUN") {
		const rem = lower.slice(cursor, end);
		for (const allomorph of diminutiveAllomorphs) {
			if (rem.endsWith(allomorph) && rem.length > allomorph.length + 2) {
				trailingSuffix = {
					letters: form.slice(end - allomorph.length, end),
					target: morphemeShadow("Suffix", "-je"),
				};
				end -= allomorph.length;
				break;
			}
		}
	}

	if (end > cursor) {
		const rootLetters = form.slice(cursor, end);
		pieces.push({
			letters: rootLetters,
			target: morphemeShadow("Root", foldCase(rootLetters, "nl")),
		});
	}
	if (trailingSuffix) pieces.push(trailingSuffix);
	if (trailingEnding) pieces.push(trailingEnding);
	else if (dutchMorphemePolicy.zeroEndingKinds.has(lemma.kind)) {
		pieces.push({ letters: "", target: morphemeShadow("Ending", "∅") });
	}
	return Effect.succeed(pieces);
};
