/**
 * German Reading resolution wiring: German target-in-sentence marking
 * (spelling out partial preposition-article fusions via `germanFusionTable`),
 * German judge/generation/draft prompts, and German's 🪞 lexical-reflexive
 * policy (ADR 0052, de/ADR-0009).
 */
import { reflexiveMarker } from "dumcorpus/inventories";
import type { ReadingLanguageConfig } from "../../language-module.js";
import type { LunaDraft } from "../../luna.js";
import { germanFusionTable } from "../../segment/de/fusion-entries.js";
import { fusedPieceAt } from "../../segment/fusion-table.js";
import type { Segment } from "../../segment/segmented-sentence.js";
import {
	emojiDescriptionRequestFor,
	emojiDescriptionSchemaFor,
	holdsReflexive,
	type MarkTargetSegment,
	markTargetSegments,
} from "../reading-helpers.js";
import {
	generation,
	judgePolicy,
	judgeQuestion,
	readingDemonstrations,
} from "./reading-prompts.js";

/**
 * The word a Segment stands for when it is a piece of a German table fusion
 * the unit holds only part of, in the casing its letters show: `a` of `am`
 * is `an`, `A` of `Am` is `An`. Undefined for any other Segment.
 */
function spelledOutGermanPiece(
	segments: readonly Segment[],
	marked: ReadonlySet<number>,
	index: number,
): string | undefined {
	const piece = fusedPieceAt(germanFusionTable, segments, index);
	if (!piece || piece.role === undefined) return undefined;
	const start = index - piece.component;
	let held = 0;
	for (let position = 0; position < piece.pieces.length; position++)
		if (marked.has(start + position)) held++;
	if (held === 0 || held === piece.pieces.length) return undefined;
	const surfaces = piece.pieces[piece.component]?.surfaces ?? [];
	const [surface] = surfaces;
	const span = segments[index]?.text ?? "";
	if (surface === undefined || surfaces.length !== 1) return undefined;
	const capital = span !== span.toLocaleLowerCase("de");
	return capital
		? surface.charAt(0).toLocaleUpperCase("de") + surface.slice(1)
		: surface;
}

/**
 * Marks a German unit in its Sentence with `<TARGET>…</TARGET>`. A
 * preposition-article fusion the unit holds only part of is written out as
 * its words (`<TARGET>an</TARGET> dem Feuer` for `a` of `am Feuer`);
 * frozen Segments without kinds are marked as written.
 */
export function markGermanTarget(
	segments: readonly MarkTargetSegment[],
	unitSegments: readonly number[],
): string {
	const kinded = segments.flatMap(({ kind, text }) =>
		kind === undefined ? [] : [{ kind, text }],
	);
	if (kinded.length !== segments.length)
		return markTargetSegments(segments, unitSegments);
	return markTargetSegments(
		segments,
		unitSegments,
		(_, marked, index) => spelledOutGermanPiece(kinded, marked, index),
		{ separateAdjacentOverrides: true },
	);
}

/** The German judge's policy block, the same for every click. */
const germanPolicyBlock = {
	task: judgePolicy.task,
	meaning: judgePolicy.meaning,
	label: judgePolicy.label,
	distinct: judgePolicy.distinct,
	noMatch: judgePolicy.noMatch,
	copula: judgePolicy.copula,
	multiword: judgePolicy.multiword,
};

/** Luna's German system prompt, the same for every click so the provider can cache it. */
export const germanGenerationPrompt = [
	generation.task,
	generation.meaning,
	generation.distinct,
	generation.copula,
	generation.polarity,
	generation.modal,
	generation.existential,
	generation.multiword,
	generation.json,
	generation.examples,
	...readingDemonstrations.map(({ text }) => text),
].join("\n");

/**
 * What Luna's German Canonical Form call adds to its system prompt to draft
 * the Emoji Description before the headword (ADR 0031).
 */
export const germanDraftPrompt = [
	generation.draft,
	generation.draftScope,
	generation.meaning,
	generation.distinct,
	generation.copula,
	generation.polarity,
	generation.modal,
	generation.existential,
	generation.multiword,
	generation.draftJson,
	generation.examples,
	...readingDemonstrations.map(({ text }) => text),
].join("\n");

/** The German Emoji Description JSON string schema. */
export const germanEmojiDescriptionSchema = emojiDescriptionSchemaFor(
	generation.schema,
);

/** The German Emoji Description Luna draft request. */
export function germanEmojiDescriptionRequest(input: {
	readonly markedSentence: string;
	readonly lemma: string;
}): LunaDraft {
	return emojiDescriptionRequestFor(
		germanGenerationPrompt,
		generation.schema,
		input,
	);
}

/** German Reading configuration plugged into `LanguageModule.reading`. */
export const germanReadingConfig: ReadingLanguageConfig<"de"> = {
	judgePolicy: germanPolicyBlock,
	judgeQuestion,
	generationPrompt: germanGenerationPrompt,
	emojiDescriptionSchemaDescription: generation.schema,
	reflexivePolicy: {
		marker: reflexiveMarker,
		holdsReflexive,
	},
};
