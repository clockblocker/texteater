/**
 * Dutch single-word Source (ADR 0050, ADR 0036): jev judges the formation
 * (`Participle` for ADJ, `Conversion`, `Clipping`, `Acronym`, `None`, or
 * `Unresolved`), Luna writes the source verb or base, code checks Dutch
 * orthography/letter rules, and jev confirms the claim.
 */
import { isRecord } from "common-utils";
import { dutchInseparablePrefixes } from "dumcorpus/inventories";
import { foldCase, normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { choice, choiceOf } from "../../segment/ask.js";
import {
	type AspectContext,
	type AspectError,
	checked,
	judgeState,
	KnowledgeUnresolved,
	unusable,
	write,
} from "../context.js";
import type { KnowledgeChange } from "../types.js";
import { dutchShared } from "./prompts.js";
import { withoutDutchReflexive } from "./relations.js";
import { dutchFormation, dutchParticiple } from "./structure-prompts.js";

const plain = (word: string) =>
	foldCase(word, "nl")
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replace(/[^\p{L}]/gu, "");

const dutchDerivationalSuffixes = [
	"ing",
	"heid",
	"teit",
	"iteit",
	"schap",
	"dom",
	"nis",
	"sel",
	"lijk",
	"baar",
	"zaam",
	"loos",
	"isch",
	"ig",
	"etje",
	"tje",
	"pje",
	"kje",
	"je",
] as const;

function stemOf(form: string, kind: string): string {
	const word = plain(form);
	if (kind !== "VERB") return word;
	if (word.endsWith("en") && word.length > 3) return word.slice(0, -2);
	if (word.endsWith("n") && word.length > 2) return word.slice(0, -1);
	return word;
}

function affixed(longer: string, shorter: string): boolean {
	if (
		dutchDerivationalSuffixes.some(
			(suffix) => longer === `${shorter}${suffix}`,
		)
	)
		return true;
	for (const prefix of [...dutchInseparablePrefixes, "on"]) {
		if (longer === `${prefix}${shorter}`) return true;
	}
	return false;
}

function isDutchConversionOf(
	word: string,
	kind: string,
	base: { readonly canonicalForm: string; readonly kind: string },
): boolean {
	if (base.kind === kind) return false;
	const stem = stemOf(word, kind);
	const baseStem = stemOf(base.canonicalForm, base.kind);
	return (
		stem.length >= 2 &&
		baseStem.length >= 2 &&
		stem[0] === baseStem[0] &&
		!affixed(stem, baseStem) &&
		!affixed(baseStem, stem)
	);
}

function inOrder(letters: string, text: string): boolean {
	let at = 0;
	for (const letter of letters) {
		at = text.indexOf(letter, at);
		if (at < 0) return false;
		at++;
	}
	return true;
}

function isDutchShorteningOf(
	word: string,
	kind: string,
	base: { readonly canonicalForm: string; readonly kind: string },
): boolean {
	if (base.kind !== kind) return false;
	const short = plain(word);
	const long = plain(base.canonicalForm);
	// Dutch clippings may respell long /i/ as `ie` (`bieb` ← `bibliotheek`).
	const phonetic = (s: string) => s.replace(/ie/gu, "i");
	return (
		short.length >= 2 &&
		short.length < long.length &&
		((short[0] === long[0] &&
			(inOrder(short, long) ||
				inOrder(phonetic(short), phonetic(long)))) ||
			long.endsWith(short))
	);
}

const formationQuestion = (kind: string) =>
	choice(dutchFormation.question, {
		...(kind === "ADJ" ? { Participle: dutchFormation.Participle } : {}),
		Conversion: dutchFormation.Conversion,
		Clipping: dutchFormation.Clipping,
		Acronym: dutchFormation.Acronym,
		None: dutchFormation.None,
		Unresolved: dutchFormation.Unresolved,
	});

const directionQuestion = choice(dutchFormation.directionQuestion, {
	Formed: dutchFormation.Formed,
	Reverse: dutchFormation.Reverse,
	Neither: dutchFormation.Neither,
});

const shorteningQuestion = choice(dutchFormation.shorteningQuestion, {
	Short: dutchFormation.Short,
	NotShort: dutchFormation.NotShort,
});

const basePrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	dutchFormation.base,
].join("\n");

const baseKinds = ["NOUN", "VERB", "ADJ", "ADV", "PROPN", "NUM"] as const;

const baseSchema = {
	type: "object",
	properties: {
		base: { type: ["string", "null"] },
		kind: { type: "string", enum: baseKinds },
	},
	required: ["base"],
	additionalProperties: false,
} as const;

function baseOf(
	output: unknown,
): Dumrel.UnitShadow | null | ReturnType<typeof unusable> {
	if (isRecord(output) && output.base === null) return null;
	const rawKind = isRecord(output) ? output.kind : undefined;
	const kind = baseKinds.find((known) => known === rawKind);
	const base = isRecord(output) ? output.base : undefined;
	if (typeof base !== "string" || base.trim() === "" || kind === undefined)
		return unusable(
			"sourceBase",
			`Luna wrote no usable Dutch base: ${JSON.stringify(output).slice(0, 120)}`,
		);
	const canonicalForm = withoutDutchReflexive(normalizeForm(base));
	if (kind === "PROPN") {
		return {
			language: "nl",
			family: "Lexeme",
			kind,
			canonicalForm,
		};
	}
	return {
		language: "nl",
		family: /\s/u.test(canonicalForm) ? "Locution" : "Lexeme",
		kind,
		canonicalForm,
	};
}

const participlePrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	dutchParticiple.task,
	dutchParticiple.reflexive,
	dutchParticiple.parts,
	dutchParticiple.none,
].join("\n");

const nullableString = { type: ["string", "null"] } as const;
const participleSchema = {
	type: "object",
	properties: {
		verb: nullableString,
		separablePrefix: nullableString,
		participle: nullableString,
	},
	required: ["verb"],
	additionalProperties: false,
} as const;

type ParticipleDraft = {
	readonly verb: string;
	readonly separablePrefix: string | null;
	readonly participle: string;
};

function participleDraftOf(
	output: unknown,
): ParticipleDraft | null | undefined {
	if (!isRecord(output)) return undefined;
	if (output.verb === null) return null;
	const { verb, separablePrefix } = output;
	const participleForm = output.participle;
	if (
		typeof verb !== "string" ||
		typeof participleForm !== "string" ||
		(separablePrefix !== null && typeof separablePrefix !== "string")
	)
		return undefined;
	const infinitive = withoutDutchReflexive(normalizeForm(verb));
	const named =
		separablePrefix === null ? null : normalizeForm(separablePrefix);
	const prefix =
		named !== null && dutchInseparablePrefixes.has(named) ? null : named;
	if (
		!/^\p{Ll}+$/u.test(infinitive) ||
		(prefix !== null &&
			(prefix === "" ||
				!infinitive.startsWith(prefix) ||
				infinitive === prefix))
	)
		return undefined;
	return {
		verb: infinitive,
		separablePrefix: prefix,
		participle: normalizeForm(participleForm),
	};
}

function isDutchParticipleOf(
	adjective: string,
	draft: Pick<ParticipleDraft, "verb" | "participle">,
): "Present" | "Past" | undefined {
	const folded = foldCase(adjective, "nl");
	if (foldCase(`${draft.verb}d`, "nl") === folded) return "Present";
	if (foldCase(draft.participle, "nl") === folded) return "Past";
	return undefined;
}

const participleQuestions = {
	form: choice(dutchParticiple.formQuestion, {
		Participle: dutchParticiple.formYes,
		NotParticiple: dutchParticiple.formNo,
		Unresolved: dutchParticiple.unsure,
	}),
	meaning: choice(dutchParticiple.meaningQuestion, {
		Verbal: dutchParticiple.verbal,
		Drifted: dutchParticiple.drifted,
		Unresolved: dutchParticiple.unsure,
	}),
};

const produceDutchParticipleSource = (
	context: AspectContext<"nl">,
): Effect.Effect<KnowledgeChange<"nl">[], AspectError> =>
	Effect.gen(function* () {
		const draft = yield* write(
			context,
			"participleSource",
			participlePrompt,
			{},
			participleSchema,
			(output) => {
				const parsed = participleDraftOf(output);
				return parsed === undefined
					? unusable(
							"participleSource",
							`Luna named no usable Dutch source verb: ${JSON.stringify(output).slice(0, 120)}`,
						)
					: parsed;
			},
		);
		const adjective = context.lemma.canonicalForm;
		const form =
			draft === null ? undefined : isDutchParticipleOf(adjective, draft);
		if (draft === null || form === undefined) {
			context.log.event({
				name: "NoParticipleSource",
				data: draft === null ? null : { ...draft },
			});
			return [];
		}
		const target: Dumling.Lemma<"nl", "Lexeme", "VERB"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: draft.verb,
			coreFeatures: { hasSepPrefix: draft.separablePrefix },
		};
		const answers = yield* context.ask({
			stage: "participleJudgment",
			state: judgeState(context, {
				adjective,
				verb: target.canonicalForm,
			}),
			questions:
				form === "Present"
					? { meaning: participleQuestions.meaning }
					: participleQuestions,
		});
		const verdict =
			form === "Present"
				? "Participle"
				: choiceOf(answers, "form").choice;
		const meaning = choiceOf(answers, "meaning").choice;
		if (verdict === "NotParticiple") {
			context.log.event({
				name: "RejectedParticipleSource",
				data: { verb: draft.verb },
			});
			return [];
		}
		if (verdict !== "Participle" || meaning === "Unresolved")
			return yield* new KnowledgeUnresolved({
				message: "jev left the participle's form or meaning undecided",
			});
		return yield* checked(context, "source", { target, meaning });
	});

const produceBaseSource = (
	context: AspectContext<"nl">,
	word: string,
	type: "Conversion" | "Clipping" | "Acronym",
): Effect.Effect<KnowledgeChange<"nl">[], AspectError> =>
	Effect.gen(function* () {
		const shortening = type !== "Conversion";
		const target = yield* write(
			context,
			"sourceBase",
			basePrompt,
			{ formation: type },
			baseSchema,
			baseOf,
		);
		const { kind } = context.lemma;
		const fits =
			target !== null &&
			(shortening
				? isDutchShorteningOf(word, kind, target)
				: isDutchConversionOf(word, kind, target));
		if (target === null || !fits) {
			context.log.event({
				name: "RejectedSource",
				data: { type, base: target?.canonicalForm ?? null },
			});
			if (shortening)
				return yield* new KnowledgeUnresolved({
					message: `The ${type} has no base its letters fit`,
				});
			return [];
		}
		const answers = yield* context.ask({
			stage: "sourceJudgment",
			state: judgeState(context, { word, base: target.canonicalForm }),
			questions: shortening
				? { shortening: shorteningQuestion }
				: { direction: directionQuestion },
		});
		if (shortening) {
			if (choiceOf(answers, "shortening").choice !== "Short")
				return yield* new KnowledgeUnresolved({
					message: `jev doesn't confirm ${word} as short for ${target.canonicalForm}`,
				});
		} else if (choiceOf(answers, "direction").choice !== "Formed") {
			context.log.event({
				name: "RejectedSource",
				data: { type, base: target.canonicalForm },
			});
			return [];
		}
		return yield* checked(context, "source", { target });
	});

export const produceDutchSource = (
	context: AspectContext<"nl">,
): Effect.Effect<KnowledgeChange<"nl">[], AspectError> =>
	Effect.gen(function* () {
		const word = context.lemma.canonicalForm;
		if (/\s/u.test(word)) return [];
		const answers = yield* context.ask({
			stage: "sourceFormation",
			state: judgeState(context),
			questions: { formation: formationQuestion(context.lemma.kind) },
		});
		const type = choiceOf(answers, "formation").choice;
		switch (type) {
			case "None":
				return [];
			case "Participle":
				return yield* produceDutchParticipleSource(context);
			case "Conversion":
			case "Clipping":
			case "Acronym":
				return yield* produceBaseSource(context, word, type);
			default:
				return yield* new KnowledgeUnresolved({
					message: "jev left the Dutch word's formation undecided",
				});
		}
	});
