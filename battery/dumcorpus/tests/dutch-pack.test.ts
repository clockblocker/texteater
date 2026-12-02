import { describe, expect, test } from "bun:test";
import { cellKeyOf, parseTableSchemaFor } from "dumling";
import type * as Dumling from "dumling/types";
import {
	displayDutchForm,
	dutchFormKey,
	dutchFormOfSurface,
} from "../src/inflection/nl/forms.js";
import {
	compareDutchWord,
	dutchConjugationClass,
	inflectDutchAdjective,
	omitsDutchGe,
	regularDutchPastParticiple,
	regularDutchPreterite,
} from "../src/inflection/nl/orthography.js";
import { inflectionPacks } from "../src/inflection.js";
import { dutchInventory } from "../src/inventories/nl/inventory.js";

const pack = inflectionPacks.nl;

const nlNoun = (
	canonicalForm: string,
	gender: Dumling.Lemma<"nl", "Lexeme", "NOUN">["coreFeatures"]["gender"],
): Dumling.Lemma<"nl", "Lexeme", "NOUN"> => ({
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm,
	coreFeatures: { gender },
});

const nlVerb = (
	canonicalForm: string,
	hasSepPrefix: string | null = null,
): Dumling.Lemma<"nl", "Lexeme", "VERB"> => ({
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm,
	coreFeatures: { hasSepPrefix },
});

const nlAdj = (
	canonicalForm: string,
	comparable: "Yes" | null = "Yes",
): Dumling.Lemma<"nl", "Lexeme", "ADJ"> => ({
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "ADJ",
	canonicalForm,
	coreFeatures: { comparable },
});

const variant = (id: string, value: string) => ({
	id,
	value,
	provenance: "Produced" as const,
});

const cellText = (
	lemma: Dumling.Lemma<"nl">,
	coords: Readonly<Record<string, string>>,
	selection: Parameters<typeof pack.derive>[0]["selection"] = {},
): readonly string[] | "Absent" => {
	const schema = pack.schemaFor(lemma);
	if (!schema) throw Error(`Expected schema for ${lemma.canonicalForm}`);
	const table = pack.derive({ lemma, selection, schema });
	const entry = table[cellKeyOf(coords, schema.keyFeatures)];
	if (!entry) return [];
	if (entry === "Absent") return "Absent";
	return entry.map((cell) =>
		displayDutchForm(cell.form)
			.map((run) => run.text)
			.join(""),
	);
};

describe("Dutch orthography and inflection pack (nl/ADR-0004)", () => {
	test("registers nl pack with 6 person×number rows in present and preterite", () => {
		expect(pack.language).toBe("nl");
		const zijn = dutchInventory.members.find(
			({ lemma }) =>
				lemma.kind === "AUX" && lemma.canonicalForm === "zijn",
		)?.lemma;
		if (!zijn) throw Error("Expected authored Dutch zijn");
		for (const lemma of [
			nlNoun("hond", "Com"),
			nlVerb("werken"),
			zijn,
			nlAdj("groot", "Yes"),
		]) {
			const schema = pack.schemaFor(lemma);
			expect(schema?.id).toBe(`nl/Lexeme/${lemma.kind}`);
			expect(parseTableSchemaFor(schema, lemma).success).toBe(true);
		}
		const verbSchema = pack.schemaFor(nlVerb("werken"));
		expect(
			verbSchema?.panels.find((p) => p.id === "present")?.rows,
		).toHaveLength(6);
		expect(
			verbSchema?.panels.find((p) => p.id === "preterite")?.rows,
		).toHaveLength(6);
		expect(pack.schemaFor(nlAdj("dood", null))).toBeUndefined();
	});

	test("handles 't ex-fokschaap, stem spelling, ge- omission, trema, and conjugation classes", () => {
		expect(regularDutchPreterite("werken", null)).toEqual({
			sing: "werkte",
			plur: "werkten",
		});
		expect(regularDutchPastParticiple("werken", null)).toBe("gewerkt");
		expect(regularDutchPreterite("leven", null)).toEqual({
			sing: "leefde",
			plur: "leefden",
		});
		expect(regularDutchPastParticiple("leven", null)).toBe("geleefd");
		expect(regularDutchPreterite("reizen", null)).toEqual({
			sing: "reisde",
			plur: "reisden",
		});
		expect(regularDutchPastParticiple("reizen", null)).toBe("gereisd");
		expect(regularDutchPreterite("wachten", null)).toEqual({
			sing: "wachtte",
			plur: "wachtten",
		});
		expect(regularDutchPastParticiple("wachten", null)).toBe("gewacht");
		expect(regularDutchPreterite("redden", null)).toEqual({
			sing: "redde",
			plur: "redden",
		});
		expect(regularDutchPastParticiple("redden", null)).toBe("gered");
		expect(regularDutchPreterite("crashen", null)).toEqual({
			sing: "crashte",
			plur: "crashten",
		});
		expect(regularDutchPastParticiple("crashen", null)).toBe("gecrasht");
		expect(regularDutchPreterite("duwen", null)).toEqual({
			sing: "duwde",
			plur: "duwden",
		});
		expect(regularDutchPastParticiple("duwen", null)).toBe("geduwd");
		expect(regularDutchPastParticiple("verzekeren", null)).toBe(
			"verzekerd",
		);
		expect(regularDutchPastParticiple("studeren", null)).toBe("gestudeerd");
		expect(regularDutchPastParticiple("informeren", null)).toBe(
			"geïnformeerd",
		);
		expect(regularDutchPastParticiple("betalen", null)).toBe("betaald");
		expect(regularDutchPastParticiple("overtuigen", null)).toBe(
			"overtuigd",
		);
		expect(regularDutchPastParticiple("mislukken", null)).toBe("mislukt");
		expect(regularDutchPastParticiple("afbeelden", "af")).toBe("afgebeeld");
		expect(regularDutchPastParticiple("beuken", null)).toBe("gebeukt");
		expect(regularDutchPastParticiple("geuren", null)).toBe("gegeurd");
		expect(regularDutchPastParticiple("ergeren", null)).toBe("geërgerd");
		expect(omitsDutchGe("bellen")).toBe(false);
		expect(omitsDutchGe("betalen")).toBe(true);
		expect(regularDutchPreterite("opbellen", "op")).toEqual({
			sing: "belde op",
			plur: "belden op",
		});
		expect(regularDutchPastParticiple("opbellen", "op")).toBe("opgebeld");
		expect(regularDutchPastParticiple("leren", null)).toBe("geleerd");
		expect(regularDutchPastParticiple("erven", null)).toBe("geërfd");
		expect(dutchConjugationClass("werken", "werkte", "gewerkt")).toBe(
			"Weak",
		);
		expect(dutchConjugationClass("nemen", "nam", "genomen")).toBe("Strong");
		expect(dutchConjugationClass("eten", "at")).toBe("Strong");
		expect(dutchConjugationClass("brengen", "bracht", "gebracht")).toBe(
			"Irregular",
		);
		expect(dutchConjugationClass("zeggen", "zei", "gezegd")).toBe(
			"Irregular",
		);
	});

	test("derives verb paradigms honestly (no fabricated strong pasts) and handles closed compounds", () => {
		const nemen = nlVerb("nemen");
		expect(
			cellText(nemen, {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Past",
				person: "1",
				number: "Sing",
			}),
		).toEqual([]);
		expect(
			cellText(nemen, { verbForm: "Part", participleForm: "Past" }),
		).toEqual([]);
		expect(
			cellText(
				nemen,
				{
					verbForm: "Fin",
					mood: "Ind",
					tense: "Past",
					person: "1",
					number: "Plur",
				},
				{ preterite: [variant("p1", "nam")] },
			),
		).toEqual([]);
		expect(
			cellText(
				nemen,
				{ verbForm: "Part", participleForm: "Past" },
				{ preterite: [variant("p1", "nam")] },
			),
		).toEqual([]);

		const selection = {
			preterite: [variant("p1", "nam")],
			preteritePlur: [variant("pp1", "namen")],
			pastParticiple: [variant("pt1", "genomen")],
		};
		expect(
			cellText(
				nemen,
				{
					verbForm: "Fin",
					mood: "Ind",
					tense: "Pres",
					person: "3",
					number: "Plur",
				},
				selection,
			),
		).toEqual(["zij nemen"]);
		expect(
			cellText(
				nemen,
				{
					verbForm: "Fin",
					mood: "Ind",
					tense: "Past",
					person: "1",
					number: "Sing",
				},
				selection,
			),
		).toEqual(["ik nam"]);
		expect(
			cellText(
				nemen,
				{
					verbForm: "Fin",
					mood: "Ind",
					tense: "Past",
					person: "2",
					number: "Plur",
				},
				selection,
			),
		).toEqual(["jullie namen"]);
		expect(
			cellText(
				nemen,
				{ verbForm: "Part", participleForm: "Past" },
				selection,
			),
		).toEqual(["genomen"]);

		const werken = nlVerb("werken");
		expect(
			cellText(
				werken,
				{
					verbForm: "Fin",
					mood: "Ind",
					tense: "Past",
					person: "1",
					number: "Plur",
				},
				{ preterite: [variant("w1", "werkte")] },
			),
		).toEqual(["wij werkten"]);
		expect(
			cellText(
				werken,
				{ verbForm: "Part", participleForm: "Past" },
				{ preterite: [variant("w1", "werkte")] },
			),
		).toEqual(["gewerkt"]);

		expect(
			cellText(nlVerb("opstaan", "op"), {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Pres",
				person: "1",
				number: "Sing",
			}),
		).toEqual(["ik sta … op"]);
		expect(
			cellText(nlVerb("opstaan", "op"), {
				verbForm: "Part",
				participleForm: "Past",
			}),
		).toEqual(["opgestaan"]);
		expect(
			cellText(nlVerb("aankomen", "aan"), {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Pres",
				person: "3",
				number: "Sing",
			}),
		).toEqual(["hij komt … aan"]);
		expect(
			cellText(nlVerb("verstaan"), {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Pres",
				person: "1",
				number: "Sing",
			}),
		).toEqual(["ik versta"]);
		expect(
			cellText(nlVerb("verstaan"), {
				verbForm: "Part",
				participleForm: "Past",
			}),
		).toEqual(["verstaan"]);
		expect(
			cellText(nlVerb("wegzijn", "weg"), {
				verbForm: "Part",
				participleForm: "Past",
			}),
		).toEqual(["weggeweest"]);

		const zullen = dutchInventory.members.find(
			({ lemma }) =>
				lemma.kind === "AUX" && lemma.canonicalForm === "zullen",
		)?.lemma;
		if (!zullen) throw Error("Expected authored Dutch zullen");
		expect(
			cellText(zullen, { verbForm: "Part", participleForm: "Past" }),
		).toBe("Absent");
		expect(
			cellText(zullen, {
				verbForm: "Fin",
				mood: "Imp",
				person: "2",
				number: "Sing",
			}),
		).toBe("Absent");
	});

	test("derives Dutch noun cells, adjective inflection, and comparison with suppletive provenance", () => {
		expect(
			cellText(
				nlNoun("hond", "Com"),
				{ number: "Sing" },
				{ plural: [variant("p", "honden")] },
			),
		).toEqual(["de hond"]);
		expect(
			cellText(
				nlNoun("huis", "Neut"),
				{ number: "Sing" },
				{ plural: [variant("p", "huizen")] },
			),
		).toEqual(["het huis"]);
		expect(
			cellText(
				nlNoun("huis", "Neut"),
				{ number: "Plur" },
				{ plural: [variant("p", "huizen")] },
			),
		).toEqual(["de huizen"]);
		expect(
			cellText(nlNoun("deksel", { mixed: ["Com", "Neut"] }), {
				number: "Sing",
			}),
		).toEqual(["de/het deksel"]);
		expect(cellText(nlNoun("hersenen", null), { number: "Sing" })).toEqual(
			[],
		);
		expect(
			cellText(
				nlNoun("melk", "Com"),
				{ number: "Plur" },
				{ plural: [variant("np", "NoPlural")] },
			),
		).toBe("Absent");
		expect(
			cellText(
				nlNoun("hersenen", null),
				{ number: "Sing" },
				{ plural: [variant("po", "PluralOnly")] },
			),
		).toBe("Absent");
		expect(
			cellText(
				nlNoun("hersenen", null),
				{ number: "Plur" },
				{ plural: [variant("po", "PluralOnly")] },
			),
		).toEqual(["de hersenen"]);

		expect(inflectDutchAdjective("groot")).toBe("grote");
		expect(inflectDutchAdjective("wit")).toBe("witte");
		expect(inflectDutchAdjective("lief")).toBe("lieve");
		expect(inflectDutchAdjective("boos")).toBe("boze");
		expect(inflectDutchAdjective("vrij")).toBe("vrije");
		expect(inflectDutchAdjective("groen")).toBe("groene");
		expect(inflectDutchAdjective("gemeen")).toBe("gemene");
		expect(inflectDutchAdjective("donker")).toBe("donkere");
		expect(inflectDutchAdjective("lekker")).toBe("lekkere");
		expect(inflectDutchAdjective("gouden")).toBe("gouden");
		expect(compareDutchWord("groot")).toEqual({
			cmp: "groter",
			sup: "grootst",
			suppletive: false,
		});
		expect(compareDutchWord("duur")).toEqual({
			cmp: "duurder",
			sup: "duurst",
			suppletive: false,
		});
		expect(compareDutchWord("logisch")).toEqual({
			cmp: "logischer",
			sup: "logischt",
			suppletive: false,
		});
		expect(compareDutchWord("moe")).toEqual({
			cmp: "moeër",
			sup: "moest",
			suppletive: false,
		});
		expect(compareDutchWord("goed")).toEqual({
			cmp: "beter",
			sup: "best",
			suppletive: true,
		});
		const goedSchema = pack.schemaFor(nlAdj("goed", "Yes"));
		if (!goedSchema) throw Error("Expected schema for goed");
		const goedTable = pack.derive({
			lemma: nlAdj("goed", "Yes"),
			selection: {},
			schema: goedSchema,
		});
		const cmpCell =
			goedTable[cellKeyOf({ degree: "Cmp" }, goedSchema.keyFeatures)];
		expect(Array.isArray(cmpCell) && cmpCell[0]?.provenance).toBe(
			"Authored",
		);
	});

	test("reads met Dutch Surfaces including red-order periphrases and expletive het", () => {
		const periphrastic: Dumling.Surface<"nl"> = {
			unitKind: "Surface",
			language: "nl",
			lemma: nlVerb("wachten"),
			normalizedSurface: "hebben gewacht",
			surfaceFeatures: null,
			inflectionalFeatures: {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Pres",
				person: "1",
				number: "Plur",
				expletive: null,
				voice: null,
				perfect: "Yes",
				future: null,
				passive: null,
			},
			spelling: { kind: "Canonical" },
		};
		expect(dutchFormOfSurface(periphrastic)).toEqual({
			kind: "Verb",
			finite: "hebben",
			nonFinite: "gewacht",
		});
		expect(dutchFormKey(dutchFormOfSurface(periphrastic))).toBe(
			"hebben gewacht",
		);

		const expletivePerfect: Dumling.Surface<"nl"> = {
			unitKind: "Surface",
			language: "nl",
			lemma: nlVerb("regenen"),
			normalizedSurface: "het heeft geregend",
			surfaceFeatures: null,
			inflectionalFeatures: {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Pres",
				person: "3",
				number: "Sing",
				expletive: "Subject",
				voice: null,
				perfect: "Yes",
				future: null,
				passive: null,
			},
			spelling: { kind: "Canonical" },
		};
		const parsed = dutchFormOfSurface(expletivePerfect);
		expect(parsed).toEqual({
			kind: "Verb",
			expletive: "het",
			finite: "heeft",
			nonFinite: "geregend",
		});
		expect(
			displayDutchForm(parsed)
				.map((run) => run.text)
				.join(""),
		).toBe("het heeft geregend");
	});
});
