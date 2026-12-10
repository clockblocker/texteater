import { describe, expect, test } from "bun:test";
import { detectGermanCorrelateHint } from "../../src/knowledge/de/valency.js";
import { valencyExamples } from "../../src/knowledge/de/valency-prompts.js";
import {
	knowledgeInput,
	knowledgeJev,
	knowledgeLuna,
	produceOnce,
} from "./support.js";

describe("German valency correlate hint and auf dass example", () => {
	test("valencyExamples includes 'N sich(A) auf dass' on gold-disjoint freuen 🪞😊", () => {
		expect(valencyExamples).toContainEqual({
			lemma: "freuen",
			emoji: "🪞😊",
			verb: true,
			pattern: "N sich(A) auf dass",
		});
	});

	test("detectGermanCorrelateHint triggers on post-comma correlated clauses (dass, ob, w, zu+Inf)", () => {
		const dassHint = detectGermanCorrelateHint(
			"<TARGET>Mach</TARGET> <TARGET>dich</TARGET> darauf <TARGET>gefasst</TARGET>, dass du etwas findest.",
		);
		expect(dassHint).toContain("darauf");
		expect(dassHint).toContain("auf dass");

		const obHint = detectGermanCorrelateHint(
			"Er <TARGET>achtet</TARGET> darauf, ob alle da sind.",
		);
		expect(obHint).toContain("darauf");
		expect(obHint).toContain("auf ob");

		const wHint = detectGermanCorrelateHint(
			"Es <TARGET>kommt</TARGET> darauf <TARGET>an</TARGET>, wie viel Zeit wir haben.",
		);
		expect(wHint).toContain("darauf");
		expect(wHint).toContain("auf w");

		const zuHint = detectGermanCorrelateHint(
			"Sie <TARGET>freut</TARGET> <TARGET>sich</TARGET> darauf, dich bald wiederzusehen.",
		);
		expect(zuHint).toContain("darauf");
		expect(zuHint).toContain("auf zu+Inf");
	});

	test("detectGermanCorrelateHint does NOT fire on plain anaphoric or coordinated/non-correlate clauses", () => {
		expect(
			detectGermanCorrelateHint("Ich <TARGET>warte</TARGET> darauf."),
		).toBeUndefined();
		expect(
			detectGermanCorrelateHint(
				"Ich <TARGET>warte</TARGET> darauf, aber er kommt nicht.",
			),
		).toBeUndefined();
		expect(
			detectGermanCorrelateHint(
				"Ich <TARGET>warte</TARGET> darauf, weil er spät ist.",
			),
		).toBeUndefined();
		expect(
			detectGermanCorrelateHint(
				"Ich <TARGET>warte</TARGET> darauf, und ich bleibe hier.",
			),
		).toBeUndefined();
	});

	test("extractGermanValencyPattern attaches correlateHint to Luna input only when detected", async () => {
		const gefasstMachen = {
			family: "Locution",
			kind: "VERB",
			canonicalForm: "gefasst machen",
			coreFeatures: {},
		};
		const withCorrelate = knowledgeLuna({
			valency: "N sich(A) auf dass",
		});
		const correlated = await produceOnce(
			{ jev: knowledgeJev().ask, luna: withCorrelate.ask },
			knowledgeInput(
				gefasstMachen,
				"🪞⚠",
				"Mach dich darauf gefasst, dass du etwas findest.",
				["Mach", "dich", "gefasst"],
				{
					request: { valency: null },
					valencyEvidence: [
						{
							member: 1,
							complement: {
								kind: "Reflexive",
								governedCase: "Acc",
							},
							realizedCase: "Acc",
						},
					],
				},
			),
		);
		expect(correlated.result.failures).toEqual([]);
		expect(withCorrelate.sent[0]?.input).toHaveProperty(
			"correlateHint",
			expect.stringContaining("auf dass"),
		);

		const plainLuna = knowledgeLuna({ valency: "N auf A" });
		await produceOnce(
			{ jev: knowledgeJev().ask, luna: plainLuna.ask },
			knowledgeInput(
				{
					family: "Lexeme",
					kind: "VERB",
					canonicalForm: "warten",
					coreFeatures: { hasSepPrefix: null },
				},
				"⏳",
				"Ich warte darauf.",
				["warte"],
				{ request: { valency: null } },
			),
		);
		expect(plainLuna.sent[0]?.input).not.toHaveProperty("correlateHint");
	});
});
