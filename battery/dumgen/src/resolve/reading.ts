/**
 * The body of `resolve.reading` (#859, ADR 0031): which Reading of its
 * Lemma a resolved click lands on, told apart by the Emoji Description
 * alone. All language-specific prompts, target marking, and optional
 * lexical-reflexive marker policy come from the Lemma's `LanguageModule`.
 *
 * - On a Closed Route a Lemma takes its authored Reading with no call, or
 *   jev's pick when it has several, and one dumcorpus authors no Reading of
 *   is a Catalog Miss (ADR 0021).
 * - On an Open Route jev judges first, unless Luna's draft is one of its
 *   options: it sees the Lemma's authored and stored Emoji Descriptions
 *   bare beside the marked Sentence and picks one or answers NoMatch. Only
 *   after NoMatch, or with none to offer, does Luna write one.
 * - When the language supplies a `reflexivePolicy` (ADR 0052), code
 *   handles the reflexive marker (`🪞`) and `optionallyReflexive` filtering;
 *   when omitted (e.g. Hebrew), no reflexive marker filtering applies.
 *
 * Descriptions compare as Dumling parses them, so `🕰️` is `🕰`. Nothing is
 * retried, and no answer is salvaged (#889).
 */

import { authoredFor, closedRoute } from "dumcorpus/inventories";
import { readingIdentityKey } from "dumling";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import { CallLog } from "../call.js";
import { InvalidModelOutput, type ProviderFailure } from "../errors.js";
import { type Jev, stageAsk } from "../jev-call.js";
import {
	type LanguageModule,
	languageModuleOf,
	type ReadingLanguageConfig,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import { askLuna, type Luna } from "../luna-call.js";
import { type Ask, choice, choiceOf, noul, noulOf } from "../segment/ask.js";
import type { Route, SegmentLanguage } from "../segment/segmented-sentence.js";
import {
	emojiDescriptionRequestFor,
	emojiDescriptionStage,
	parsedDescription,
	withReflexiveMarker,
} from "./reading-helpers.js";
import { validateUnitSegments } from "./target.js";
import type { ReadingResolution, ResolveReadingInput } from "./types.js";

/** One authored Reading option: its bare Emoji Description and concise static scope. */
type AuthoredOption = {
	readonly description: string;
	readonly scope?: string;
};

/** One option the judge sees: an Emoji Description, whether dumcorpus authors it, and an optional static scope for authored options. */
type Option = {
	readonly description: string;
	readonly authored: boolean;
	readonly scope?: string;
};

const MAX_AUTHORED_SCOPE_LENGTH = 200;

/**
 * Derives a concise static scope string from an authored member's
 * `knowledge.definition` so jev can distinguish authored function-word
 * Readings without altering stored open-class candidates (ADR 0031).
 */
function authoredScope(definition: string | undefined): string | undefined {
	if (definition === undefined) return undefined;
	const cleaned = definition.replace(/\s+/gu, " ").trim();
	if (cleaned.length === 0) return undefined;
	if (cleaned.length <= MAX_AUTHORED_SCOPE_LENGTH) return cleaned;
	const firstSentence = /^[^.!?]+[.!?]/u.exec(cleaned)?.[0]?.trim();
	if (
		firstSentence !== undefined &&
		firstSentence.length <= MAX_AUTHORED_SCOPE_LENGTH
	)
		return firstSentence;
	return `${cleaned.slice(0, MAX_AUTHORED_SCOPE_LENGTH - 1).trimEnd()}…`;
}

/** Choice/verification label shown to jev: bare emoji for stored `c…`, emoji + static scope for authored `a…`. */
const optionLabel = (option: Option): string =>
	option.authored && option.scope !== undefined
		? `${option.description} — ${option.scope}`
		: option.description;

/**
 * Picks one of `options` with jev: on an Open Route the authored and stored
 * descriptions with NoMatch, on a Closed Route a Lemma's authored Readings
 * alone. An authored option's id is `a<index>`, a stored one's `c<index>`.
 */
const pick = <L extends SegmentLanguage>(
	ask: Ask,
	config: ReadingLanguageConfig<L>,
	stage: "reading" | "authoredReading",
	state: { readonly markedSentence: string; readonly lemma: string },
	options: readonly Option[],
): Effect.Effect<number | undefined, ProviderFailure | InvalidModelOutput> =>
	Effect.gen(function* () {
		const { judgePolicy, judgeQuestion } = config;
		const open = stage === "reading";
		const idOf = (option: Option, index: number) =>
			`${option.authored ? "a" : "c"}${index}`;
		const question = !open
			? judgeQuestion.authored
			: options.some(({ authored }) => authored)
				? judgeQuestion.storedWithAuthored
				: judgeQuestion.stored;
		const verifyQuestions = open
			? Object.fromEntries(
					options.map((option, index) => {
						const label = optionLabel(option);
						return [
							`rival_${index}`,
							noul(
								judgeQuestion.verify.replaceAll(
									"{emoji}",
									label,
								),
								{
									true: judgeQuestion.verifyTrue.replaceAll(
										"{emoji}",
										label,
									),
									false: judgeQuestion.verifyFalse.replaceAll(
										"{emoji}",
										label,
									),
								},
							),
						];
					}),
				)
			: {};
		const answers = yield* ask({
			stage,
			state: { ...state, policy: { ...judgePolicy } },
			questions: {
				reading: choice(question, {
					...Object.fromEntries(
						options.map((option, index) => [
							idOf(option, index),
							optionLabel(option),
						]),
					),
					...(open ? { NoMatch: judgeQuestion.noMatch } : {}),
				}),
				...verifyQuestions,
			},
		});
		const answer = choiceOf(answers, "reading").choice;
		if (open && answer === "NoMatch") return undefined;
		const index = options.findIndex(
			(option, at) => idOf(option, at) === answer,
		);
		if (index < 0)
			return yield* new InvalidModelOutput({
				stage,
				message: `jev answered the Reading with ${answer}, no option of it`,
			});
		// Reject if Jev independently judges that the chosen emoji specifically names a rival sense of the lemma.
		if (open && noulOf(answers, `rival_${index}`) >= 0.65) return undefined;
		return index;
	});

type ValidatedReadingInput<L extends SegmentLanguage = SegmentLanguage> = {
	readonly module: LanguageModule<L>;
	readonly route: Route;
	readonly lemma: Dumling.Lemma<L>;
	readonly keyOf: (emojiDescription: string) => string;
	readonly candidates: readonly string[];
	readonly candidateByKey: ReadonlyMap<string, string>;
	readonly reflexive: boolean;
	readonly optional: ReadonlySet<string>;
	readonly state: { readonly markedSentence: string; readonly lemma: string };
};

const defect = (message: string) => Effect.die(Error(message));

/** Validates the click input and indexes its deduplicated stored candidates. */
const validateReadingInput = <L extends SegmentLanguage>(
	input: ResolveReadingInput<L>,
): Effect.Effect<ValidatedReadingInput<L>> =>
	Effect.gen(function* () {
		const { attestation, sentence, unit } = input;
		const { lemma } = attestation.surface;
		const modules = yield* Languages;
		const module = languageModuleOf(modules, lemma.language as L);
		if (module === undefined)
			return yield* defect(
				unsupportedLanguageMessage(
					"resolve.reading",
					modules,
					lemma.language,
				),
			);
		if (sentence.failed)
			return yield* defect(
				"The Sentence's segmentation failed; segment it again before resolving a click on it",
			);
		if (unit.route === "Unresolved")
			return yield* defect(
				"A unit intake left Unresolved has no Reading",
			);
		const route: Route = unit.route;
		if (
			route.language !== lemma.language ||
			route.family !== lemma.family ||
			route.kind !== lemma.kind
		)
			return yield* defect("The Attestation is off the unit's route");
		if (lemma.family === "Foreign")
			return yield* defect(
				"A Foreign Reading has no Emoji Description, so there is nothing to resolve (ADR 0045)",
			);
		validateUnitSegments(sentence, unit);
		// TypeScript can't pair a Lemma union with each route's Reading; `lemma`
		// is a non-Foreign Lemma of a registered SegmentLanguage.
		const keyOf = (emojiDescription: string) =>
			readingIdentityKey({
				unitKind: "Reading",
				lemma,
				emojiDescription,
			} as Dumling.Reading<L>);
		const candidates: string[] = [];
		const candidateByKey = new Map<string, string>();
		for (const candidate of input.candidates) {
			if (parsedDescription(lemma, candidate) === undefined)
				return yield* defect(
					`The candidate ${JSON.stringify(candidate)} is no Emoji Description`,
				);
			const key = keyOf(candidate);
			if (candidateByKey.has(key)) continue;
			candidateByKey.set(key, candidate);
			candidates.push(candidate);
		}
		const { reflexivePolicy } = module.reading;
		return {
			module,
			route,
			lemma,
			keyOf,
			candidates,
			candidateByKey,
			reflexive: reflexivePolicy?.holdsReflexive(attestation) ?? false,
			optional:
				reflexivePolicy !== undefined
					? new Set((input.optionallyReflexive ?? []).map(keyOf))
					: new Set<string>(),
			state: {
				markedSentence: module.markTargetInSentence(
					sentence.segments,
					unit.segments,
				),
				lemma: lemma.canonicalForm,
			},
		};
	});

type AnswerReading = (
	emojiDescription: string,
	reason: string,
) => ReadingResolution;

/** Resolves a Closed Route click from its authored Readings, or reports a Catalog Miss. */
const resolveClosedRouteReading = <L extends SegmentLanguage>(
	ask: Ask,
	config: ReadingLanguageConfig<L>,
	log: CallLog["Service"],
	route: Route,
	lemma: Dumling.Lemma<L>,
	state: { readonly markedSentence: string; readonly lemma: string },
	authored: readonly AuthoredOption[],
	answer: AnswerReading,
): Effect.Effect<ReadingResolution, ProviderFailure | InvalidModelOutput> =>
	Effect.gen(function* () {
		const [only] = authored;
		if (only !== undefined && authored.length === 1)
			return answer(only.description, "Authored");
		if (authored.length > 1) {
			const index = yield* pick(
				ask,
				config,
				"authoredReading",
				state,
				authored.map((entry) => ({
					...entry,
					authored: true,
				})),
			);
			const chosen = index === undefined ? undefined : authored[index];
			if (chosen === undefined)
				throw Error("An authored pick names an option");
			return answer(chosen.description, "AuthoredJudged");
		}
		const message = `No authored Reading of ${route.kind} ${lemma.canonicalForm}`;
		log.resolution({ outcome: "CatalogMiss", reason: message });
		return { _tag: "CatalogMiss", route, message };
	});

/** Deduplicated options the Open Route judge sees, plus their identity keys. */
function openRouteOptions<L extends SegmentLanguage>(
	config: ReadingLanguageConfig<L>,
	authored: readonly AuthoredOption[],
	candidates: readonly string[],
	keyOf: (emojiDescription: string) => string,
	reflexive: boolean,
	optional: ReadonlySet<string>,
): {
	readonly options: readonly Option[];
	readonly offered: ReadonlySet<string>;
} {
	const authoredByKey = new Map(
		authored.map((entry) => [keyOf(entry.description), entry]),
	);
	const options: Option[] = [];
	const seenKeys = new Set<string>();
	const offered = new Set<string>();
	const marker = config.reflexivePolicy?.marker;
	for (const description of [
		...authored.map((entry) => entry.description),
		...candidates,
	]) {
		const key = keyOf(description);
		if (seenKeys.has(key)) continue;
		seenKeys.add(key);
		if (
			marker !== undefined &&
			description.startsWith(marker) !== reflexive &&
			!optional.has(key)
		)
			continue;
		offered.add(key);
		const authoredEntry = authoredByKey.get(key);
		options.push(
			authoredEntry !== undefined
				? {
						description,
						authored: true,
						...(authoredEntry.scope === undefined
							? {}
							: { scope: authoredEntry.scope }),
					}
				: { description, authored: false },
		);
	}
	return { options, offered };
}

/** Applies the language's reflexive marker policy when present; leaves `description` untouched otherwise. */
function applyReflexivePolicy<L extends SegmentLanguage>(
	config: ReadingLanguageConfig<L>,
	description: string,
	reflexive: boolean,
): string {
	const { reflexivePolicy } = config;
	if (reflexivePolicy === undefined) return description;
	return withReflexiveMarker(description, reflexive, reflexivePolicy.marker);
}

/** Parses optional `written` and `drafted` descriptions for an Open Route click. */
const parseOpenDescriptions = <L extends SegmentLanguage>(
	input: ResolveReadingInput<L>,
	config: ReadingLanguageConfig<L>,
	lemma: Dumling.Lemma<L>,
	reflexive: boolean,
): Effect.Effect<{
	readonly written: string | undefined;
	readonly markedDraft: string | undefined;
}> =>
	Effect.gen(function* () {
		let written: string | undefined;
		if (input.written !== undefined) {
			written = parsedDescription(
				lemma,
				applyReflexivePolicy(config, input.written, reflexive),
			);
			if (written === undefined)
				return yield* defect(
					`The written ${JSON.stringify(input.written)} is no Emoji Description`,
				);
		}
		let markedDraft: string | undefined;
		if (input.drafted !== undefined) {
			const drafted = parsedDescription(lemma, input.drafted);
			if (drafted === undefined)
				return yield* defect(
					`The drafted ${JSON.stringify(input.drafted)} is no Emoji Description`,
				);
			// A draft the marker leaves no Emoji Description, as a bare 🪞, is no draft.
			markedDraft = parsedDescription(
				lemma,
				applyReflexivePolicy(config, drafted, reflexive),
			);
		}
		return { written, markedDraft };
	});

/** Asks Luna to write an Open Route Emoji Description under the language's config. */
const askOpenEmojiDescription = <L extends SegmentLanguage>(
	config: ReadingLanguageConfig<L>,
	lemma: Dumling.Lemma<L>,
	state: { readonly markedSentence: string; readonly lemma: string },
	reflexive: boolean,
) =>
	askLuna(
		emojiDescriptionStage,
		emojiDescriptionRequestFor(
			config.generationPrompt,
			config.emojiDescriptionSchemaDescription,
			state,
		),
		(output) =>
			parsedDescription(
				lemma,
				typeof output === "string"
					? applyReflexivePolicy(config, output, reflexive)
					: output,
			) ??
			new InvalidModelOutput({
				stage: emojiDescriptionStage,
				message: `Luna answered no Emoji Description: ${JSON.stringify(output).slice(0, 80)}`,
			}),
	);

/** Resolves an Open Route click via offered options, draft/written shortcuts, jev, and Luna. */
const resolveOpenRouteReading = <L extends SegmentLanguage>(
	input: ResolveReadingInput<L>,
	validated: ValidatedReadingInput<L>,
	ask: Ask,
	authored: readonly AuthoredOption[],
	storedAs: (emojiDescription: string) => string | undefined,
	answer: AnswerReading,
): Effect.Effect<
	ReadingResolution,
	ProviderFailure | InvalidModelOutput,
	Luna | CallLog
> =>
	Effect.gen(function* () {
		const { module, lemma, keyOf, candidates, reflexive, optional, state } =
			validated;
		const config = module.reading;
		const { options, offered } = openRouteOptions(
			config,
			authored,
			candidates,
			keyOf,
			reflexive,
			optional,
		);
		const { written, markedDraft } = yield* parseOpenDescriptions(
			input,
			config,
			lemma,
			reflexive,
		);
		/** Whether a description is, or stands for, one the judge is offered. */
		const isOffered = (description: string) =>
			offered.has(keyOf(storedAs(description) ?? description));
		if (written !== undefined && isOffered(written))
			return answer(written, "WrittenStored");
		// An offered draft settles the Reuse before the judge: on the stored dev
		// runs it was right on 1,474 of 1,474, 1,466 of 1,468 and 1,417 of
		// 1,424 attempts, more precise than the judge (ADR 0031).
		if (markedDraft !== undefined && isOffered(markedDraft))
			return answer(markedDraft, "DraftedStored");
		if (options.length > 0) {
			const index = yield* pick(ask, config, "reading", state, options);
			const picked = index === undefined ? undefined : options[index];
			if (picked !== undefined)
				return answer(picked.description, "Judged");
		}
		if (written !== undefined) return answer(written, "Rejudged");
		const emojiDescription =
			markedDraft ??
			(yield* askOpenEmojiDescription(config, lemma, state, reflexive));
		const reason = isOffered(emojiDescription)
			? "Collision"
			: markedDraft === undefined
				? "Written"
				: "Drafted";
		return answer(emojiDescription, reason);
	});

/**
 * Resolves one click's Reading. A Sentence whose segmentation failed, a
 * unit intake left Unresolved or that is no unit of its Sentence, an
 * Attestation off the unit's route or in an unregistered language, a
 * Foreign Attestation, whose one Reading has no Emoji Description (ADR
 * 0045), and a candidate that is no Emoji Description are bad input, a
 * Defect raised before anything is asked.
 */
export const resolveReading = <L extends SegmentLanguage = SegmentLanguage>(
	input: ResolveReadingInput<L>,
): Effect.Effect<
	ReadingResolution,
	ProviderFailure | InvalidModelOutput,
	Jev | Luna | CallLog
> =>
	Effect.gen(function* () {
		const log = yield* CallLog;
		const validated = yield* validateReadingInput(input);
		const {
			module,
			route,
			lemma,
			keyOf,
			candidateByKey,
			reflexive,
			optional,
			state,
		} = validated;
		const { reflexivePolicy } = module.reading;
		/**
		 * The stored candidate a description is: itself, or under a reflexive
		 * policy for a marked description on a reflexive click the optionally
		 * reflexive Reading with its bare emoji (ADR 0052).
		 */
		const storedAs = (emojiDescription: string) => {
			const exact = candidateByKey.get(keyOf(emojiDescription));
			if (exact !== undefined) return exact;
			if (!reflexive || reflexivePolicy === undefined) return undefined;
			const bare = keyOf(
				withReflexiveMarker(
					emojiDescription,
					false,
					reflexivePolicy.marker,
				),
			);
			return optional.has(bare) ? candidateByKey.get(bare) : undefined;
		};
		/** A stored candidate the description is, as stored, or the description as New. */
		const answer: AnswerReading = (emojiDescription, reason) => {
			const stored = storedAs(emojiDescription);
			log.resolution({ outcome: stored ? "Reuse" : "New", reason });
			return stored
				? { _tag: "Reuse", emojiDescription: stored }
				: { _tag: "New", emojiDescription };
		};
		const ask = yield* stageAsk;
		const authored: readonly AuthoredOption[] = authoredFor(lemma).map(
			({ reading, knowledge }) => {
				const scope = authoredScope(knowledge.definition);
				return scope === undefined
					? { description: reading.emojiDescription }
					: { description: reading.emojiDescription, scope };
			},
		);
		if (closedRoute(route))
			return yield* resolveClosedRouteReading(
				ask,
				module.reading,
				log,
				route,
				lemma,
				state,
				authored,
				answer,
			);
		return yield* resolveOpenRouteReading(
			input,
			validated,
			ask,
			authored,
			storedAs,
			answer,
		);
	});
