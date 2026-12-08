/**
 * `explain.context`: one marked `<target>…</target>` span inside its
 * containing sentence(s) goes in. Fast `jev` evaluates three signals in one
 * parallel round-trip:
 * - `needs_context` (`noul`): whether hidden cultural, historical, ironic,
 *   idiomatic, or archaic/specialist context actually exists;
 * - `depth` (`score`, 0–5): how obscure that knowledge is for an international
 *   learner, mapped cleanly in code to `Trivial`..`Legendary`;
 * - `has_humor_or_irony` (`noul`): whether the span relies on deadpan irony,
 *   humor, or wordplay.
 *
 * Plain literal spans short-circuit to `Nothing` with zero LLM call.
 * Context-bearing checks route through `gpt-6.1-terra` (`service_tier: "fast"`,
 * sharing one prompt-cache prefix) with reasoning effort matched to tier:
 * `Trivial`/`Easy`/`Medium` (`effort: "none"`), `Challenging`/`Formidable`
 * (`effort: "low"`), and `Legendary` (`effort: "medium"`). Nothing of it is
 * stored as Knowledge.
 */
import { isRecord } from "common-utils";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { CallLog } from "../call.js";
import { InvalidModelOutput, type ProviderFailure } from "../errors.js";
import { type Jev, stageAsk } from "../jev-call.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import type { LunaConfiguration } from "../luna.js";
import { askLuna, type Luna } from "../luna-call.js";
import { noul, noulOf, score, scoreOf } from "../segment/ask.js";
import type {
	ContextDifficulty,
	ExplainContextInput,
	PassageContext,
} from "./types.js";

const gateStage = "context-gate";
const stage = "context-explanation";
const TARGET_OPEN = "<target>";
const TARGET_CLOSE = "</target>";

/** Room for a concise multi-beat Encyclopedia entry on fast non-reasoning Luna. */
const FAST_MAX_OUTPUT_TOKENS = 500;
/** Extra output headroom when `gpt-6.1-terra` spends tokens on reasoning before JSON. */
const CHALLENGING_MAX_OUTPUT_TOKENS = 1_800;
const DEEP_MAX_OUTPUT_TOKENS = 3_000;

/**
 * Calibrated Noul cutoff separating plain literal spans (observed <= 0.21
 * across 64 German & Dutch sentences and sub-spans) from spans carrying real
 * cultural, historical, ironic, or idiomatic context (observed >= 0.25).
 */
const CONTEXT_GATE_THRESHOLD = 0.24;
/** Noul cutoff for passing comedic/ironic timing cue (`irony: true`) to Encyclopedia. */
const IRONY_THRESHOLD = 0.55;

/**
 * Empirically calibrated `jev` `depth` (0–5) cutoffs tuned to Disco Elysium's
 * passive-check rhythm: plenty of snappy Easy/Medium hits, earned Challenging
 * checks, rare Formidable spikes, and electric Legendary archival pulls.
 */
const DEPTH_CUTOFFS: readonly (readonly [number, ContextDifficulty])[] = [
	[0.7, "Trivial"],
	[1.75, "Easy"],
	[2.75, "Medium"],
	[3.35, "Challenging"],
	[4.0, "Formidable"],
];

/**
 * Tiered `gpt-6.1-terra` configurations sharing a single fast prompt-cache
 * prefix: `none` eliminates Luna's factual hallucinations on Easy/Medium while
 * staying ~2.3s; `low` and `medium` unlock reasoning for deep archival cuts.
 */
const FAST_TERRA_CONFIGURATION: LunaConfiguration = {
	model: "gpt-6.1-terra",
	settings: { reasoning: { effort: "none" }, service_tier: "fast" },
};
const CHALLENGING_TERRA_CONFIGURATION: LunaConfiguration = {
	model: "gpt-6.1-terra",
	settings: { reasoning: { effort: "low" }, service_tier: "fast" },
};
const DEEP_TERRA_CONFIGURATION: LunaConfiguration = {
	model: "gpt-6.1-terra",
	settings: { reasoning: { effort: "medium" }, service_tier: "fast" },
};

const CONTEXT_GATE_QUESTIONS = {
	needs_context: noul(
		"Would an international language learner reading ONLY a literal dictionary translation of `<target>…</target>` still miss a real cultural concept, untranslatable local word, national custom, historical event, ironic joke, wordplay, non-transparent idiom, or specialist/archaic real-world reference? Judge ONLY `<target>…</target>`, using `before`, `after`, and `title` solely as background.",
		{
			true: "Even in an everyday sentence, `<target>…</target>` contains something a literal translation leaves flat or misleading: an untranslatable cultural lifestyle word or local habit, a food/object whose literal name means something else, a national stereotype/joke or deadpan irony, a historical event/date/figure/treaty, a civic/political institution or crisis, an internet hoax/meme, a non-transparent proverb or vivid folk idiom, an archaic folk/religious belief, or a colonial/regional/dialect real-world term.",
			false: "Purely literal, self-explanatory prose or plain story narration where a normal translation already conveys everything: ordinary errands, making coffee, rain/weather, greetings, video intros, plain plot steps ('they walked on', 'he was sad', 'she lived in an old house', 'he sits there for years'), ordinary concrete nouns with no cultural subtext ('his father', 'the donkey', 'cup of tea'), or mildly archaic grammar with no cultural, historical, ironic, or idiomatic payload.",
		},
	),
	depth: score(
		"How obscure or specialized is the specific real-world, cultural, historical, ironic, or idiomatic reference inside `<target>…</target>`? Judge strictly the specific reference in `<target>…</target>` (NOT the genre or fame of the book/title). Use the full 0–5 scale decisively from globally universal (0) to deeply obscure archival/specialist lore (5).",
		[
			{
				level: "0 — Trivial",
				familiarity:
					"Globally famous to almost any educated adult worldwide without studying the country",
				scope: "World-headline 20th-century milestones, globally iconic festivals/landmarks, or completely universal references",
			},
			{
				level: "1 — Easy",
				familiarity:
					"Familiar to travelers, expats, and early-stage learners of the language",
				scope: "Signature national lifestyle words, popular local food/drink/daily habits, or vivid everyday metaphors and idioms",
			},
			{
				level: "2 — Medium",
				familiarity:
					"Common knowledge for native speakers, but genuinely opaque to outsiders",
				scope: "Standard domestic culture, well-known national stereotypes or running jokes, classic proverbs, or everyday national institutions",
			},
			{
				level: "3 — Challenging",
				familiarity:
					"Requires real insider fluency, regional awareness, or following domestic politics/history",
				scope: "Regional customs, national internet hoaxes or catchphrases, specific domestic political crises, colonial-era objects/offices, or layered historical irony",
			},
			{
				level: "4 — Formidable",
				familiarity:
					"Familiar to history/culture buffs and well-read locals; fuzzy to the average person",
				scope: "Specific medieval, early-modern, or 19th-century historical episodes, obscure folk-religious superstitions, historical catchphrases/tragedies, or deep satirical allusions",
			},
			{
				level: "5 — Legendary",
				familiarity:
					"Specialist, archival, legal-historical, or obsolete regional-dialect knowledge even educated natives must look up",
				scope: "Rare regional land-tenure or legal exceptions, niche diplomatic treaties and administrative reforms, obsolete local dialect terms, or hyper-specific archival footnotes",
			},
		],
	),
	has_humor_or_irony: noul(
		"Does `<target>…</target>` rely on humor, deadpan irony, sarcasm, comedic exaggeration, a running meme/hoax, or playful wordplay?",
		{
			true: "Intentional joke, deadpan cover-up, comedic exaggeration, satirical jab, meme/hoax, or witty wordplay.",
			false: "Serious, earnest, neutral, or matter-of-fact tone without an active joke or ironic twist.",
		},
	),
} as const;

function difficultyForDepth(depth: number): ContextDifficulty {
	for (const [cutoff, tier] of DEPTH_CUTOFFS) {
		if (depth < cutoff) return tier;
	}
	return "Legendary";
}

function writerRouteFor(difficulty: ContextDifficulty): {
	readonly configuration: LunaConfiguration;
	readonly maxOutputTokens: number;
	readonly escalated: "terra-none" | "terra-low" | "terra-medium";
} {
	switch (difficulty) {
		case "Challenging":
		case "Formidable":
			return {
				configuration: CHALLENGING_TERRA_CONFIGURATION,
				maxOutputTokens: CHALLENGING_MAX_OUTPUT_TOKENS,
				escalated: "terra-low",
			};
		case "Legendary":
			return {
				configuration: DEEP_TERRA_CONFIGURATION,
				maxOutputTokens: DEEP_MAX_OUTPUT_TOKENS,
				escalated: "terra-medium",
			};
		case "Trivial":
		case "Easy":
		case "Medium":
			return {
				configuration: FAST_TERRA_CONFIGURATION,
				maxOutputTokens: FAST_MAX_OUTPUT_TOKENS,
				escalated: "terra-none",
			};
	}
}

const isText = (value: unknown): value is string =>
	typeof value === "string" && value.trim() !== "";

const isTranslationLanguage = (
	value: unknown,
): value is Dumrel.TranslationLanguage =>
	typeof value === "string" &&
	translationLanguageValues.some((known) => known === value);

function hasMarkedTarget(passage: string): boolean {
	const open = passage.indexOf(TARGET_OPEN);
	if (open === -1) return false;
	const close = passage.indexOf(TARGET_CLOSE, open + TARGET_OPEN.length);
	if (close === -1) return false;
	return passage.slice(open + TARGET_OPEN.length, close).trim().length > 0;
}

const CONTEXT_OUTPUT_SCHEMA = {
	type: "object",
	properties: {
		outcome: {
			type: "string",
			enum: ["Context", "Nothing"],
		},
		subject: { type: "string" },
		paragraphs: {
			type: "array",
			items: { type: "string", minLength: 1 },
			maxItems: 4,
		},
		aside: { type: "string" },
		note: { type: "string" },
	},
	required: ["outcome", "subject", "paragraphs", "aside", "note"],
	additionalProperties: false,
} as const;

function normalizedParagraphs(value: unknown): readonly string[] | undefined {
	if (!Array.isArray(value) || value.length === 0) return undefined;
	const beats: string[] = [];
	for (const item of value) {
		if (typeof item !== "string") return undefined;
		for (const part of item.split(/\n{2,}/)) {
			const trimmed = part.trim();
			if (trimmed.length > 0) beats.push(trimmed);
		}
	}
	return beats.length > 0 ? beats : undefined;
}

/**
 * Provides Encyclopedia-style cultural, historical, ironic, or pragmatic
 * context for the `<target>…</target>` span of `markedPassage`. Fast `jev`
 * gates whether context exists, classifies difficulty (`Trivial`..`Legendary`),
 * and detects irony before routing easy/medium checks to Luna and hard checks
 * to `gpt-6.1-terra` with reasoning. Bad input is a Defect raised first.
 */
export const explainContext = Effect.fnUntraced(function* (
	input: ExplainContextInput,
): Effect.fn.Return<
	PassageContext,
	ProviderFailure | InvalidModelOutput,
	Jev | Luna | CallLog
> {
	const modules = yield* Languages;
	const module = languageModuleOf(modules, input.language);
	if (module === undefined)
		return yield* Effect.die(
			Error(
				unsupportedLanguageMessage(
					"explain.context",
					modules,
					input.language,
				),
			),
		);
	if (!isText(input.markedPassage) || !hasMarkedTarget(input.markedPassage))
		return yield* Effect.die(
			Error(
				"explain.context needs a markedPassage with a non-empty <target>…</target> span",
			),
		);
	if (!isTranslationLanguage(input.into))
		return yield* Effect.die(
			Error(
				`explain.context writes in ${translationLanguageValues.join(" or ")}, not ${JSON.stringify(input.into)}`,
			),
		);
	if (input.title !== undefined && typeof input.title !== "string")
		return yield* Effect.die(
			Error("explain.context needs title as text when present"),
		);
	const { before, after } = input.neighbours ?? {};
	for (const neighbour of [before, after])
		if (neighbour !== undefined && typeof neighbour !== "string")
			return yield* Effect.die(
				Error(
					"explain.context needs each neighbouring Sentence as text",
				),
			);

	const passage = input.markedPassage.trim();
	const sharedContext = {
		passage,
		...(isText(input.title) ? { title: input.title.trim() } : {}),
		...(isText(before) ? { before: before.trim() } : {}),
		...(isText(after) ? { after: after.trim() } : {}),
	};

	const ask = yield* stageAsk;
	const log = yield* CallLog;
	const gateAnswers = yield* ask({
		stage: gateStage,
		state: sharedContext,
		questions: CONTEXT_GATE_QUESTIONS,
	});
	const probability = noulOf(gateAnswers, "needs_context");
	const depth = scoreOf(gateAnswers, "depth").score;
	const ironyProbability = noulOf(gateAnswers, "has_humor_or_irony");
	const passed = probability >= CONTEXT_GATE_THRESHOLD;
	const difficulty = difficultyForDepth(depth);
	const irony = ironyProbability >= IRONY_THRESHOLD;
	const route = writerRouteFor(difficulty);

	log.event({
		name: "ContextGate",
		data: {
			probability,
			depth,
			irony: ironyProbability,
			passed,
			...(passed ? { difficulty, escalated: route.escalated } : {}),
		},
	});
	if (!passed) return { kind: "Nothing" };

	return yield* askLuna(
		stage,
		{
			systemPrompt: module.explainContextPrompt,
			input: {
				...sharedContext,
				language: input.into,
				difficulty,
				irony,
			},
			outputFormat: "json",
			outputSchema: CONTEXT_OUTPUT_SCHEMA,
			maxOutputTokens: route.maxOutputTokens,
			configuration: route.configuration,
		},
		(output): PassageContext | InvalidModelOutput => {
			if (!isRecord(output))
				return new InvalidModelOutput({
					stage,
					message: `Luna answered no context entry: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			const { outcome, subject, paragraphs, aside, note } = output;
			if (outcome === "Nothing") {
				if (!isText(note))
					return new InvalidModelOutput({
						stage,
						message: `Luna answered Nothing without a note: ${JSON.stringify(output)?.slice(0, 80)}`,
					});
				return { kind: "Nothing", note: note.trim() };
			}
			if (outcome !== "Context")
				return new InvalidModelOutput({
					stage,
					message: `Luna answered an unknown context outcome: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			const beats = normalizedParagraphs(paragraphs);
			if (!isText(subject) || !beats)
				return new InvalidModelOutput({
					stage,
					message: `Luna answered an incomplete context entry: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			if (aside !== undefined && typeof aside !== "string")
				return new InvalidModelOutput({
					stage,
					message: `Luna answered a non-text context aside: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			const trimmedAside = aside?.trim();
			return {
				kind: "Context",
				difficulty,
				subject: subject.trim(),
				body: beats.join("\n\n"),
				...(trimmedAside ? { aside: trimmedAside } : {}),
			};
		},
	);
});
