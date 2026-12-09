import { expect, test } from "bun:test";
import { germanFusions } from "dumcorpus/inventories";
import { presentAttestation } from "../convex/model/presentedDumling";
import { inMemoryAuthoredCatalogPort } from "../server/inMemoryAuthoredCatalog";

const catalog = inMemoryAuthoredCatalogPort();
const germanFusionOneLiner = (fusion: {
	readonly spelling: string;
	readonly components: readonly {
		readonly span: string;
		readonly surface: string;
	}[];
}) => catalog.fusionOneLiner("de", fusion);

const im = {
	spelling: "im",
	components: [
		{ span: "i", surface: "in" },
		{ span: "m", surface: "dem" },
	],
};

const reviewedIm = germanFusions.find(({ form }) => form === "im")?.oneLiner;

test("a closed fusion shows dumcorpus's reviewed one-liner", async () => {
	expect(reviewedIm).toContain("Dativ");
	expect(await germanFusionOneLiner(im)).toBe(reviewedIm ?? "");
});

test("a sentence-initial closed fusion finds its entry case-folded", async () => {
	expect(
		await germanFusionOneLiner({
			spelling: "Im",
			components: [
				{ span: "I", surface: "in" },
				{ span: "m", surface: "dem" },
			],
		}),
	).toBe(reviewedIm ?? "");
});

test("a clitic fusion keeps the line naming this Sentence's reading", async () => {
	expect(
		await germanFusionOneLiner({
			spelling: "geht's",
			components: [
				{ span: "geht", surface: "geht" },
				{ span: "'s", surface: "es" },
			],
		}),
	).toBe("„geht's“ ist „geht es“.");
});

test("a fusion whose components differ from the entry keeps the built line", async () => {
	expect(
		await germanFusionOneLiner({
			spelling: "im",
			components: [
				{ span: "i", surface: "in" },
				{ span: "m", surface: "einem" },
			],
		}),
	).toBe("„im“ ist „in einem“.");
});

test("every closed fusion entry is found by its own form and components", async () => {
	for (const entry of germanFusions)
		expect(
			await germanFusionOneLiner({
				spelling: entry.form,
				components: entry.components.map(({ span, surface }) => ({
					span,
					surface,
				})),
			}),
		).toBe(entry.oneLiner);
});

test("presentAttestation projects expletiveEvidence when present and structural shorthands", async () => {
	const esGab = {
		unitKind: "Attestation",
		members: [
			{ attested: "Es", orthography: "Standard" },
			{ attested: "gab", orthography: "Standard" },
		],
		realizationCoverage: "Full",
		expletiveEvidence: { attested: "Es", orthography: "Standard" },
		valencyEvidence: [],
		surface: {
			unitKind: "Surface",
			language: "de",
			lemma: {
				unitKind: "Lemma",
				language: "de",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "geben",
				coreFeatures: { hasSepPrefix: null },
			},
			normalizedSurface: "es gab",
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			inflectionalFeatures: {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Past",
				person: "3",
				number: "Sing",
				perfect: null,
				future: null,
				voice: null,
				passive: null,
				expletive: "Subject",
			},
		},
	};
	const presented = await presentAttestation(esGab, catalog);
	expect(presented.expletiveEvidence).toEqual({
		attested: "Es",
		orthography: "Standard",
	});
	expect(presented.shorthands).toBeUndefined();

	const withShorthand = {
		unitKind: "Attestation",
		members: [{ attested: "'ne", orthography: "Shorthand" }],
		realizationCoverage: "Full",
		surface: {
			unitKind: "Surface",
			language: "de",
			lemma: {
				unitKind: "Lemma",
				language: "de",
				family: "Lexeme",
				kind: "DET",
				canonicalForm: "eine",
				coreFeatures: {
					case: "Acc",
					gender: "Fem",
					number: "Sing",
					person: null,
					polite: null,
					pronType: "Art",
					poss: null,
				},
			},
			normalizedSurface: "eine",
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			inflectionalFeatures: null,
		},
	};
	const presentedShorthand = await presentAttestation(withShorthand, catalog);
	expect(presentedShorthand.shorthands).toEqual([
		{
			kind: "Clitic",
			form: "'ne",
			expansions: ["eine"],
			formula: "'ne = eine",
		},
	]);
});
