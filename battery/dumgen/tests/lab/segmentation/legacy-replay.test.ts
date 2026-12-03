import { expect, test } from "bun:test";
import * as Effect from "effect/Effect";
import { z } from "zod";
import {
	productionUnitSettings,
	segmentGermanUnits,
} from "../../../lab/segmentation/de/legacy/units.js";
import type { Answer, Ask } from "../../../src/segment/ask.js";
import {
	checkedRouteKey,
	keyOf,
	routeForKey,
} from "../../../src/segment/de/routes.js";
import { writtenGermanSegments } from "../../../src/segment/de/segments.js";
import wirGehenLos from "../../segment/fixtures/in-units-lab-answers/wir-gehen-los-wenn-der-regen-aufhoert.json";
import wirSolltenDas from "../../segment/fixtures/in-units-lab-answers/wir-sollten-das-in-betracht-ziehen.json";
import woKommstDu from "../../segment/fixtures/in-units-lab-answers/wo-kommst-du-her.json";
import zeitIstGeld from "../../segment/fixtures/in-units-lab-answers/zeit-ist-geld.json";
import memberChecks from "../../segment/fixtures/in-units-member-check-answers.json";

const fixture = {
	recordedFrom: wirGehenLos.recordedFrom,
	sentences: [wirGehenLos, wirSolltenDas, woKommstDu, zeitIstGeld],
};

const probabilities = z.record(z.string(), z.number());
const answer = z.discriminatedUnion("type", [
	z.object({ type: z.literal("noul"), noul: z.number() }),
	z.object({
		type: z.literal("choice"),
		choice: z.string(),
		confidence: z.number(),
		probabilities,
	}),
	z.object({
		type: z.literal("score"),
		score: z.number(),
		confidence: z.number(),
		probabilities,
	}),
]) satisfies z.ZodType<Answer>;

const recorded = z
	.object({
		recordedFrom: z.object({ model: z.string() }),
		sentences: z.array(
			z.object({
				text: z.string(),
				calls: z.array(
					z.object({
						stage: z.string(),
						answers: z.record(z.string(), answer),
					}),
				),
				units: z.array(
					z.object({
						segments: z.array(z.number()),
						route: z
							.object({ family: z.string(), kind: z.string() })
							.transform((route) =>
								routeForKey(checkedRouteKey(keyOf(route))),
							),
					}),
				),
			}),
		),
	})
	.parse({
		...fixture,
		sentences: fixture.sentences.map((sentence) => ({
			...sentence,
			calls: [
				...sentence.calls,
				...(memberChecks.sentences.find(
					(added) => added.text === sentence.text,
				)?.calls ?? []),
			],
		})),
	});

test("cached #762 lab answers replay through the legacy German unit stage", async () => {
	const identities: unknown[] = [];
	for (const sentence of recorded.sentences) {
		const { calls } = sentence;
		const sent: string[] = [];
		const ask: Ask = ({ stage, questions }) =>
			Effect.sync(() => {
				sent.push(stage);
				const stages = stage.split("+");
				return Object.fromEntries(
					Object.keys(questions).map((id) => {
						const found = calls.find(
							(call) =>
								stages.includes(call.stage) &&
								id in call.answers,
						)?.answers[id];
						if (!found)
							throw Error(`No recorded ${stage} answer ${id}`);
						return [id, found];
					}),
				);
			});
		const cut = writtenGermanSegments(sentence.text);
		const result = await Effect.runPromise(
			segmentGermanUnits(cut, ask, productionUnitSettings),
		);
		expect(result.degraded).toEqual([]);
		expect(
			result.units.map(({ identity: _identity, ...unit }) => unit),
		).toEqual([...sentence.units]);
		identities.push(
			...result.units.flatMap((unit) =>
				unit.identity
					? [
							{
								word: unit.segments
									.map((index) => cut.segments[index]?.text)
									.join(" "),
								route:
									unit.route === "Unresolved"
										? unit.route
										: unit.route.kind,
								identity: unit.identity,
							},
						]
					: [],
			),
		);
		expect(sent.flatMap((stage) => stage.split("+")).sort()).toEqual(
			calls.map(({ stage }) => stage).sort(),
		);
	}
	expect(identities).toEqual([
		{
			word: "Wir",
			route: "PRON",
			identity: { kind: "PRON", canonicalForm: "wir", pronType: "Prs" },
		},
		{
			word: "Wir",
			route: "PRON",
			identity: { kind: "PRON", canonicalForm: "wir", pronType: "Prs" },
		},
		{
			word: "das",
			route: "PRON",
			identity: { kind: "PRON", canonicalForm: "das", pronType: "Dem" },
		},
		{
			word: "du",
			route: "PRON",
			identity: { kind: "PRON", canonicalForm: "du", pronType: "Prs" },
		},
	]);
});
