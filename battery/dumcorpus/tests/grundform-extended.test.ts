import { describe, expect, test } from "bun:test";
import { surfaceSchema as determinerSurfaceSchema } from "dumling/schema/de/lexeme/determiner";
import type * as Dumling from "dumling/types";
import { checkIfGrundform } from "../src/inventories.js";
import {
	errorOf,
	infinitive,
	routes,
	surface,
	validates,
} from "./grundform-fixtures.js";

describe("Grundform assessment (extended)", () => {
	test("a VERB Locution cites its infinitive", () => {
		const germanInfinitive = {
			...infinitive,
			expletive: null,
			perfect: null,
			future: null,
			passive: null,
		};
		expect(
			checkIfGrundform(
				surface("de/Locution/VERB", {
					canonical: "den Faden verlieren",
					features: germanInfinitive,
				}),
			),
		).toEqual({ success: true, value: true });
		expect(
			checkIfGrundform(
				surface("de/Locution/VERB", {
					canonical: "den Faden verlieren",
					form: "hat den Faden verloren",
					features: {
						...germanInfinitive,
						verbForm: "Fin",
						mood: "Ind",
						number: "Sing",
						person: "3",
						tense: "Pres",
						perfect: "Yes",
					},
				}),
			),
		).toEqual({ success: true, value: false });
		const { voice: _voice, ...english } = infinitive;
		expect(
			checkIfGrundform(
				surface("en/Locution/VERB", {
					canonical: "kick the bucket",
					features: { ...english, voice: null },
				}),
			),
		).toEqual({ success: true, value: true });
		expect(
			checkIfGrundform(
				surface("en/Locution/VERB", {
					canonical: "kick the bucket",
					form: "kicked the bucket",
					features: {
						...english,
						verbForm: "Fin",
						mood: "Ind",
						tense: "Past",
						voice: null,
					},
				}),
			),
		).toEqual({ success: true, value: false });
	});
	test("a NOUN Locution cites its nominative singular", () => {
		expect(
			checkIfGrundform(
				surface("de/Locution/NOUN", {
					canonical: "weißer Rabe",
					core: { gender: "Masc" },
					features: { case: "Nom", number: "Sing" },
				}),
			),
		).toEqual({ success: true, value: true });
		expect(
			checkIfGrundform(
				surface("de/Locution/NOUN", {
					canonical: "weißer Rabe",
					form: "weißen Raben",
					core: { gender: "Masc" },
					features: { case: "Dat", number: "Plur" },
				}),
			),
		).toEqual({ success: true, value: false });
		expect(
			checkIfGrundform(
				surface("en/Locution/NOUN", {
					canonical: "walk in the park",
					features: { number: "Sing" },
				}),
			),
		).toEqual({ success: true, value: true });
	});
	test("an ADJ Locution cites its undeclined positive, not an attributive form", () => {
		expect(
			checkIfGrundform(
				surface("de/Locution/ADJ", {
					canonical: "fix und fertig",
					features: {
						degree: "Pos",
						case: null,
						gender: null,
						number: null,
					},
				}),
			),
		).toEqual({ success: true, value: true });
		// die fix und fertigen Läufer
		expect(
			checkIfGrundform(
				surface("de/Locution/ADJ", {
					canonical: "fix und fertig",
					form: "fix und fertigen",
					features: {
						degree: "Pos",
						case: "Nom",
						gender: null,
						number: "Plur",
					},
				}),
			),
		).toEqual({ success: true, value: false });
	});
	test("an invariant Locution is Grundform by its spelling", () => {
		const value = surface("de/Locution/INTJ", {
			canonical: "Herzlichen Dank",
		});
		expect("inflectionalFeatures" in value).toBe(false);
		expect(checkIfGrundform(value)).toEqual({ success: true, value: true });
		// A non-comparable ADV Locution marks no Degree (ADR 0042).
		const adverb = { core: { comparable: null }, features: null };
		expect(
			checkIfGrundform(
				surface("de/Locution/ADV", {
					canonical: "ganz und gar",
					...adverb,
				}),
			),
		).toEqual({ success: true, value: true });
		expect(
			checkIfGrundform(
				surface("de/Locution/ADV", {
					canonical: "ganz und gar",
					form: "ganz und",
					...adverb,
				}),
			),
		).toEqual({ success: true, value: false });
	});
	test("a Saying compares its words only", () => {
		for (const form of [
			"Wer rastet, der rostet",
			"Wer rastet, der rostet!",
			"Wer rastet der rostet.",
			// Case is never grammar (system ADR 0002).
			"wer rastet, der rostet",
		])
			expect(
				checkIfGrundform(
					surface("de/Saying/Saying", {
						canonical: "Wer rastet, der rostet",
						form,
					}),
				),
				form,
			).toEqual({ success: true, value: true });
		for (const form of ["Wer rastet, rostet", "Wer rostet, der rastet"])
			expect(
				checkIfGrundform(
					surface("de/Saying/Saying", {
						canonical: "Wer rastet, der rostet",
						form,
					}),
				),
				form,
			).toEqual({ success: true, value: false });
	});
	describe("comparability decides Degree and Grundform (ADR 0042)", () => {
		const yes = { comparable: "Yes" };
		const no = { comparable: null };
		const agreement = { case: null, gender: null, number: null };
		test("a non-comparable ADV is Grundform by its spelling and marks no Degree", () => {
			for (const [key, canonical] of [
				["de/Lexeme/ADV", "hier"],
				["en/Lexeme/ADV", "here"],
			] as const) {
				expect(
					checkIfGrundform(
						surface(key, { canonical, core: no, features: null }),
					),
				).toEqual({ success: true, value: true });
				expect(
					validates(key, {
						canonical,
						core: no,
						features: { degree: "Pos" },
					}),
				).toBe(false);
			}
		});
		test("a comparable ADV marks Degree and cites its positive", () => {
			for (const [key, canonical, comparative] of [
				["de/Lexeme/ADV", "oft", "öfter"],
				["en/Lexeme/ADV", "fast", "faster"],
			] as const) {
				expect(
					validates(key, { canonical, core: yes, features: null }),
				).toBe(false);
				expect(
					checkIfGrundform(
						surface(key, {
							canonical,
							core: yes,
							features: { degree: "Pos" },
						}),
					),
				).toEqual({ success: true, value: true });
				expect(
					checkIfGrundform(
						surface(key, {
							canonical,
							form: comparative,
							core: yes,
							features: { degree: "Cmp" },
						}),
					),
				).toEqual({ success: true, value: false });
			}
		});
		test("a comparable ADJ cites its positive; without Degree it is rejected", () => {
			expect(
				checkIfGrundform(
					surface("de/Lexeme/ADJ", {
						canonical: "mild",
						core: yes,
						features: { degree: "Pos", ...agreement },
					}),
				),
			).toEqual({ success: true, value: true });
			expect(
				validates("de/Lexeme/ADJ", {
					canonical: "mild",
					core: yes,
					features: null,
				}),
			).toBe(false);
			expect(
				checkIfGrundform(
					surface("en/Lexeme/ADJ", {
						canonical: "fast",
						core: yes,
						features: { degree: "Pos" },
					}),
				),
			).toEqual({ success: true, value: true });
			expect(
				checkIfGrundform(
					surface("en/Lexeme/ADJ", {
						canonical: "fast",
						form: "faster",
						core: yes,
						features: { degree: "Cmp" },
					}),
				),
			).toEqual({ success: true, value: false });
			expect(
				validates("en/Lexeme/ADJ", {
					canonical: "fast",
					core: yes,
					features: null,
				}),
			).toBe(false);
		});
		test("a non-comparable ADJ is Grundform uninflected; an attributive form is not", () => {
			expect(
				checkIfGrundform(
					surface("de/Lexeme/ADJ", {
						canonical: "tot",
						core: no,
						features: null,
					}),
				),
			).toEqual({ success: true, value: true });
			// der tote Mann, den toten Mann
			const attributive = {
				case: "Acc",
				degree: null,
				gender: "Masc",
				number: "Sing",
			};
			expect(
				checkIfGrundform(
					surface("de/Lexeme/ADJ", {
						canonical: "tot",
						form: "toten",
						core: no,
						features: attributive,
					}),
				),
			).toEqual({ success: true, value: false });
			for (const degree of ["Pos", "Cmp"])
				expect(
					validates("de/Lexeme/ADJ", {
						canonical: "tot",
						core: no,
						features: { ...attributive, degree },
					}),
				).toBe(false);
			expect(
				checkIfGrundform(
					surface("en/Lexeme/ADJ", {
						canonical: "dead",
						core: no,
						features: null,
					}),
				),
			).toEqual({ success: true, value: true });
		});
		test("ADV and ADJ Locutions take the same Core Feature and rule", () => {
			expect(
				validates("de/Locution/ADJ", {
					canonical: "fix und fertig",
					core: yes,
					features: null,
				}),
			).toBe(false);
			expect(
				checkIfGrundform(
					surface("de/Locution/ADJ", {
						canonical: "fix und fertig",
						core: no,
						features: null,
					}),
				),
			).toEqual({ success: true, value: true });
			expect(
				checkIfGrundform(
					surface("en/Locution/ADV", {
						canonical: "by and large",
						core: no,
						features: null,
					}),
				),
			).toEqual({ success: true, value: true });
			expect(
				validates("en/Locution/ADV", {
					canonical: "by and large",
					core: no,
					features: { degree: "Pos" },
				}),
			).toBe(false);
		});
	});
	test("all routes assess without throwing; routes without inflection use form evidence", () => {
		for (const route of routes) {
			const value = surface(route.key);
			expect(() => checkIfGrundform(value), route.key).not.toThrow();
			if (!("inflectionalFeatures" in value)) {
				expect(checkIfGrundform(value), route.key).toEqual({
					success: true,
					value: true,
				});
				expect(
					checkIfGrundform({
						...value,
						normalizedSurface: "different",
					}),
					route.key,
				).toEqual({ success: true, value: false });
			}
		}
	});
});

// German determiners: each article cell is its own Lemma, and a stem Lemma
// marks its cell on the Surface (system ADR 0044).
const determinerCore = {
	case: null,
	gender: null,
	number: null,
	person: null,
	polite: null,
	poss: null,
	pronType: null,
};
function determiner(
	canonicalForm: string,
	features: Partial<Record<keyof typeof determinerCore, string | null>>,
) {
	return {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "DET",
		canonicalForm,
		coreFeatures: { ...determinerCore, ...features },
	};
}
const article = { pronType: "Art" };
const dieser = determiner("dieser", { pronType: "Dem" });
function stemSurface(
	normalizedSurface: string,
	inflectionalFeatures: Record<string, string | null> | null,
	source: ReturnType<typeof determiner> = dieser,
) {
	return {
		unitKind: "Surface",
		language: "de",
		lemma: source,
		normalizedSurface,
		spelling: { kind: "Canonical" },
		surfaceFeatures: null,
		inflectionalFeatures: inflectionalFeatures && {
			case: null,
			degree: null,
			gender: null,
			"gender[psor]": null,
			number: null,
			"number[psor]": null,
			...inflectionalFeatures,
		},
	};
}

test("a cell Surface spelled as its Lemma is Grundform without inflection", () => {
	const den = determiner("den", {
		...article,
		case: "Acc",
		number: "Sing",
		gender: "Masc",
	});
	const surface = {
		unitKind: "Surface",
		language: "de",
		lemma: den,
		normalizedSurface: "den",
		spelling: { kind: "Canonical" },
		surfaceFeatures: null,
		inflectionalFeatures: null,
	};
	expect(determinerSurfaceSchema.safeParse(surface).success).toBe(true);
	const parsed = determinerSurfaceSchema.parse(surface);
	expect(checkIfGrundform(parsed)).toEqual({ success: true, value: true });
});

test("a stem Lemma's Grundform is its Nom.Masc.Sg or plural-cited Surface", () => {
	const grundform = (value: unknown) =>
		checkIfGrundform(determinerSurfaceSchema.parse(value));
	expect(
		grundform(
			stemSurface("dieser", {
				case: "Nom",
				number: "Sing",
				gender: "Masc",
			}),
		),
	).toEqual({ success: true, value: true });
	// dieser is also the Gen.Plur and Dat/Gen.Fem.Sg spelling.
	expect(
		grundform(stemSurface("dieser", { case: "Gen", number: "Plur" })),
	).toEqual({ success: true, value: false });
	expect(
		grundform(
			stemSurface("diesem", {
				case: "Dat",
				number: "Sing",
				gender: "Masc",
			}),
		),
	).toEqual({ success: true, value: false });
	const beide = determiner("beide", { pronType: "Tot" });
	expect(
		grundform(stemSurface("beide", { case: "Nom", number: "Plur" }, beide)),
	).toEqual({ success: true, value: true });
	const viel = determiner("viel", { pronType: "Ind" });
	expect(grundform(stemSurface("viel", null, viel))).toEqual({
		success: true,
		value: true,
	});
});

describe("Grundform spelling", () => {
	test("compares the Surface with its Canonical Form without case", () => {
		const surface = (normalizedSurface: string) =>
			({
				unitKind: "Surface",
				language: "de",
				lemma: {
					unitKind: "Lemma",
					language: "de",
					family: "Lexeme",
					kind: "INTJ",
					canonicalForm: "LOL",
					coreFeatures: { partType: null },
				},
				normalizedSurface,
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
			}) satisfies Dumling.Surface<"de", "Lexeme", "INTJ">;
		expect(checkIfGrundform(surface("lol"))).toEqual({
			success: true,
			value: true,
		});
		expect(checkIfGrundform(surface("lool"))).toEqual({
			success: true,
			value: false,
		});
	});
});

describe("Dutch Grundform rules (nl/ADR-0005, nl/ADR-0008)", () => {
	test("checks Surface case on Core-gender PRON stems, degree on DET stems, and plural uncertainty on stems", () => {
		const wieCore = {
			case: null,
			gender: "Com",
			number: null,
			person: null,
			polite: null,
			poss: null,
			pronType: "Int",
			variant: null,
		};
		expect(
			checkIfGrundform(
				surface("nl/Lexeme/PRON", {
					canonical: "wie",
					core: wieCore,
					features: {
						case: "Nom",
						gender: null,
						number: null,
						"gender[psor]": null,
						"number[psor]": null,
					},
				}),
			),
		).toEqual({ success: true, value: true });
		expect(
			checkIfGrundform(
				surface("nl/Lexeme/PRON", {
					canonical: "wie",
					core: wieCore,
					features: {
						case: "Acc",
						gender: null,
						number: null,
						"gender[psor]": null,
						"number[psor]": null,
					},
				}),
			),
		).toEqual({ success: true, value: false });

		const veelCore = {
			gender: null,
			number: null,
			person: null,
			polite: null,
			poss: null,
			pronType: "Ind",
		};
		expect(
			checkIfGrundform(
				surface("nl/Lexeme/DET", {
					canonical: "veel",
					core: veelCore,
					features: {
						degree: "Pos",
						gender: null,
						"gender[psor]": null,
						number: null,
						"number[psor]": null,
					},
				}),
			),
		).toEqual({ success: true, value: true });
		expect(
			checkIfGrundform(
				surface("nl/Lexeme/DET", {
					canonical: "veel",
					core: veelCore,
					features: {
						degree: "Cmp",
						gender: null,
						"gender[psor]": null,
						number: "Sing",
						"number[psor]": null,
					},
				}),
			),
		).toEqual({ success: true, value: false });

		// Plural homograph on a stem requires a Lemma convention.
		const mijnPlural = errorOf(
			surface("nl/Lexeme/DET", {
				canonical: "mijn",
				core: { ...veelCore, poss: "Yes", pronType: "Prs" },
				features: {
					degree: null,
					gender: null,
					"gender[psor]": null,
					number: "Plur",
					"number[psor]": null,
				},
			}),
		);
		expect(mijnPlural.issues[0]._tag).toBe("LemmaRuleRequired");
	});
});
