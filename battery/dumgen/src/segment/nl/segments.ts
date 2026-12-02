/**
 * The Dutch Segment stage (nl/ADR-0010): stitches whitespace and cuts a Dutch
 * Sentence into Segments while preserving Dutch apostrophe plurals (`auto's`),
 * standalone clitics (`'t`, `'n`, `'m`, `'r`, `d'r`, `'k`, `'ns`, `m'n`,
 * `z'n`), frozen `'s` (`'s morgens`), abbreviations (`bijv.`, `d.w.z.`), and
 * splitting multi-word Dutch fusions (`zo'n` → `zo` + `'n`, `da's` → `da` +
 * `'s`) and enclitic `-ie` (`gaat-ie` → `gaat` + `-ie`).
 */
import {
	dutchAbbreviations,
	dutchClitics,
	dutchFusions,
} from "dumcorpus/inventories";
import { foldCase } from "dumling";
import * as Effect from "effect/Effect";
import type { SentenceSegmentation } from "../../language-module.js";
import { type Ask, type AskFailure, choice, choiceOf } from "../ask.js";
import type { Segment } from "../segmented-sentence.js";
import { stitchedText } from "../stitched-text.js";
import { normalizeDutchApostrophe } from "./normalize.js";

const abbreviationKeys = Object.keys(dutchAbbreviations).sort(
	(a, b) => b.length - a.length,
);

/** Leading apostrophe clitic (`'t`, `'n`, `'m`, `'r`, `'k`, `'ns`, `'s`). */
const leadingCliticPattern = /^['’‘´`](?:ns|[tnmrks])(?![\p{L}\p{M}\p{N}])/iu;
const wordPattern =
	/^[\p{L}\p{M}\p{N}]+(?:[-‐‑'’‘´`][\p{L}\p{M}\p{N}]+)*[-‐‑]?/u;
const numberPattern = /^\p{N}+(?:[,.]\p{N}+)+/u;
const conventionalMarks = /^(?:\.{3}|\?!)/u;
const mathOrCurrency = /^([\p{Sm}\p{Sc}])\1*/u;
const standaloneSign = /^([%‰‱§&@#°†‡*※٪﹪％¶⁂])\1*(?=\s|$|\p{P}|\p{S})/u;
const graphemes = new Intl.Segmenter("und", { granularity: "grapheme" });

/** Unambiguous Dutch contractions that always split when encountered (`zo'n`). */
const alwaysSplitFusions = new Set(["zo'n"]);

/** Finite verb stems that commonly host enclitic `-ie` (`gaat-ie`, `heeft-ie`). */
const encliticIePattern = /^([\p{L}\p{M}]{2,})(-ie)$/iu;

function matchAbbreviation(rest: string): string | undefined {
	const lower = foldCase(rest, "nl");
	for (const key of abbreviationKeys) {
		if (!lower.startsWith(key)) continue;
		const after = rest[key.length];
		if (after === undefined || !/[\p{L}\p{M}\p{N}]/u.test(after)) {
			return rest.slice(0, key.length);
		}
	}
	return undefined;
}

function splitFusionWord(raw: string): readonly Segment[] | undefined {
	const key = foldCase(normalizeDutchApostrophe(raw), "nl");
	const entry = dutchFusions[key];
	if (!entry) return undefined;
	const pieces: Segment[] = [];
	let offset = 0;
	for (const component of entry.components) {
		const slice = raw.slice(offset, offset + component.span.length);
		offset += component.span.length;
		pieces.push({
			kind: "ResolvableText",
			text: slice,
			surface: component.surface,
		});
	}
	if (offset !== raw.length) return undefined;
	return pieces;
}

function singleCliticSegment(raw: string): Segment {
	const key = foldCase(normalizeDutchApostrophe(raw), "nl");
	const expansions = dutchClitics[key];
	// Leave `'s` without a single surface so `'s morgens` stays a frozen `'s` token.
	if (expansions && expansions.length === 1 && key !== "'s") {
		return {
			kind: "ResolvableText",
			text: raw,
			surface: expansions[0],
		};
	}
	return { kind: "ResolvableText", text: raw };
}

type AmbiguousRun = {
	readonly index: number;
	readonly raw: string;
	readonly split: readonly Segment[];
	readonly description: string;
};

function pushWordToken(
	raw: string,
	segments: Segment[],
	ambiguous: AmbiguousRun[],
): void {
	const key = foldCase(normalizeDutchApostrophe(raw), "nl");
	const fused = splitFusionWord(raw);
	if (fused) {
		if (alwaysSplitFusions.has(key)) {
			segments.push(...fused);
			return;
		}
		ambiguous.push({
			index: segments.length,
			raw,
			split: fused,
			description: dutchFusions[key]?.explanation ?? raw,
		});
		segments.push({ kind: "ResolvableText", text: raw });
		return;
	}
	const ieMatch = encliticIePattern.exec(raw);
	if (ieMatch?.[1] && ieMatch[2]) {
		segments.push(
			{ kind: "ResolvableText", text: ieMatch[1] },
			{ kind: "ResolvableText", text: ieMatch[2], surface: "ie" },
		);
		return;
	}
	segments.push(singleCliticSegment(raw));
}

function scanNextToken(
	rest: string,
	segments: Segment[],
	ambiguous: AmbiguousRun[],
): number {
	const ws = /^\s+/u.exec(rest);
	if (ws) {
		segments.push({ kind: "Whitespace", text: ws[0] });
		return ws[0].length;
	}
	const abbr = matchAbbreviation(rest);
	if (abbr) {
		segments.push({ kind: "ResolvableText", text: abbr });
		return abbr.length;
	}
	const leadClitic = leadingCliticPattern.exec(rest);
	if (leadClitic) {
		segments.push(singleCliticSegment(leadClitic[0]));
		return leadClitic[0].length;
	}
	const num = numberPattern.exec(rest);
	if (num) {
		segments.push({ kind: "ResolvableText", text: num[0] });
		return num[0].length;
	}
	const wordMatch = wordPattern.exec(rest);
	if (wordMatch) {
		pushWordToken(wordMatch[0], segments, ambiguous);
		return wordMatch[0].length;
	}
	const conv = conventionalMarks.exec(rest);
	if (conv) {
		segments.push({ kind: "Punctuation", text: conv[0] });
		return conv[0].length;
	}
	const sym = mathOrCurrency.exec(rest) ?? standaloneSign.exec(rest);
	if (sym) {
		segments.push({ kind: "ResolvableText", text: sym[0] });
		return sym[0].length;
	}
	const first = graphemes.segment(rest)[Symbol.iterator]().next().value;
	const token = first?.segment ?? rest[0] ?? "";
	segments.push({
		kind: /[\p{P}\p{S}]/u.test(token) ? "Punctuation" : "OpaqueText",
		text: token,
	});
	return token.length;
}

function scanDutch(text: string): {
	readonly segments: Segment[];
	readonly ambiguous: AmbiguousRun[];
} {
	const segments: Segment[] = [];
	const ambiguous: AmbiguousRun[] = [];
	let pos = 0;
	while (pos < text.length) {
		pos += scanNextToken(text.slice(pos), segments, ambiguous);
	}
	return { segments, ambiguous };
}

/** Deterministic Dutch segments (used as fallback when the Segment stage fails). */
export function writtenDutchSegments(sentence: string): SentenceSegmentation {
	const text = stitchedText(sentence);
	const { segments } = scanDutch(text);
	return { text, segments, unresolved: [] };
}

/** Dutch Segment stage: cuts a Sentence into Segments, asking jev only for ambiguous fusions (`da's`, `wat's`, etc.). */
export const segmentDutchSentence = (
	sentence: string,
	ask: Ask,
): Effect.Effect<SentenceSegmentation, AskFailure> =>
	Effect.gen(function* () {
		const text = stitchedText(sentence);
		const { segments, ambiguous } = scanDutch(text);
		if (ambiguous.length === 0) {
			return { text, segments, unresolved: [] };
		}
		const questions = Object.fromEntries(
			ambiguous.map((run, idx) => [
				`fusion-${idx}`,
				choice(
					`In Dutch sentence ${JSON.stringify(text)}, is ${JSON.stringify(run.raw)} a Dutch multi-word contraction (${run.description}) that should split into ${run.split.map((s) => s.text).join(" + ")}, or a single unsplit word?`,
					{
						Split: `Dutch contraction (${run.description})`,
						Whole: "Single unsplit word or foreign token",
					},
				),
			]),
		);
		const answers = yield* ask({
			stage: "nl-segments",
			state: { sentence: text },
			questions,
		});
		const splitAt = new Map<number, readonly Segment[]>();
		for (const [idx, run] of ambiguous.entries()) {
			const ans = choiceOf(answers, `fusion-${idx}`);
			if (ans.choice === "Split" && ans.confidence >= 0.6) {
				splitAt.set(run.index, run.split);
			}
		}
		const finalSegments = segments.flatMap((segment, index) => {
			const replacement = splitAt.get(index);
			return replacement ? [...replacement] : [segment];
		});
		return { text, segments: finalSegments, unresolved: [] };
	});
