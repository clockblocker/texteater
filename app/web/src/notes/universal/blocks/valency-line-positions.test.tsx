import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { formFeatures } from "../../../../shared/click-story";
import {
	splitCanonicalForm,
	type ValencyLinePart,
	valencyLineText,
} from "./valency-line";
import { ValencyLineView } from "./valency-line-view";

describe("Case 5A.5 & 5B: Valency Line positions and Click Story voice generalization (#1397)", () => {
	test("renders postpositions (Turkish, Japanese joiner='') and circumpositions (German) with open case names", () => {
		const jaParts: ValencyLinePart[] = [
			{
				part: "Complement",
				complement: {
					kind: "Placeholder",
					marker: null,
					text: "もの",
					after: "を",
					joiner: "",
				},
			},
			{ part: "Head", text: "食べる", prefix: null },
		];
		expect(valencyLineText(jaParts)).toBe("ものを 食べる");
		expect(
			renderToStaticMarkup(<ValencyLineView parts={jaParts} />),
		).toContain("もの");

		const trParts: ValencyLinePart[] = [
			{
				part: "Complement",
				complement: {
					kind: "Case",
					preposition: null,
					case: "Dat",
					token: "bir şeye",
					after: "göre",
				},
			},
		];
		expect(valencyLineText(trParts)).toBe("bir şeye göre");

		const circumParts: ValencyLinePart[] = [
			{
				part: "Complement",
				complement: {
					kind: "Case",
					preposition: null,
					case: "Gen",
					token: "jS",
					before: "um",
					after: "willen",
				},
			},
		];
		expect(valencyLineText(circumParts)).toBe("um jS willen");

		// Open case string (Russian Instrumental) works without German-only case union.
		const ruParts: ValencyLinePart[] = [
			{
				part: "Complement",
				complement: {
					kind: "Case",
					preposition: "с",
					case: "Ins",
					token: "кем-то",
				},
			},
		];
		expect(valencyLineText(ruParts)).toBe("с кем-то");
	});

	test("splitCanonicalForm accepts custom non-Germanic head splitters", () => {
		const split = splitCanonicalForm(
			{
				family: "Locution",
				kind: "VERB",
				canonicalForm: "взять себя в руки",
				coreFeatures: {},
			},
			(lemma) => {
				const [first, ...rest] = lemma.canonicalForm.split(" ");
				return { head: first ?? lemma.canonicalForm, fixed: rest };
			},
		);
		expect(split).toEqual({
			head: "взять",
			fixed: ["себя", "в", "руки"],
		});
	});

	test("click-story formFeatures preserves non-Germanic voices (atomic Cau/CauPass and orthogonal causative+Pass)", () => {
		const lemma = {
			language: "ja",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "食べる",
			coreFeatures: {},
		};
		// Atomic voice: "CauPass" (食べさせられる)
		const atomicCauPass = formFeatures({
			language: "ja",
			grundform: false,
			normalizedSurface: "食べさせられる",
			inflectionalFeatures: {
				tense: "Pres",
				mood: "Ind",
				voice: "CauPass",
			},
			lemma,
		});
		expect(atomicCauPass.verb).toEqual({
			form: "present",
			passive: true,
			voice: "CauPass",
		});

		// Atomic voice: "Cau" (食べさせる)
		const atomicCau = formFeatures({
			language: "ja",
			grundform: false,
			normalizedSurface: "食べさせる",
			inflectionalFeatures: {
				tense: "Pres",
				mood: "Ind",
				voice: "Cau",
			},
			lemma,
		});
		expect(atomicCau.verb).toEqual({
			form: "present",
			passive: false,
			voice: "Cau",
		});

		// Orthogonal causative: "Yes" + voice: "Pass"
		const orthogonal = formFeatures({
			language: "ja",
			grundform: false,
			normalizedSurface: "食べさせられる",
			inflectionalFeatures: {
				tense: "Pres",
				mood: "Ind",
				causative: "Yes",
				voice: "Pass",
			},
			lemma,
		});
		expect(orthogonal.verb).toEqual({
			form: "present",
			passive: true,
			voice: "CauPass",
		});
	});
});
