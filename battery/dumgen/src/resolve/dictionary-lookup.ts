/**
 * On-demand Citation-mode dictionary lookup (`operations.resolve.dictionaryLookup`,
 * ADR 0050, ADR 0059): turns an unmet Tier C Lexeme/Locution/Saying Unit Shadow
 * into a validated Dumling Lemma + Emoji Description without a Scroll
 * occurrence.
 *
 * - 1 Luna call proposes the standalone headword's exact `coreFeatures`,
 *   canonical form, Emoji Description, and 1-line standalone sense hint.
 *   `contextHint` disambiguates homographs (e.g. `Seefahrt` → `die See`) but
 *   prompts strictly forbid inventing compound-only ghost senses.
 * - If the resolved Lemma already has stored Readings and `!forceNewReading`,
 *   1 fast `jev` call decides Reuse vs New so existing Readings are never
 *   duplicated.
 */
import { isRecord } from "common-utils";
import { lemmaIdentityKey, parseUnit } from "dumling";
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
	DictionaryLookupResolution,
	ResolveDictionaryLookupInput,
} from "./types.js";

const STAGE_WRITE = "dictionaryLookup";
const STAGE_PICK = "dictionaryLookupReading";

const dictionaryLookupPrompt = `You are a lexicographer resolving a standalone dictionary entry from a word breakdown.
Return JSON with:
- "resolvable": boolean (false ONLY if the form is not a real word/locution in this language)
- "reason": short explanation when resolvable is false (optional)
- "canonicalForm": exact standard dictionary headword spelling (preserving capitalization, e.g. German nouns capitalized)
- "coreFeatures": exact core grammatical features object for the language and kind:
  - German NOUN: { "gender": "Masc" | "Fem" | "Neut" | null } (null ONLY for pluralia tantum like Leute/Eltern)
  - German VERB: { "hasSepPrefix": "<particle>" | null } (e.g. "auf" for aufmachen, null for gehen/verstehen/übersetzen 'translate')
  - German PROPN: { "article": "Definite" | "Zero", "gender": "Masc" | "Fem" | "Neut" | null }
  - Dutch NOUN: { "gender": "Com" | "Neut" | null }
  - Dutch VERB: { "hasSepPrefix": "<particle>" | null }
  - Other kinds (ADJ, ADV, Locution, Saying, etc.): {}
- "emojiDescription": 1 to 3 concrete emoji capturing this standalone sense (no letters or punctuation)
- "senseHint": a concise 3–10 word English gloss of this standalone dictionary sense.

CRITICAL RULES:
1. Resolve the STANDALONE dictionary sense of the word itself. NEVER invent a compound-only or derivative-only ghost sense.
2. If "contextHint" names a parent compound (e.g. "constituent of Seefahrt" or "constituent of Feuerleiter"), use it ONLY to disambiguate homographs (e.g. die See 'sea' vs der See 'lake'; die Leiter 'ladder' vs der Leiter 'leader'; inseparable übersetzen 'translate' vs separable übersetzen 'ferry across') or choose the relevant real dictionary sense.
3. If "forceNewReading" is true, pick a genuinely DIFFERENT standard dictionary sense (or different homograph gender/separability) not already covered by "existingSenses".`;

const dictionaryLookupSchema = {
	type: "object",
	properties: {
		resolvable: { type: "boolean" },
		reason: { type: "string" },
		canonicalForm: { type: "string" },
		coreFeatures: { type: "object" },
		emojiDescription: { type: "string" },
		senseHint: { type: "string" },
	},
	required: ["resolvable"],
} as const;

type ParsedLookupDraft<L extends SegmentLanguage> =
	| { readonly resolvable: false; readonly reason: string }
	| {
			readonly resolvable: true;
			readonly lemma: Dumling.Lemma<L>;
			readonly emojiDescription: string;
			readonly senseHint: string;
	  };

function parseLookupDraft<L extends SegmentLanguage>(
	input: ResolveDictionaryLookupInput<L>,
	output: unknown,
): ParsedLookupDraft<L> | InvalidModelOutput {
	if (!isRecord(output) || typeof output.resolvable !== "boolean") {
		return new InvalidModelOutput({
			stage: STAGE_WRITE,
			message: "Luna answered no dictionaryLookup object",
		});
	}
	if (!output.resolvable) {
		const reason =
			typeof output.reason === "string" && output.reason.trim().length > 0
				? output.reason.trim()
				: `Could not resolve ${input.canonicalForm} as a standalone ${input.kind}.`;
		return { resolvable: false, reason };
	}
	const canonicalForm =
		typeof output.canonicalForm === "string" &&
		output.canonicalForm.trim().length > 0
			? output.canonicalForm.trim()
			: input.canonicalForm.trim();
	const rawCore = isRecord(output.coreFeatures) ? output.coreFeatures : {};
	const candidateLemma = {
		unitKind: "Lemma",
		language: input.language,
		family: input.family,
		kind: input.kind,
		canonicalForm,
		coreFeatures: rawCore,
	};
	const parsedLemma = parseUnit(candidateLemma);
	if (!parsedLemma.success || parsedLemma.chain.unitKind !== "Lemma") {
		return new InvalidModelOutput({
			stage: STAGE_WRITE,
			message: `Dumling rejected dictionaryLookup Lemma for ${canonicalForm}: ${parsedLemma.success ? "not a Lemma" : parsedLemma.error.message.slice(0, 180)}`,
		});
	}
	const lemma = parsedLemma.chain.value as Dumling.Lemma<L>;
	const emoji = parsedDescription(lemma, output.emojiDescription);
	if (!emoji) {
		return new InvalidModelOutput({
			stage: STAGE_WRITE,
			message: `Invalid emojiDescription from dictionaryLookup: ${JSON.stringify(output.emojiDescription)}`,
		});
	}
	const senseHint =
		typeof output.senseHint === "string" &&
		output.senseHint.trim().length > 0
			? output.senseHint.trim()
			: canonicalForm;
	return {
		resolvable: true,
		lemma,
		emojiDescription: emoji,
		senseHint,
	};
}

function buildExistingSenses<L extends SegmentLanguage>(
	candidates: readonly NonNullable<
		ResolveDictionaryLookupInput<L>["existingCandidates"]
	>[number][],
) {
	return candidates.flatMap((candidate) =>
		candidate.readings.map((r) => ({
			canonicalForm: candidate.lemma.canonicalForm,
			coreFeatures: candidate.lemma.coreFeatures,
			emojiDescription: r.emojiDescription,
			...(r.gloss ? { gloss: r.gloss } : {}),
		})),
	);
}

const matchStoredReading = <L extends SegmentLanguage>(
	input: ResolveDictionaryLookupInput<L>,
	draft: {
		readonly lemma: Dumling.Lemma<L>;
		readonly emojiDescription: string;
		readonly senseHint: string;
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
			New: `None of the stored senses match "${draft.senseHint}" (${draft.emojiDescription}); create a distinct sense.`,
		};
		for (const [idx, r] of storedReadings.entries()) {
			criteria[`r${idx}`] = r.gloss
				? `${r.emojiDescription} — ${r.gloss}`
				: r.emojiDescription;
		}
		const answers = yield* ask({
			stage: STAGE_PICK,
			state: {
				language: input.language,
				lemma: draft.lemma.canonicalForm,
				kind: draft.lemma.kind,
				proposedSense: `${draft.emojiDescription} — ${draft.senseHint}`,
				...(input.contextHint
					? { contextHint: input.contextHint }
					: {}),
			},
			questions: {
				match: choice(
					`Does the proposed standalone sense "${draft.senseHint}" (${draft.emojiDescription}) of ${draft.lemma.canonicalForm} (${draft.lemma.kind}) match one of these already-stored Readings, or is it a distinct New sense?`,
					criteria,
				),
			},
		});
		const picked = choiceOf(answers, "match");
		if (picked.choice === "New" || picked.confidence < 0.55) return null;
		const idx = Number(picked.choice.slice(1));
		return storedReadings[idx]?.emojiDescription ?? null;
	});

export const resolveDictionaryLookup = <
	L extends SegmentLanguage = SegmentLanguage,
>(
	input: ResolveDictionaryLookupInput<L>,
): Effect.Effect<
	DictionaryLookupResolution<L>,
	ProviderFailure | InvalidModelOutput,
	Jev | Luna | CallLog
> =>
	Effect.gen(function* () {
		const existingSenses = buildExistingSenses(
			input.existingCandidates ?? [],
		);
		const draft = yield* askLuna(
			STAGE_WRITE,
			{
				systemPrompt: dictionaryLookupPrompt,
				input: {
					language: input.language,
					family: input.family,
					kind: input.kind,
					canonicalForm: input.canonicalForm,
					...(input.contextHint
						? { contextHint: input.contextHint }
						: {}),
					...(existingSenses.length > 0 ? { existingSenses } : {}),
					...(input.forceNewReading ? { forceNewReading: true } : {}),
				},
				maxOutputTokens: 320,
				outputFormat: "json",
				outputSchema: dictionaryLookupSchema,
			},
			(output) => parseLookupDraft(input, output),
		);

		if (!draft.resolvable) {
			return { _tag: "Unresolved", reason: draft.reason };
		}

		const targetLemmaKey = lemmaIdentityKey(draft.lemma);
		const storedReadings =
			(input.existingCandidates ?? []).find(
				(c) => lemmaIdentityKey(c.lemma) === targetLemmaKey,
			)?.readings ?? [];

		if (!input.forceNewReading && storedReadings.length > 0) {
			const reusedEmoji = yield* matchStoredReading(
				input,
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
			senseHint: draft.senseHint,
		};
	});
