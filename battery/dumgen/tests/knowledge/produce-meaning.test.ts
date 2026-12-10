import { expect, test } from "bun:test";
import {
	knowledgeInput,
	knowledgeJev,
	knowledgeLuna,
	knowledgeLunaInput,
	produceOnce,
	texts,
} from "./support.js";

const noun = {
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm: "Strauß",
	coreFeatures: { gender: "Masc" },
};

test("multi-language translations without definition batch into one call, and single-aspect requests stay focused", async () => {
	const multiLuna = knowledgeLuna({
		translations: ({ languages }) => ({
			registerAndTone: "neutral",
			translations: Object.fromEntries(
				(languages ?? []).map((lang) => [
					lang,
					lang === "en" ? texts("bouquet") : texts("букет"),
				]),
			),
		}),
	});
	const multi = await produceOnce(
		{ jev: knowledgeJev().ask, luna: multiLuna.ask },
		knowledgeInput(noun, "💐", "Sie bekam einen Strauß.", ["Strauß"], {
			request: { translations: { en: null, ru: null } },
		}),
	);
	expect(multi.result.failures).toEqual([]);
	expect(multiLuna.sent).toHaveLength(1);
	expect(knowledgeLunaInput(multiLuna.sent[0]?.input).languages).toEqual([
		"en",
		"ru",
	]);
	expect(multi.result.changes).toEqual([
		{
			kind: "Contribute",
			aspect: "translations",
			language: "en",
			value: texts("bouquet"),
		},
		{
			kind: "Contribute",
			aspect: "translations",
			language: "ru",
			value: texts("букет"),
		},
	]);

	// Single translation language without definition uses the focused single-language call.
	const singleLuna = knowledgeLuna({
		translations: {
			registerAndTone: "neutral",
			equivalents: texts("букет"),
		},
	});
	const single = await produceOnce(
		{ jev: knowledgeJev().ask, luna: singleLuna.ask },
		knowledgeInput(noun, "💐", "Sie bekam einen Strauß.", ["Strauß"], {
			request: { translations: { ru: null } },
		}),
	);
	expect(single.result.failures).toEqual([]);
	expect(singleLuna.sent).toHaveLength(1);
	expect(knowledgeLunaInput(singleLuna.sent[0]?.input).language).toBe("ru");
	expect(single.result.changes).toEqual([
		{
			kind: "Contribute",
			aspect: "translations",
			language: "ru",
			value: texts("букет"),
		},
	]);
});
