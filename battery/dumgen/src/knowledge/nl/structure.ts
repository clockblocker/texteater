/**
 * Dutch structural aspects: noun plural (`plural`), verb principal parts
 * (`preterite`, `preteritePlur`, `pastParticiple`; nl/ADR-0004), Locution
 * Type, Saying Type, and Formula Role.
 */
import { isRecord } from "common-utils";
import { normalizeForm } from "dumling";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { InvalidModelOutput } from "../../errors.js";
import { choice, choiceOf } from "../../segment/ask.js";
import {
	type AspectContext,
	type AspectError,
	checked,
	checkedParadigmChanges,
	judgeState,
	KnowledgeUnresolved,
	textOf,
	textsOf,
	unusable,
	write,
} from "../context.js";
import type { KnowledgeChange, KnowledgeFailure } from "../types.js";
import { dutchShared } from "./prompts.js";
import {
	dutchFormulaRole,
	dutchLocutionType,
	dutchPlural,
	dutchSayingType,
	dutchVerbForms,
} from "./structure-prompts.js";

const formsSchema = (maxItems: number) =>
	({
		type: "array",
		items: { type: "string", minLength: 1 },
		maxItems,
	}) as const;

const pluralPrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	dutchPlural.task,
	dutchPlural.output,
].join("\n");

const pluralQuestion = choice(dutchPlural.question, {
	HasPlural: dutchPlural.hasPlural,
	NoPlural: dutchPlural.noPlural,
	PluralOnly: dutchPlural.pluralOnly,
});

export const produceDutchPlural = (
	context: AspectContext<"nl">,
): Effect.Effect<Dumrel.ParadigmChange[], AspectError> =>
	Effect.gen(function* () {
		const [forms, answers] = yield* Effect.all(
			[
				write(
					context,
					"plural",
					pluralPrompt,
					{},
					formsSchema(3),
					(output) => {
						const texts = textsOf("plural", output, 3);
						if (!Array.isArray(texts)) return texts;
						const words = texts.map(normalizeForm);
						return words.some((word) => !/^\S+$/u.test(word))
							? unusable(
									"plural",
									"A Dutch plural form is one word",
								)
							: words;
					},
				),
				context.ask({
					stage: "plurality",
					state: judgeState(context),
					questions: { plurality: pluralQuestion },
				}),
			],
			{ concurrency: "unbounded" },
		);
		const plurality = choiceOf(answers, "plurality").choice;
		if (forms.length === 0 && plurality === "HasPlural")
			return yield* new KnowledgeUnresolved({
				message: "jev judged a plural, and Luna wrote no plural form",
			});
		const changes = checkedParadigmChanges(
			context,
			"plural",
			plurality === "NoPlural" || plurality === "PluralOnly"
				? [plurality]
				: forms,
		);
		return Array.isArray(changes) ? changes : yield* changes;
	});

const verbFormsPrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	dutchVerbForms.task,
	dutchVerbForms.spelling,
	dutchVerbForms.output,
].join("\n");

const formsField = formsSchema(2);
const dutchVerbFormsSchema = {
	type: "object",
	properties: {
		preterite: formsField,
		preteritePlur: formsField,
		pastParticiple: formsField,
	},
	required: ["preterite", "preteritePlur", "pastParticiple"],
	additionalProperties: false,
} as const;

export type DutchVerbDimension =
	| "preterite"
	| "preteritePlur"
	| "pastParticiple";

type DutchVerbFormsDraft = {
	readonly preterite: string[];
	readonly written: Readonly<Record<string, unknown>>;
};

function fieldForms(
	written: Readonly<Record<string, unknown>>,
	field: string,
): string[] | InvalidModelOutput {
	if (written[field] === undefined)
		return unusable("verbForms", `Luna wrote no ${field}`);
	const texts = textsOf("verbForms", written[field], 2);
	if (!Array.isArray(texts)) return texts;
	return texts.length === 0
		? unusable("verbForms", `Luna wrote no ${field}`)
		: texts.map(normalizeForm);
}

export const produceDutchVerbForms = (
	context: AspectContext<"nl">,
	dimensions: readonly DutchVerbDimension[],
): Effect.Effect<
	{
		readonly paradigmChanges: Dumrel.ParadigmChange[];
		readonly failures: KnowledgeFailure[];
	},
	AspectError
> =>
	Effect.gen(function* () {
		const draft = yield* write(
			context,
			"verbForms",
			verbFormsPrompt,
			{},
			dutchVerbFormsSchema,
			(output): DutchVerbFormsDraft | InvalidModelOutput => {
				if (!isRecord(output))
					return unusable(
						"verbForms",
						"Luna wrote no Dutch principal parts",
					);
				const preterite = fieldForms(output, "preterite");
				return Array.isArray(preterite)
					? { preterite, written: output }
					: preterite;
			},
		);
		const paradigmChanges: Dumrel.ParadigmChange[] = [];
		const failures: KnowledgeFailure[] = [];
		for (const dimension of dimensions) {
			const values =
				dimension === "preterite"
					? draft.preterite
					: fieldForms(draft.written, dimension);
			const accepted =
				values instanceof InvalidModelOutput
					? values
					: checkedParadigmChanges(context, dimension, values);
			if (Array.isArray(accepted)) paradigmChanges.push(...accepted);
			else
				failures.push({
					aspect: dimension,
					code: accepted._tag,
					message: accepted.message,
				});
		}
		return { paradigmChanges, failures };
	});

const locutionTypeQuestion = (kind: string) =>
	choice(dutchLocutionType.question, {
		Idiom: dutchLocutionType.idiom,
		...(kind === "VERB"
			? { Collocation: dutchLocutionType.collocation }
			: {}),
		Neither: dutchLocutionType.none,
	});

export const produceDutchLocutionType = (
	context: AspectContext<"nl">,
): Effect.Effect<KnowledgeChange<"nl">[], AspectError> =>
	Effect.gen(function* () {
		const answers = yield* context.ask({
			stage: "locutionType",
			state: judgeState(context),
			questions: {
				locutionType: locutionTypeQuestion(context.lemma.kind),
			},
		});
		const picked = choiceOf(answers, "locutionType").choice;
		return picked === "Neither"
			? []
			: yield* checked(context, "locutionType", picked);
	});

const sayingTypeQuestion = choice(dutchSayingType.question, {
	Proverb: dutchSayingType.proverb,
	WingedWord: dutchSayingType.wingedWord,
});

const attributionPrompt = [
	dutchShared.reading,
	dutchSayingType.attribution,
	dutchSayingType.attributionOutput,
].join("\n");

export const produceDutchSayingType = (
	context: AspectContext<"nl">,
): Effect.Effect<KnowledgeChange<"nl">[], AspectError> =>
	Effect.gen(function* () {
		const answers = yield* context.ask({
			stage: "sayingType",
			state: judgeState(context),
			questions: { sayingType: sayingTypeQuestion },
		});
		const type = choiceOf(answers, "sayingType").choice;
		if (type !== "WingedWord")
			return yield* checked(context, "sayingType", { type });
		const attribution = yield* write(
			context,
			"attribution",
			attributionPrompt,
			{},
			{ type: ["string", "null"] },
			(output) =>
				output === null ? null : textOf("attribution", output),
			{ withSentence: false },
		);
		return yield* checked(context, "sayingType", {
			type,
			...(attribution === null ? {} : { attribution }),
		});
	});

const formulaRoleQuestion = choice(
	dutchFormulaRole.question,
	dutchFormulaRole.options,
);

export const produceDutchFormulaRole = (
	context: AspectContext<"nl">,
): Effect.Effect<KnowledgeChange<"nl">[], AspectError> =>
	Effect.gen(function* () {
		const answers = yield* context.ask({
			stage: "formulaRole",
			state: judgeState(context),
			questions: { formulaRole: formulaRoleQuestion },
		});
		const picked = choiceOf(answers, "formulaRole").choice;
		return picked === "None"
			? []
			: yield* checked(context, "formulaRole", picked);
	});
