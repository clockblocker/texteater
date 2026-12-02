/**
 * Language-neutral helpers for `resolve.reading`: marking target runs in
 * a Sentence, checking whether a route drafts Emoji Descriptions, building
 * Luna's Emoji Description schema/request, parsing Emoji Descriptions with
 * Dumling, and optional lexical-reflexive marker helpers (ADR 0052).
 */
import { closedRoute, reflexiveMarker } from "dumcorpus/inventories";
import { parseUnit } from "dumling";
import type * as Dumling from "dumling/types";
import type { LunaDraft } from "../luna.js";
import type {
	Route,
	Segment,
	SegmentLanguage,
} from "../segment/segmented-sentence.js";

/** One Segment as sentence marking reads it (with optional kind for frozen sets). */
export type MarkTargetSegment = {
	readonly kind?: Segment["kind"];
	readonly text: string;
};

/**
 * Marks each contiguous run of `unitSegments` in `segments` with
 * `<TARGET>…</TARGET>`. An optional `wordOverride` callback lets a
 * language spell out partial multi-segment words (for example, German
 * preposition-article fusions) without coupling this helper to any
 * fusion-table shape. When `options.separateAdjacentOverrides` is `true`,
 * two adjacent non-undefined overrides are separated by a single space.
 */
export function markTargetSegments(
	segments: readonly MarkTargetSegment[],
	unitSegments: readonly number[],
	wordOverride?: (
		segments: readonly MarkTargetSegment[],
		marked: ReadonlySet<number>,
		index: number,
	) => string | undefined,
	options: { readonly separateAdjacentOverrides?: boolean } = {},
): string {
	const marked = new Set(unitSegments);
	const words = wordOverride
		? segments.map((_, index) => wordOverride(segments, marked, index))
		: undefined;
	const separate = options.separateAdjacentOverrides === true;
	return segments
		.map(({ text }, index) => {
			const word = words?.[index];
			const space =
				separate &&
				word !== undefined &&
				words?.[index - 1] !== undefined
					? " "
					: "";
			const shown = word ?? text;
			if (!marked.has(index)) return `${space}${shown}`;
			const opens = marked.has(index - 1) ? "" : "<TARGET>";
			const closes = marked.has(index + 1) ? "" : "</TARGET>";
			return `${space}${opens}${shown}${closes}`;
		})
		.join("");
}

/**
 * Whether `resolve.reading` may ask Luna for a unit's Emoji Description,
 * so its Canonical Form call drafts one: an Open Route, but not Foreign
 * material, whose one Reading has none (ADR 0045).
 */
export function draftsEmojiDescription(route: Route): boolean {
	return !closedRoute(route) && route.family !== "Foreign";
}

/**
 * The string schema Luna answers under, parameterized by the language's
 * schema description. Strict mode stays off, E10's arm RS (#526, ruled
 * 2026-10-03), so the provider enforces none of it: the schema states the
 * constraint, and Dumling's emoji-grapheme parse enforces it.
 */
export function emojiDescriptionSchemaFor(description: string) {
	return {
		type: "string",
		minLength: 1,
		description,
	} as const;
}

/** The stage of Luna's Emoji Description call, as its trace and a host's stored answers name it. */
export const emojiDescriptionStage = "emojiDescription";

/**
 * The most tokens the Emoji Description call may write: at most 25 over
 * 9,113 cached answers, and four emoji in ZWJ sequences stay well under.
 */
const emojiDescriptionOutputLimit = 128;

/**
 * The Emoji Description request Luna gets, without its configuration, for
 * a language's generation prompt and schema description.
 */
export function emojiDescriptionRequestFor(
	systemPrompt: string,
	schemaDescription: string,
	input: {
		readonly markedSentence: string;
		readonly lemma: string;
	},
): LunaDraft {
	return {
		systemPrompt,
		input,
		maxOutputTokens: emojiDescriptionOutputLimit,
		outputFormat: "json",
		outputSchema: emojiDescriptionSchemaFor(schemaDescription),
	};
}

/** An Emoji Description as Dumling parses it, or undefined when it is none. */
export function parsedDescription<L extends SegmentLanguage = SegmentLanguage>(
	lemma: Dumling.Lemma<L>,
	value: unknown,
): string | undefined {
	if (typeof value !== "string") return undefined;
	const parsed = parseUnit({
		unitKind: "Reading",
		lemma,
		emojiDescription: value.trim(),
	});
	if (!parsed.success || parsed.chain.unitKind !== "Reading")
		return undefined;
	const reading = parsed.chain.value;
	return "emojiDescription" in reading ? reading.emojiDescription : undefined;
}

/**
 * Whether an Attestation's members hold a lexical reflexive: its valency
 * evidence names a Reflexive (ADR 0052). Union-safe across languages whose
 * Attestation routes have optional or non-reflexive `valencyEvidence`.
 */
export const holdsReflexive = <L extends SegmentLanguage = SegmentLanguage>(
	attestation: Dumling.Attestation<L>,
): boolean => {
	if (
		!("valencyEvidence" in attestation) ||
		!Array.isArray(attestation.valencyEvidence)
	)
		return false;
	for (const entry of attestation.valencyEvidence) {
		const kind: string = entry.complement.kind;
		if (kind === "Reflexive") return true;
	}
	return false;
};

/**
 * A description with the reflexive marker grammar gives it (ADR 0052):
 * before it when the click holds a lexical reflexive, never otherwise,
 * whatever the model wrote.
 */
export function withReflexiveMarker(
	description: string,
	reflexive: boolean,
	marker: string = reflexiveMarker,
): string {
	const trimmed = description.trim();
	const bare = trimmed.startsWith(marker)
		? trimmed.slice(marker.length)
		: trimmed;
	return reflexive ? `${marker}${bare}` : bare;
}
