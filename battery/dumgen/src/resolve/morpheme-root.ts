/**
 * On-demand Tier B open-class Root explanation (`operations.resolve.morphemeRoot`,
 * ADR 0051, ADR 0059): triggered explicitly by the Root Hub's `Explain root`
 * CTA. Produces a validated `Morpheme/Root` Lemma, Emoji Description, learner
 * definition, and EN/RU glosses in 1 Luna call (+ 1 fast `jev` Reuse-vs-New
 * check if stored Root Readings already exist).
 */
import { isRecord } from "common-utils";
import { parseUnit } from "dumling";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import type { CallLog } from "../call.js";
import { InvalidModelOutput, type ProviderFailure } from "../errors.js";
import { type Jev, stageAsk } from "../jev-call.js";
import { askLuna, type Luna } from "../luna-call.js";
import { choice, choiceOf } from "../segment/ask.js";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";
import { parsedDescription } from "./reading-helpers.js";
import type {
	MorphemeRootResolution,
	ResolveMorphemeRootInput,
} from "./types.js";

const STAGE_WRITE = "morphemeRoot";
const STAGE_PICK = "morphemeRootReading";

const morphemeRootPrompt = `You are a historical & pedagogical linguist explaining a lexical root morpheme to a language learner.
Return JSON with:
- "resolvable": boolean (false ONLY if the string is clearly garbled/not a linguistic root)
- "reason": short explanation when resolvable is false (optional)
- "emojiDescription": 1 to 3 concrete emoji evoking the root's core conceptual image (no letters or punctuation)
- "definition": 1–2 concise sentences explaining the root's core meaning and how it unifies its word family (mentioning cognate/bound status when relevant, e.g. bound root -gess- in vergessen from older 'get/hold').
- "en": 1 to 3 concise English core glosses of the root (e.g. ["stretch", "span", "pull taut"])
- "ru": 1 to 3 concise Russian core glosses of the root (e.g. ["натягивать", "охватывать"]).

Keep explanations crisp, learner-friendly, and grounded in the supplied example words.`;

const morphemeRootSchema = {
	type: "object",
	properties: {
		resolvable: { type: "boolean" },
		reason: { type: "string" },
		emojiDescription: { type: "string" },
		definition: { type: "string" },
		en: { type: "array", items: { type: "string" } },
		ru: { type: "array", items: { type: "string" } },
	},
	required: ["resolvable"],
} as const;

function cleanStringList(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return [
		...new Set(
			value
				.filter((item): item is string => typeof item === "string")
				.map((item) => item.trim())
				.filter((item) => item.length > 0),
		),
	].slice(0, 4);
}

type ParsedRootDraft<L extends SegmentLanguage> =
	| { readonly resolvable: false; readonly reason: string }
	| {
			readonly resolvable: true;
			readonly lemma: Dumling.Lemma<L, "Morpheme", "Root">;
			readonly emojiDescription: string;
			readonly definition: string;
			readonly translations: {
				readonly en: readonly string[];
				readonly ru: readonly string[];
			};
	  };

function parseRootDraft<L extends SegmentLanguage>(
	input: ResolveMorphemeRootInput<L>,
	output: unknown,
): ParsedRootDraft<L> | InvalidModelOutput {
	if (!isRecord(output) || typeof output.resolvable !== "boolean") {
		return new InvalidModelOutput({
			stage: STAGE_WRITE,
			message: "Luna answered no morphemeRoot object",
		});
	}
	if (!output.resolvable) {
		const reason =
			typeof output.reason === "string" && output.reason.trim().length > 0
				? output.reason.trim()
				: `Could not explain root "${input.canonicalForm}".`;
		return { resolvable: false, reason };
	}
	const parsedLemma = parseUnit({
		unitKind: "Lemma",
		language: input.language,
		family: "Morpheme",
		kind: "Root",
		canonicalForm: input.canonicalForm.trim(),
		coreFeatures: {},
	});
	if (!parsedLemma.success || parsedLemma.chain.unitKind !== "Lemma") {
		return new InvalidModelOutput({
			stage: STAGE_WRITE,
			message: `Dumling rejected Morpheme/Root Lemma for ${input.canonicalForm}: ${parsedLemma.success ? "not a Lemma" : parsedLemma.error.message.slice(0, 180)}`,
		});
	}
	const lemma = parsedLemma.chain.value as Dumling.Lemma<
		L,
		"Morpheme",
		"Root"
	>;
	const emoji = parsedDescription(lemma, output.emojiDescription);
	if (!emoji) {
		return new InvalidModelOutput({
			stage: STAGE_WRITE,
			message: `Invalid emojiDescription from morphemeRoot: ${JSON.stringify(output.emojiDescription)}`,
		});
	}
	const definition =
		typeof output.definition === "string" ? output.definition.trim() : "";
	const en = cleanStringList(output.en);
	const ru = cleanStringList(output.ru);
	if (definition.length === 0 || (en.length === 0 && ru.length === 0)) {
		return new InvalidModelOutput({
			stage: STAGE_WRITE,
			message: "morphemeRoot returned empty definition or glosses",
		});
	}
	return {
		resolvable: true,
		lemma,
		emojiDescription: emoji,
		definition,
		translations: {
			en: en.length > 0 ? en : ru,
			ru: ru.length > 0 ? ru : en,
		},
	};
}

const matchStoredRootReading = <L extends SegmentLanguage>(
	language: L,
	draft: {
		readonly lemma: Dumling.Lemma<L, "Morpheme", "Root">;
		readonly emojiDescription: string;
		readonly definition: string;
		readonly translations: {
			readonly en: readonly string[];
			readonly ru: readonly string[];
		};
	},
	storedReadings: readonly {
		readonly emojiDescription: string;
		readonly gloss?: string;
	}[],
): Effect.Effect<
	string | null,
	ProviderFailure | InvalidModelOutput,
	Jev | CallLog
> =>
	Effect.gen(function* () {
		const exactEmoji = storedReadings.find(
			(r) =>
				parsedDescription(draft.lemma, r.emojiDescription) ===
				draft.emojiDescription,
		);
		if (exactEmoji) return exactEmoji.emojiDescription;

		const ask = yield* stageAsk;
		const criteria: Record<string, string> = {
			New: `Distinct homonymous root sense (${draft.emojiDescription} — ${draft.translations.en.join(", ")})`,
		};
		for (const [idx, r] of storedReadings.entries()) {
			criteria[`r${idx}`] = r.gloss
				? `${r.emojiDescription} — ${r.gloss}`
				: r.emojiDescription;
		}
		const answers = yield* ask({
			stage: STAGE_PICK,
			state: {
				language,
				root: draft.lemma.canonicalForm,
				proposed: `${draft.emojiDescription} — ${draft.definition}`,
			},
			questions: {
				match: choice(
					`Does this root explanation for "${draft.lemma.canonicalForm}" match an existing stored Root Reading or represent a distinct homonymous root?`,
					criteria,
				),
			},
		});
		const picked = choiceOf(answers, "match");
		if (picked.choice === "New" || picked.confidence < 0.55) return null;
		const idx = Number(picked.choice.slice(1));
		return storedReadings[idx]?.emojiDescription ?? null;
	});

export const resolveMorphemeRoot = <
	L extends SegmentLanguage = SegmentLanguage,
>(
	input: ResolveMorphemeRootInput<L>,
): Effect.Effect<
	MorphemeRootResolution<L>,
	ProviderFailure | InvalidModelOutput,
	Jev | Luna | CallLog
> =>
	Effect.gen(function* () {
		const draft = yield* askLuna(
			STAGE_WRITE,
			{
				systemPrompt: morphemeRootPrompt,
				input: {
					language: input.language,
					root: input.canonicalForm,
					...(input.exampleWords && input.exampleWords.length > 0
						? { exampleWords: input.exampleWords.slice(0, 12) }
						: {}),
				},
				maxOutputTokens: 360,
				outputFormat: "json",
				outputSchema: morphemeRootSchema,
			},
			(output) => parseRootDraft(input, output),
		);

		if (!draft.resolvable) {
			return { _tag: "Unresolved", reason: draft.reason };
		}

		const storedReadings = input.existingReadings ?? [];
		if (storedReadings.length > 0) {
			const reusedEmoji = yield* matchStoredRootReading(
				input.language,
				draft,
				storedReadings,
			);
			if (reusedEmoji !== null) {
				return {
					_tag: "Reuse",
					lemma: draft.lemma,
					emojiDescription: reusedEmoji,
				};
			}
		}

		return {
			_tag: "New",
			lemma: draft.lemma,
			emojiDescription: draft.emojiDescription,
			definition: draft.definition,
			translations: draft.translations,
		};
	});
