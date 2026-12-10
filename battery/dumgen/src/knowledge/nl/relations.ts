/**
 * Dutch Semantic Relations: Luna lists flat Dutch candidate headwords
 * (stripping leading `zich` on non-Sayings), and jev judges each candidate's
 * relation and Kind in one batched call, keeping at most three claims per
 * relation ranked by confidence.
 */
import type { EntryType, Question } from "@typesafe-ai/sdk";
import { foldCase, normalizeForm } from "dumling";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { choice, choiceOf } from "../../segment/ask.js";
import {
	type AspectContext,
	type AspectError,
	judgeState,
	textsOf,
	write,
} from "../context.js";
import type { PendingRelation } from "../types.js";
import {
	dutchKindDefinitions,
	dutchRelationCandidates,
	dutchRelationDefinitions,
	dutchRelationJudgment,
	dutchShared,
} from "./prompts.js";

const candidatePrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	dutchRelationCandidates.task,
	dutchRelationCandidates.whole,
	dutchRelationCandidates.output,
].join("\n");

const maxCandidates = 12;
const maxPerRelation = 3;

type KindName = keyof typeof dutchKindDefinitions;

const lexemeKinds = [
	"NOUN",
	"PROPN",
	"VERB",
	"ADJ",
	"ADV",
	"ADP",
	"CCONJ",
	"SCONJ",
	"INTJ",
	"NUM",
	"PRON",
	"DET",
] as const satisfies readonly KindName[];

const locutionKinds = [
	"NOUN",
	"VERB",
	"ADJ",
	"ADV",
	"ADP",
	"CCONJ",
	"SCONJ",
	"INTJ",
	"NUM",
	"PRON",
	"DET",
] as const satisfies readonly KindName[];

const kindsByFamily: Readonly<Record<string, readonly KindName[]>> = {
	Lexeme: lexemeKinds,
	Locution: locutionKinds,
};

/** Strips a leading Dutch reflexive `zich ` from a verbal candidate headword. */
export function withoutDutchReflexive(candidate: string): string {
	return candidate.replace(/^zich\s+/iu, "").trim();
}

function shadowOf(
	family: "Lexeme" | "Locution" | "Saying",
	kind: string,
	canonicalForm: string,
): PendingRelation<"nl">["target"] | undefined {
	if (family === "Saying")
		return kind === "Saying"
			? { language: "nl", family, kind, canonicalForm }
			: undefined;
	if (family === "Lexeme") {
		const known = lexemeKinds.find((entry) => entry === kind);
		return known && { language: "nl", family, kind: known, canonicalForm };
	}
	const known = locutionKinds.find((entry) => entry === kind);
	return known && { language: "nl", family, kind: known, canonicalForm };
}

function candidateFamily(
	sourceFamily: string,
	candidate: string,
): "Lexeme" | "Locution" | "Saying" {
	if (sourceFamily === "Saying") return "Saying";
	return candidate.split(/\s+/u).length === 1 ? "Lexeme" : "Locution";
}

function relationQuestion(
	candidate: string,
	relations: readonly Dumrel.DirectSemanticRelation[],
): Question {
	return choice(
		{ question: dutchRelationJudgment.relation, candidate },
		{
			...Object.fromEntries(
				relations.map((relation) => [relation, null]),
			),
			Neither: dutchRelationJudgment.none,
			Unsure: dutchRelationJudgment.unsure,
		},
	);
}

function kindQuestion(
	candidate: string,
	family: "Lexeme" | "Locution",
): Question {
	return choice(
		{ question: dutchRelationJudgment.kind, candidate, family },
		{
			...Object.fromEntries(
				(kindsByFamily[family] ?? []).map((kind) => [kind, null]),
			),
			OtherFamily: dutchRelationJudgment.otherFamily,
		},
	);
}

function judgmentState(
	context: AspectContext<"nl">,
	candidates: readonly string[],
	relations: readonly Dumrel.DirectSemanticRelation[],
	families: ReadonlySet<string>,
): Readonly<Record<string, EntryType>> {
	const kinds = [
		...new Set(
			[...families].flatMap((family) => kindsByFamily[family] ?? []),
		),
	];
	return judgeState(context, {
		policy: dutchRelationJudgment.policy,
		candidates: [...candidates],
		relations: Object.fromEntries(
			relations.map((relation) => [
				relation,
				dutchRelationDefinitions[relation],
			]),
		),
		...(kinds.length > 0
			? {
					kinds: Object.fromEntries(
						kinds.map((kind) => [kind, dutchKindDefinitions[kind]]),
					),
				}
			: {}),
	});
}

type Claim = {
	readonly relation: Dumrel.DirectSemanticRelation;
	readonly target: PendingRelation<"nl">["target"];
	readonly confidence: number;
};

export const produceDutchRelations = (
	context: AspectContext<"nl">,
	relations: readonly Dumrel.DirectSemanticRelation[],
): Effect.Effect<PendingRelation<"nl">[], AspectError> =>
	Effect.gen(function* () {
		const source = context.lemma;
		const written = yield* write(
			context,
			"relationCandidates",
			candidatePrompt,
			{ relations: [...relations] },
			{
				type: "array",
				items: { type: "string", minLength: 1 },
				maxItems: maxCandidates,
			},
			(output) => textsOf("relationCandidates", output, maxCandidates),
		);
		const allowsSameLemma =
			source.family === "Lexeme" &&
			source.kind === "VERB" &&
			relations.some(
				(relation) =>
					relation === "causativeOf" ||
					relation === "passiveOf" ||
					relation === "converse",
			);
		const candidates = [
			...new Map(
				written
					.map(normalizeForm)
					.map((candidate) =>
						source.family === "Saying"
							? candidate
							: withoutDutchReflexive(candidate),
					)
					.filter(
						(candidate) =>
							candidate !== "" &&
							(allowsSameLemma ||
								foldCase(candidate, "nl") !==
									foldCase(source.canonicalForm, "nl")),
					)
					.map((candidate) => [foldCase(candidate, "nl"), candidate]),
			).values(),
		];
		if (candidates.length === 0) return [];
		const families = candidates.map((candidate) =>
			candidateFamily(source.family, candidate),
		);
		const questions: Record<string, Question> = {};
		for (const [index, candidate] of candidates.entries()) {
			questions[`relation_${index}`] = relationQuestion(
				candidate,
				relations,
			);
			const family = families[index];
			if (family === "Lexeme" || family === "Locution")
				questions[`kind_${index}`] = kindQuestion(candidate, family);
		}
		const answers = yield* context.ask({
			stage: "relationJudgment",
			state: judgmentState(
				context,
				candidates,
				relations,
				new Set(families.filter((family) => family !== "Saying")),
			),
			questions,
		});
		const claims: Claim[] = [];
		const rejected: {
			candidate: string;
			relation: string;
			kind?: string;
		}[] = [];
		for (const [index, candidate] of candidates.entries()) {
			const answer = choiceOf(answers, `relation_${index}`);
			const family = families[index] ?? "Lexeme";
			const kind =
				family === "Saying"
					? "Saying"
					: choiceOf(answers, `kind_${index}`).choice;
			const relation = relations.find(
				(requested) => requested === answer.choice,
			);
			const self =
				family === source.family &&
				kind === source.kind &&
				foldCase(candidate, "nl") ===
					foldCase(source.canonicalForm, "nl") &&
				!(
					relation === "causativeOf" ||
					relation === "passiveOf" ||
					relation === "converse"
				);
			const target = shadowOf(family, kind, candidate);
			if (relation === undefined || target === undefined || self) {
				rejected.push({ candidate, relation: answer.choice, kind });
				continue;
			}
			claims.push({ relation, target, confidence: answer.confidence });
		}
		if (rejected.length > 0)
			context.log.event({
				name: "RejectedRelationCandidates",
				data: { rejected },
			});
		return relations.flatMap((relation) =>
			claims
				.filter((claim) => claim.relation === relation)
				.sort((left, right) => right.confidence - left.confidence)
				.slice(0, maxPerRelation)
				.map(
					({ target }): PendingRelation<"nl"> => ({
						relation,
						target,
					}),
				),
		);
	});
