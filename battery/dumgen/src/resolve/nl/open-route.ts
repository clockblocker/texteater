/**
 * Dutch open-route grammar resolution (`NOUN`, `VERB`, `ADJ`, `ADV`, `ADP`,
 * `PROPN`, `PART`, `CCONJ`, `SCONJ`, `INTJ`, `NUM`, `SYM`, `Locution/*`,
 * `Saying/Saying`, `Foreign/Foreign`): asks jev for Dutch Core + Surface
 * grammar features and Luna for the Dutch Canonical Form + Emoji Description
 * draft in parallel, then delegates to `open-route-builders.ts`.
 */
import type { Question } from "@typesafe-ai/sdk";
import { isRecord } from "common-utils";
import { dutchParticleMember } from "dumcorpus/inventories";
import { foldCase, normalizeForm } from "dumling";
import * as Effect from "effect/Effect";
import type { CallLog } from "../../call.js";
import { InvalidModelOutput, type ProviderFailure } from "../../errors.js";
import type { LunaDraft, StagedLunaDraft } from "../../luna.js";
import { askLuna, type Luna } from "../../luna-call.js";
import { type Answer, type Ask, choice } from "../../segment/ask.js";
import { dutchWordOf } from "../../segment/nl/normalize.js";
import type { DutchRoute } from "../../segment/nl/routes.js";
import type { Segment, Unit } from "../../segment/segmented-sentence.js";
import type { LemmaCandidate, ResolveGrammarInput } from "../types.js";
import { dutchMemberFor } from "./closed-class.js";
import {
	buildAdjAttestation,
	buildGenericAttestation,
	buildNounAttestation,
	diminutivePattern,
	splitNounMembers,
} from "./open-route-builders.js";
import { dutchEmojiDescriptionSchema, markDutchTarget } from "./reading.js";
import { dutchDraftPrompt } from "./reading-prompts.js";
import { buildVerbAttestation, classifyVerbMembers } from "./verb-builder.js";

export const dutchCanonicalStage = "nl-canonicalForm";

const dutchHeadwordSystemPrompt = [
	"You produce the Dutch dictionary headword (`canonicalForm`) and a draft Emoji Description (`emojiDescription`) for one Dutch unit marked `<TARGET>…</TARGET>` in `markedSentence`.",
	"Follow Dutch dictionary (Van Dale / Groene Boekje) citation conventions:",
	"- Common nouns (`NOUN`): lowercase singular form (`huis`, `hond`, `hondje`, `trein`); pluralia tantum keep their plural (`hersenen`, `kosten`). Diminutives (`hondje`, `meisje`, `kopje`) are their own Lemmas (`hondje`, NEVER `hond`).",
	"- Verbs (`VERB`): lowercase infinitive of the MAIN lexical verb (`wachten`, `lezen`, `komen`, `opbellen`, `herinneren`, `regenen`, `knippen`, `toesturen`). For compound/auxiliary verb units (`hebben gewacht`, `wordt gelezen`, `zou komen`, `krijgt toegestuurd`, `laat knippen`), ALWAYS return the main lexical verb (`wachten`, `lezen`, `komen`, `toesturen`, `knippen`), NEVER the auxiliary (`hebben`, `zijn`, `worden`, `zullen`, `krijgen`, `laten`). Separable verbs keep their prefix joined (`bel … op` → `opbellen`, `op te bellen` → `opbellen`, `opgebeld` → `opbellen`). NEVER include `zich`, `het`, or governed prepositions (`op`, `aan`) in a VERB's `canonicalForm` (`herinnert zich` → `herinneren`, `hebben op gewacht` → `wachten`).",
	'- For `Lexeme/VERB` only, also output `separablePrefix`: the separable prefix string (`"op"`, `"aan"`, `"mee"`, `"uit"`, ...) when the verb is separable (whether split like `bel … op` or joined like `opgebeld`/`opbellen`), or `null` when it is not separable (including inseparable prefixes `be-`, `er-`, `ge-`, `her-`, `ont-`, `ver-`).',
	"- Adjectives (`ADJ`): bare uninflected positive form (`grote` → `groot`, `oude` → `oud`, `groter` → `groot`, `moois` → `mooi`, `beste` → `goed`).",
	"- Proper nouns (`PROPN`): standard Dutch capitalized name without article (`Nederland`, `Rijn`, `Amsterdam`).",
	"- Locutions (`Locution/*`): dictionary citation form of the fixed expression (`'s morgens`, `rekening houden met`, `op tijd`).",
	"- Never include leading articles (`de`, `het`, `een`) in a NOUN/PROPN `canonicalForm`.",
	"",
	dutchDraftPrompt,
].join("\n");

const dutchForeignHeadwordPrompt = [
	"You produce the exact foreign citation form (`canonicalForm`) for a non-Dutch span marked `<TARGET>…</TARGET>` in `markedSentence`.",
	"Preserve the source language's standard spelling and capitalization (`OK`, `rendez-vous`, `in situ`).",
].join("\n");

const headwordOutputSchema = {
	type: "object",
	additionalProperties: false,
	required: ["emojiDescription", "canonicalForm"],
	properties: {
		emojiDescription: dutchEmojiDescriptionSchema,
		canonicalForm: {
			type: "string",
			minLength: 1,
			description: "The Dutch dictionary headword (Canonical Form).",
		},
	},
} as const;

const verbHeadwordOutputSchema = {
	type: "object",
	additionalProperties: false,
	required: ["emojiDescription", "canonicalForm", "separablePrefix"],
	properties: {
		emojiDescription: dutchEmojiDescriptionSchema,
		canonicalForm: {
			type: "string",
			minLength: 1,
			description: "The Dutch verb infinitive (Canonical Form).",
		},
		separablePrefix: {
			type: ["string", "null"],
			description:
				"The separable prefix (e.g. 'op', 'aan', 'mee') if this Dutch verb is separable, else null.",
		},
	},
} as const;

const foreignHeadwordOutputSchema = {
	type: "object",
	additionalProperties: false,
	required: ["canonicalForm"],
	properties: {
		canonicalForm: {
			type: "string",
			minLength: 1,
			description:
				"The foreign span's exact citation form in its source language.",
		},
	},
} as const;

function buildHeadwordDraft(
	route: DutchRoute,
	segments: readonly Segment[],
	unit: Unit,
	candidates: readonly LemmaCandidate<"nl">[],
): LunaDraft {
	const markedSentence = markDutchTarget(segments, unit.segments);
	const matchedHints = candidates
		.filter(
			({ lemma }) =>
				lemma.family === route.family && lemma.kind === route.kind,
		)
		.map(({ lemma }) => lemma.canonicalForm);
	const isForeign = route.family === "Foreign";
	const isVerb = route.family === "Lexeme" && route.kind === "VERB";
	return {
		systemPrompt: isForeign
			? dutchForeignHeadwordPrompt
			: dutchHeadwordSystemPrompt,
		input: {
			route: `${route.family}/${route.kind}`,
			markedSentence,
			members: unit.segments.map((i) => ({
				text: segments[i]?.text ?? "",
			})),
			...(isForeign ? {} : { emojiDescriptionInput: { markedSentence } }),
			...(matchedHints.length > 0
				? { lemmaCandidates: [...new Set(matchedHints)] }
				: {}),
		},
		outputSchema: isForeign
			? foreignHeadwordOutputSchema
			: isVerb
				? verbHeadwordOutputSchema
				: headwordOutputSchema,
		cachePrompt: true,
		maxOutputTokens: 160,
	};
}

function codeCanonicalForm(
	route: DutchRoute,
	segments: readonly Segment[],
	unit: Unit,
): string | undefined {
	if (unit.segments.length !== 1) return undefined;
	const seg = segments[unit.segments[0] ?? 0];
	if (!seg) return undefined;
	if (
		route.family === "Lexeme" &&
		(route.kind === "PART" ||
			route.kind === "ADP" ||
			route.kind === "CCONJ" ||
			route.kind === "SCONJ" ||
			route.kind === "INTJ" ||
			route.kind === "SYM")
	) {
		return foldCase(seg.surface ?? seg.text, "nl");
	}
	return undefined;
}

/** Speculative Luna request for Dutch open-route clicks (`LanguageModule.lunaAhead`). */
export function dutchLunaAhead(
	input: ResolveGrammarInput<"nl">,
): StagedLunaDraft | undefined {
	const { unit, sentence } = input;
	if (unit.route === "Unresolved" || unit.route.language !== "nl")
		return undefined;
	const route = unit.route;
	if (
		route.family === "Lexeme" &&
		(route.kind === "DET" || route.kind === "PRON" || route.kind === "PART")
	)
		return undefined;
	if (codeCanonicalForm(route, sentence.segments, unit) !== undefined)
		return undefined;
	return {
		stage: dutchCanonicalStage,
		draft: buildHeadwordDraft(
			route,
			sentence.segments,
			unit,
			input.lemmaCandidates,
		),
	};
}

function nounQuestions(
	marked: string,
	segments: readonly Segment[],
	unit: Unit,
): Record<string, Question> {
	const roles = splitNounMembers(segments, unit);
	const headSeg = segments[roles.headSegmentIndex];
	const headWord = headSeg ? dutchWordOf(headSeg) : "";
	const artSeg =
		roles.articleMemberIndex !== null
			? segments[unit.segments[roles.articleMemberIndex] ?? 0]
			: undefined;
	const artWord = artSeg ? dutchWordOf(artSeg) : null;
	const qs: Record<string, Question> = {
		number: choice(
			`In Dutch ${JSON.stringify(marked)}, is the noun ${JSON.stringify(headSeg?.text ?? "")} Singular or Plural?`,
			{ Sing: "Singular", Plur: "Plural" },
		),
	};
	if (
		artWord !== "het" &&
		artWord !== "'t" &&
		!diminutivePattern.test(headWord)
	) {
		qs.gender = choice(
			`In standard Dutch, what is the lexical gender of the noun ${JSON.stringify(headSeg?.text ?? "")} (in ${JSON.stringify(marked)})?`,
			{
				Com: "Common gender (`de`-woord, e.g. de hond, de trein)",
				Neut: "Neuter gender (`het`-woord, e.g. het huis, het boek, or any diminutive `-je`)",
				PluralOnly:
					"Pluralia tantum with no singular (`hersenen`, `kosten`)",
			},
		);
	}
	return qs;
}

function verbQuestions(
	marked: string,
	segments: readonly Segment[],
	unit: Unit,
): Record<string, Question> {
	const roles = classifyVerbMembers(segments, unit);
	const qs: Record<string, Question> = {
		verbForm: choice(
			`In Dutch ${JSON.stringify(marked)}, what is the verb form of the whole verbal unit?`,
			{
				Fin: "Finite indicative verb (conjugated for person/number/tense, including compound finite tenses like `hebben gewacht`, `wordt gelezen`, `zou komen`)",
				Sub: "Finite frozen/archaic Dutch subjunctive (`leve`, `zij`, `ware`)",
				Inf: "Infinitive (`bellen`, `opbellen`, `komen`)",
				Part: "Verbal participle (`gewacht`, `gelezen`)",
				Imp: "Imperative (`kom!`, `bel op!`)",
			},
		),
		tense: choice(
			`In Dutch ${JSON.stringify(marked)}, what is the tense of the finite verb (choose None if Infinitive, Participle, or Imperative)?`,
			{
				Pres: "Present (`regent`, `bel op`, `hebben gewacht`, `wordt gelezen`, `zal komen`)",
				Past: "Past (`belde op`, `hadden gewacht`, `werd gelezen`, `zou komen`)",
				None: "Non-finite or Imperative",
			},
		),
		person: choice(
			`In Dutch ${JSON.stringify(marked)}, what is the grammatical person of the finite verb?`,
			{
				"1": "1st person (`ik`, `wij`/`we`)",
				"2": "2nd person (`jij`/`je`, `u`, `jullie`)",
				"3": "3rd person (`hij`/`zij`/`ze`/`het`, singular/plural noun, or impersonal `het`)",
				None: "Non-finite (Infinitive or Participle)",
			},
		),
		number: choice(
			`In Dutch ${JSON.stringify(marked)}, what is the grammatical number of the finite verb?`,
			{
				Sing: "Singular",
				Plur: "Plural",
				None: "Non-finite (Infinitive or Participle)",
			},
		),
	};
	if (roles.auxMemberIndices.length > 0) {
		qs.perfect = choice(
			`In Dutch ${JSON.stringify(marked)}, does the verb unit express the perfect tense (` +
				"`hebben`/`zijn` + past participle, including perfect passive like `is geschreven`)?",
			{
				Yes: "Perfect (`hebben`/`zijn` + past participle)",
				None: "Not perfect",
			},
		);
		qs.future = choice(
			`In Dutch ${JSON.stringify(marked)}, does the verb unit use future/conditional ` +
				"`zullen`/`zal`/`zou`/`zouden` + infinitive?",
			{
				Yes: "Future or conditional (`zullen`/`zal`/`zou` + infinitive)",
				None: "Not future/conditional",
			},
		);
		qs.voice = choice(
			`In Dutch ${JSON.stringify(marked)}, what voice is the verb unit?`,
			{
				Active: "Active voice",
				ProcessPassive:
					"Process/eventive passive (`worden` or perfect passive `zijn` + past participle)",
				RecipientPassive:
					"Recipient passive (`krijgen` + past participle)",
				Causative: "Causative (`laten` + infinitive)",
			},
		);
	}
	if (roles.particleMemberIndex !== null) {
		const partText =
			segments[unit.segments[roles.particleMemberIndex] ?? 0]?.text ?? "";
		qs.particleRole = choice(
			`In Dutch ${JSON.stringify(marked)}, is ${JSON.stringify(partText)} a separable verb prefix (forming one verb like 'opbellen') or a lexically governed preposition (like 'wachten op')?`,
			{
				SeparablePrefix:
					"Separable verb prefix (`bel … op` → `opbellen`, `op te bellen` → `opbellen`)",
				GovernedPreposition:
					"Lexically governed preposition (`wachten op`, `denken aan`)",
			},
		);
	}
	return qs;
}

function adjQuestions(marked: string): Record<string, Question> {
	return {
		degree: choice(
			`In Dutch ${JSON.stringify(marked)}, what degree is the adjective?`,
			{
				Pos: "Positive (`groot`, `grote`, `oud`, `oude`, `mooi`)",
				Cmp: "Comparative (`groter`, `grotere`, `beter`)",
				Sup: "Superlative (`grootst`, `grootste`, `beste`)",
			},
		),
		attributive: choice(
			`In Dutch ${JSON.stringify(marked)}, how is the adjective used?`,
			{
				AttrDefNeutSing:
					"Attributive before a definite neuter singular noun (`het oude huis`, `dit grote boek`)",
				AttrIndNeutSing:
					"Attributive before an indefinite neuter singular noun (`een groot huis`, `zo'n mooi hondje`)",
				AttrDefComSing:
					"Attributive before a definite common-gender singular noun (`de grote hond`)",
				AttrIndComSing:
					"Attributive before an indefinite common-gender singular noun (`een grote hond`)",
				AttrDefPlur:
					"Attributive before a definite plural noun (`de oude huizen`)",
				AttrIndPlur:
					"Attributive before an indefinite plural noun (`grote huizen`)",
				Predicative:
					"Predicative or adverbial (`het huis is groot`, `hij zingt mooi`)",
				Partitive:
					"Partitive `-s` after `iets`/`niets`/`wat`/`veel` (`iets moois`)",
			},
		),
	};
}

function buildGrammarQuestions(
	route: DutchRoute,
	sentenceText: string,
	segments: readonly Segment[],
	unit: Unit,
): Record<string, Question> {
	const marked = markDutchTarget(segments, unit.segments);
	const key = `${route.family}/${route.kind}`;
	if (key === "Lexeme/NOUN") return nounQuestions(marked, segments, unit);
	if (key === "Lexeme/VERB") return verbQuestions(marked, segments, unit);
	if (key === "Lexeme/ADJ") return adjQuestions(marked);
	if (key === "Lexeme/ADV") {
		return {
			comparable: choice(
				`In Dutch ${JSON.stringify(marked)}, is the adverb gradable/comparable (like 'snel'/'graag'/'vaak') or non-comparable (like 'vandaag'/'morgen'/'zo'/'er')?`,
				{
					Comparable: "Comparable/gradable adverb",
					NotComparable: "Non-comparable adverb",
				},
			),
		};
	}
	if (key === "Lexeme/PROPN") {
		return {
			number: choice(
				`In Dutch ${JSON.stringify(marked)}, is the proper noun Singular or Plural?`,
				{ Sing: "Singular", Plur: "Plural" },
			),
		};
	}
	if (route.family === "Foreign") {
		return {
			sourceLang: choice(
				`In ${JSON.stringify(sentenceText)}, what is the source language of foreign span ${JSON.stringify(marked)}?`,
				{
					en: "English",
					fr: "French",
					de: "German",
					la: "Latin",
					other: "Other",
				},
			),
		};
	}
	return {};
}

type OpenOutcome =
	| {
			readonly _tag: "Attestation";
			readonly attestation: unknown;
			readonly drafted?: string;
	  }
	| { readonly _tag: "CatalogMiss"; readonly message: string };

function resolveDutchPart(
	segments: readonly Segment[],
	unit: Unit,
): OpenOutcome {
	const seg = segments[unit.segments[0] ?? 0];
	const raw = seg ? dutchWordOf(seg) : "";
	const w = raw === "'s" || raw === "'ns" ? "eens" : raw;
	const found =
		dutchParticleMember({
			canonicalForm: w,
			coreFeatures: { partType: null, polarity: "Neg" },
		}) ??
		dutchParticleMember({
			canonicalForm: w,
			coreFeatures: { partType: "Inf", polarity: null },
		}) ??
		dutchParticleMember({
			canonicalForm: w,
			coreFeatures: { partType: "Mod", polarity: null },
		});
	if (!found) {
		return {
			_tag: "CatalogMiss",
			message: `No authored Dutch PART matches ${JSON.stringify(seg?.text ?? "")}`,
		};
	}
	return {
		_tag: "Attestation",
		attestation: {
			unitKind: "Attestation",
			members: [dutchMemberFor(segments, unit.segments[0] ?? 0)],
			realizationCoverage: "Full",
			surface: {
				unitKind: "Surface",
				language: "nl",
				lemma: found.lemma,
				normalizedSurface: found.lemma.canonicalForm,
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
			},
		},
	};
}

type HeadwordOutput = {
	readonly canonicalForm: string;
	readonly drafted?: string;
	readonly separablePrefix?: string | null;
};

function parseHeadwordOutput(output: unknown) {
	if (
		!isRecord(output) ||
		typeof output.canonicalForm !== "string" ||
		output.canonicalForm.trim() === ""
	) {
		return new InvalidModelOutput({
			stage: dutchCanonicalStage,
			message: "Expected non-empty canonicalForm string",
		});
	}
	const separablePrefix =
		typeof output.separablePrefix === "string"
			? output.separablePrefix
			: output.separablePrefix === null
				? null
				: undefined;
	return {
		canonicalForm: normalizeForm(output.canonicalForm.trim()),
		...(typeof output.emojiDescription === "string"
			? { drafted: output.emojiDescription }
			: {}),
		...(separablePrefix !== undefined ? { separablePrefix } : {}),
	} satisfies HeadwordOutput;
}

function buildRouteAttestation(
	route: DutchRoute,
	lunaResult: HeadwordOutput,
	segments: readonly Segment[],
	unit: Unit,
	answers: Readonly<Record<string, Answer>>,
): Record<string, unknown> {
	if (route.family === "Lexeme" && route.kind === "NOUN")
		return buildNounAttestation(
			lunaResult.canonicalForm,
			segments,
			unit,
			answers,
		);
	if (route.family === "Lexeme" && route.kind === "VERB")
		return buildVerbAttestation(
			lunaResult.canonicalForm,
			segments,
			unit,
			answers,
			lunaResult.separablePrefix,
		);
	if (route.family === "Lexeme" && route.kind === "ADJ")
		return buildAdjAttestation(
			lunaResult.canonicalForm,
			segments,
			unit,
			answers,
		);
	return buildGenericAttestation(
		route,
		lunaResult.canonicalForm,
		segments,
		unit,
		answers,
	);
}

/** Resolves any Dutch open route (`NOUN`, `VERB`, `ADJ`, `ADV`, `PART`, `PROPN`, `ADP`, etc., plus Locution/Saying/Foreign). */
export const resolveDutchOpenRoute = (
	route: DutchRoute,
	sentenceText: string,
	segments: readonly Segment[],
	unit: Unit,
	candidates: readonly LemmaCandidate<"nl">[],
	ask: Ask,
): Effect.Effect<
	OpenOutcome,
	ProviderFailure | InvalidModelOutput,
	Luna | CallLog
> =>
	Effect.gen(function* () {
		if (route.family === "Lexeme" && route.kind === "PART")
			return resolveDutchPart(segments, unit);

		const qs = buildGrammarQuestions(route, sentenceText, segments, unit);
		const knownCanonical = codeCanonicalForm(route, segments, unit);

		const [answers, lunaResult] = yield* Effect.all(
			[
				Object.keys(qs).length > 0
					? ask({
							stage: "nl-grammar",
							state: {
								sentence: sentenceText,
								route: `${route.family}/${route.kind}`,
								target: markDutchTarget(
									segments,
									unit.segments,
								),
							},
							questions: qs,
						})
					: Effect.succeed<Readonly<Record<string, Answer>>>({}),
				knownCanonical !== undefined
					? Effect.succeed<HeadwordOutput>({
							canonicalForm: knownCanonical,
						})
					: askLuna(
							dutchCanonicalStage,
							buildHeadwordDraft(
								route,
								segments,
								unit,
								candidates,
							),
							parseHeadwordOutput,
						),
			],
			{ concurrency: "unbounded" },
		);

		return {
			_tag: "Attestation",
			attestation: buildRouteAttestation(
				route,
				lunaResult,
				segments,
				unit,
				answers,
			),
			...(lunaResult.drafted === undefined
				? {}
				: { drafted: lunaResult.drafted }),
		};
	});
