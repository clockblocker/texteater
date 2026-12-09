import { describe, expect, test } from "bun:test";
import {
	expletiveSlotFromFiniteSurfaces,
	expletiveSlotFromValency,
	expletiveSlotOf,
} from "../shared/expletive-slot";

const deVerb = (canonicalForm: string) => ({
	language: "de",
	kind: "VERB",
	canonicalForm,
});

describe("expletiveSlot derivation", () => {
	test("valency: all subjectless -> Required, mixed -> Optional, all Nom -> null", () => {
		expect(
			expletiveSlotFromValency(
				[[{ kind: "Case", governedCase: "Acc" }]],
				deVerb("geben"),
			),
		).toEqual({ status: "Required", pronoun: "es" });

		expect(
			expletiveSlotFromValency(
				[
					[
						{ kind: "Case", governedCase: "Nom" },
						{ kind: "Case", governedCase: "Dat" },
					],
					[{ kind: "Case", governedCase: "Dat" }],
				],
				deVerb("fehlen"),
			),
		).toEqual({ status: "Optional", pronoun: "es" });

		expect(
			expletiveSlotFromValency(
				[
					[
						{ kind: "Case", governedCase: "Nom" },
						{ kind: "Case", governedCase: "Acc" },
					],
				],
				deVerb("geben"),
			),
		).toBeNull();
	});

	test("complementless impersonal verb derives Required from >= 80% finite expletive surfaces", () => {
		const finExpletive = {
			inflectionalFeatures: { verbForm: "Fin", expletive: "Subject" },
		};
		const finPersonal = {
			inflectionalFeatures: { verbForm: "Fin", expletive: null },
		};
		const participle = {
			inflectionalFeatures: { verbForm: "Part", expletive: null },
		};

		// Zero finite surfaces -> null
		expect(
			expletiveSlotFromFiniteSurfaces([participle], deVerb("regnen")),
		).toBeNull();

		// 3/4 = 0.75 < 0.8 -> null
		expect(
			expletiveSlotFromFiniteSurfaces(
				[finExpletive, finExpletive, finExpletive, finPersonal],
				deVerb("regnen"),
			),
		).toBeNull();

		// 4/5 = 0.8 >= 0.8 -> Required (participle ignored)
		expect(
			expletiveSlotFromFiniteSurfaces(
				[
					finExpletive,
					finExpletive,
					finExpletive,
					finExpletive,
					finPersonal,
					participle,
				],
				deVerb("regnen"),
			),
		).toEqual({ status: "Required", pronoun: "es" });

		// Dutch `het regent`
		expect(
			expletiveSlotOf(
				[],
				{
					language: "nl",
					kind: "VERB",
					canonicalForm: "regenen",
				},
				[finExpletive],
			),
		).toEqual({ status: "Required", pronoun: "het" });
	});
});
