import { describe, expect, test } from "bun:test";
import { testEffect } from "common-utils/effect-test";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import type { LunaAsk, LunaRequest, LunaResponse } from "../src/luna.js";
import { operations } from "../src/operations.js";
import type { JevAsk } from "../src/segment/jev.js";
import {
	knowledgeInput,
	knowledgeJev,
	knowledgeLuna,
	produceOnce,
} from "./knowledge/support.js";
import { liveOver } from "./live-over.js";

const unusedJev: JevAsk = async () => {
	throw new Error("Should not call Jev");
};

const unusedLuna: LunaAsk = async () => {
	throw new Error("Should not call Luna");
};

function fakeLuna(output: unknown | ((request: LunaRequest) => unknown)): {
	readonly ask: LunaAsk;
	readonly sent: LunaRequest[];
} {
	const sent: LunaRequest[] = [];
	const ask: LunaAsk = async (request): Promise<LunaResponse> => {
		sent.push(request);
		return {
			output: typeof output === "function" ? output(request) : output,
		};
	};
	return { ask, sent };
}

describe("ADR 0059: Dumgen relations, open-route pragmatics, shadow promotion, and explain.contrast", () => {
	test("relations uses Neither instead of bare None and allows same-Lemma VERB causativeOf candidates", async () => {
		const jev = knowledgeJev((id) => {
			if (id === "relation_0")
				return { choice: "causativeOf", confidence: 0.92 };
			if (id === "kind_0") return "VERB";
			return undefined;
		});
		const luna = knowledgeLuna({ relationCandidates: ["hängen"] });
		const { result } = await produceOnce(
			{ jev: jev.ask, luna: luna.ask },
			knowledgeInput(
				{
					family: "Lexeme",
					kind: "VERB",
					canonicalForm: "hängen",
					coreFeatures: { hasSepPrefix: null },
				},
				"🖼",
				"Sie hängt das Bild an die Wand.",
				["hängt"],
				{
					request: {
						semanticRelations: {
							causativeOf: null,
							converse: null,
						},
					},
				},
			),
		);
		expect(result.failures).toEqual([]);
		expect(result.pendingRelations).toEqual([
			{
				relation: "causativeOf",
				target: {
					language: "de",
					family: "Lexeme",
					kind: "VERB",
					canonicalForm: "hängen",
				},
			},
		]);
		const relQuestion = jev.sent[0]?.questions.relation_0;
		expect(relQuestion?.type).toBe("choice");
		if (relQuestion?.type === "choice") {
			expect(Object.keys(relQuestion.criteria ?? {})).toContain(
				"Neither",
			);
			expect(Object.keys(relQuestion.criteria ?? {})).not.toContain(
				"None",
			);
		}
	});

	test("open-route pragmatics judges register, attitude, and variety in one batched Jev call", async () => {
		const jev = knowledgeJev((id) => {
			if (id === "register")
				return { choice: "Colloquial", confidence: 0.91 };
			if (id === "attitude")
				return { choice: "Pejorative", confidence: 0.86 };
			if (id === "variety") return { choice: "AT", confidence: 0.88 };
			return undefined;
		});
		const luna = knowledgeLuna({});
		const { result } = await produceOnce(
			{ jev: jev.ask, luna: luna.ask },
			knowledgeInput(
				{
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "Balg",
					coreFeatures: { gender: "Neut" },
				},
				"😤",
				"Das kleine Balg schreit wieder.",
				["Balg"],
				{
					request: {
						register: null,
						attitude: null,
						variety: null,
					},
				},
			),
		);
		expect(result.failures).toEqual([]);
		expect(jev.stages()).toEqual(["pragmatics"]);
		expect(result.changes).toEqual([
			{ kind: "Contribute", aspect: "register", value: "Colloquial" },
			{ kind: "Contribute", aspect: "attitude", value: "Pejorative" },
			{ kind: "Contribute", aspect: "variety", value: ["AT"] },
		]);
	});

	testEffect(
		"explain.contrast short-circuits at $0 when matchingGuideId is provided",
		() =>
			Effect.gen(function* () {
				const luna = fakeLuna({});
				const result = yield* operations.explain
					.contrast({
						language: "de",
						into: "en",
						matchingGuideId: "de/stellen-stehen",
						entries: [
							{
								readingKey: "de:stellen:1",
								canonicalForm: "stellen",
							},
							{
								readingKey: "de:stehen:1",
								canonicalForm: "stehen",
							},
						],
					})
					.pipe(
						Effect.provide(
							liveOver({ jev: unusedJev, luna: luna.ask }),
						),
					);
				expect(result).toEqual({
					kind: "LinkedGuide",
					guideId: "de/stellen-stehen",
				});
				expect(luna.sent).toHaveLength(0);
			}),
	);

	testEffect(
		"explain.contrast produces validated structured distinctions and minimal pairs",
		() =>
			Effect.gen(function* () {
				const luna = fakeLuna({
					headline: "legen vs. liegen: placing vs. resting flat",
					summary:
						"legen is transitive (action + Accusative), liegen is intransitive (state + Dative).",
					items: [
						{
							readingKey: "de:legen:1",
							coreDistinction:
								"Transitive causative action: placing something horizontally.",
							valencyNote: "Governs Accusative + directional PP.",
						},
						{
							readingKey: "de:liegen:1",
							coreDistinction:
								"Intransitive stative posture: resting horizontally.",
							valencyNote: "Governs locative Dative PP.",
						},
					],
					valencyComparison:
						"Switch from Accusative (wohin?) with legen to Dative (wo?) with liegen.",
					minimalPairs: [
						{
							readingKey: "de:legen:1",
							sentence: "Ich lege das Buch auf den Tisch.",
							translation: "I put the book onto the table.",
							highlight: "lege",
						},
						{
							readingKey: "de:liegen:1",
							sentence: "Das Buch liegt auf dem Tisch.",
							translation: "The book is lying on the table.",
							highlight: "liegt",
						},
					],
				});
				const result = yield* operations.explain
					.contrast({
						language: "de",
						into: "en",
						entries: [
							{
								readingKey: "de:legen:1",
								canonicalForm: "legen",
							},
							{
								readingKey: "de:liegen:1",
								canonicalForm: "liegen",
							},
						],
					})
					.pipe(
						Effect.provide(
							liveOver({ jev: unusedJev, luna: luna.ask }),
						),
					);
				expect(result.kind).toBe("Contrasted");
				if (result.kind === "Contrasted") {
					expect(result.items).toHaveLength(2);
					expect(result.minimalPairs[0]?.highlight).toBe("lege");
				}
			}),
	);

	testEffect(
		"knowledge.verifyShadowPromotions verifies candidate pairs in one batched Jev call and enforces K=10 cap",
		() =>
			Effect.gen(function* () {
				const jev = knowledgeJev((id) => {
					if (id === "pair_0")
						return { choice: "Promote", confidence: 0.94 };
					if (id === "pair_1")
						return { choice: "Reject", confidence: 0.89 };
					return undefined;
				});
				const decisions = yield* operations.knowledge
					.verifyShadowPromotions({
						language: "de",
						pairs: [
							{
								id: "p1",
								relation: "causativeOf",
								source: {
									canonicalForm: "legen",
									emojiDescription: "📥",
									kind: "VERB",
								},
								candidate: {
									readingKey: "de:liegen:🛋",
									canonicalForm: "liegen",
									emojiDescription: "🛋",
									kind: "VERB",
									valency: ["auf + Dat"],
								},
							},
							{
								id: "p2",
								relation: "synonym",
								source: {
									canonicalForm: "Sparkasse",
									emojiDescription: "🏦",
									kind: "NOUN",
								},
								candidate: {
									readingKey: "de:Bank:🪑",
									canonicalForm: "Bank",
									emojiDescription: "🪑",
									kind: "NOUN",
									paradigmForms: ["Bänke"],
								},
							},
						],
					})
					.pipe(
						Effect.provide(
							liveOver({ jev: jev.ask, luna: unusedLuna }),
						),
					);
				expect(jev.sent).toHaveLength(1);
				expect(decisions).toEqual([
					{
						id: "p1",
						readingKey: "de:liegen:🛋",
						decision: "Promote",
						confidence: 0.94,
					},
					{
						id: "p2",
						readingKey: "de:Bank:🪑",
						decision: "Reject",
						confidence: 0.89,
					},
				]);

				const overflowPairs = Array.from({ length: 11 }, (_, i) => ({
					id: `p${i}`,
					relation: "synonym" as const,
					source: { canonicalForm: "A", kind: "NOUN" },
					candidate: {
						readingKey: `k${i}`,
						canonicalForm: "B",
						kind: "NOUN",
					},
				}));
				const exit = yield* operations.knowledge
					.verifyShadowPromotions({
						language: "de",
						pairs: overflowPairs,
					})
					.pipe(
						Effect.provide(
							liveOver({ jev: jev.ask, luna: unusedLuna }),
						),
						Effect.exit,
					);
				expect(Exit.isFailure(exit)).toBe(true);
				if (Exit.isFailure(exit)) {
					expect(Cause.hasDies(exit.cause)).toBe(true);
				}
			}),
	);
});
