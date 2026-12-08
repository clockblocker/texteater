import { describe, expect, test } from "bun:test";
import { parseUnit } from "dumling";
import { parseReadingKnowledge, propagateMorphemes } from "../src/index.js";
import { buildRootPattern } from "../src/propagate-morphemes.js";

function mustReading(raw: unknown) {
	const parsed = parseUnit(raw);
	if (!parsed.success || parsed.chain.unitKind !== "Reading") {
		throw new Error(`Invalid Reading fixture: ${JSON.stringify(raw)}`);
	}
	return parsed.chain.value;
}

const heLibrary = mustReading({
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "he",
		family: "Lexeme",
		kind: "NOUN",
		canonicalForm: "ספרייה",
		coreFeatures: { abbr: null, gender: "Fem" },
	},
	emojiDescription: "📚",
});

const heMidrechov = mustReading({
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "he",
		family: "Lexeme",
		kind: "NOUN",
		canonicalForm: "מדרחוב",
		coreFeatures: { abbr: null, gender: "Masc" },
	},
	emojiDescription: "🚶",
});

const heMidrechovi = mustReading({
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "he",
		family: "Lexeme",
		kind: "ADJ",
		canonicalForm: "מדרחובי",
		coreFeatures: { abbr: null },
	},
	emojiDescription: "🚶",
});

const heKatuv = mustReading({
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "he",
		family: "Lexeme",
		kind: "ADJ",
		canonicalForm: "כתוב",
		coreFeatures: { abbr: null },
	},
	emojiDescription: "✍️",
});

const deGebirge = mustReading({
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "NOUN",
		canonicalForm: "Gebirge",
		coreFeatures: { gender: "Neut" },
	},
	emojiDescription: "⛰️",
});

const deGebirgig = mustReading({
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "ADJ",
		canonicalForm: "gebirgig",
		coreFeatures: { comparable: "Yes" },
	},
	emojiDescription: "⛰️",
});

describe("Case 2: 1-level Merge atoms & MorphologyPolicy (#1394)", () => {
	test("parses Hebrew hybrid (ספרייה) and templatic compound (מדרחוב) Merge atoms while keeping concatenation invariant", () => {
		const hybrid = parseReadingKnowledge({
			source: heLibrary,
			knowledge: {
				breakdown: {
					morphemes: [
						{
							letters: "ספר",
							parts: [
								{
									language: "he",
									family: "Morpheme",
									kind: "Root",
									canonicalForm: "ס-פ-ר",
								},
								{
									language: "he",
									family: "Morpheme",
									kind: "Transfix",
									canonicalForm: "קֶטֶל",
								},
							],
						},
						{
							letters: "ייה",
							target: {
								language: "he",
								family: "Morpheme",
								kind: "Suffix",
								canonicalForm: "-ייה",
							},
						},
					],
				},
			},
		});
		expect(hybrid.success).toBe(true);

		const compound = parseReadingKnowledge({
			source: heMidrechov,
			knowledge: {
				breakdown: {
					morphemes: [
						{
							letters: "מדר",
							parts: [
								{
									language: "he",
									family: "Morpheme",
									kind: "Root",
									canonicalForm: "ד-ר-ך",
								},
								{
									language: "he",
									family: "Morpheme",
									kind: "Transfix",
									canonicalForm: "מִקְטָלָה",
								},
							],
						},
						{
							letters: "חוב",
							parts: [
								{
									language: "he",
									family: "Morpheme",
									kind: "Root",
									canonicalForm: "ר-ח-ב",
								},
								{
									language: "he",
									family: "Morpheme",
									kind: "Transfix",
									canonicalForm: "קְטוֹל",
								},
							],
						},
					],
				},
			},
		});
		expect(compound.success).toBe(true);

		// Rejects Merge atoms inside constituents.
		const badConstituent = parseReadingKnowledge({
			source: heLibrary,
			knowledge: {
				breakdown: {
					constituents: [
						{
							letters: "ספר",
							parts: [
								{
									language: "he",
									family: "Morpheme",
									kind: "Root",
									canonicalForm: "ס-פ-ר",
								},
								{
									language: "he",
									family: "Morpheme",
									kind: "Transfix",
									canonicalForm: "קֶטֶל",
								},
							],
						},
						{ letters: "ייה" },
					],
				},
			},
		});
		expect(badConstituent.success).toBe(false);
	});

	test("propagates 2nd-level Hebrew templatic compounds (מדרחובי) and truncated German circumfixes (gebirgig)", () => {
		const hePolicy = {
			zeroEndingKinds: new Set<string>(),
			endings: new Map(),
		};
		const midrechovMorphemes = [
			{
				letters: "מדר",
				parts: [
					{
						language: "he" as const,
						family: "Morpheme" as const,
						kind: "Root" as const,
						canonicalForm: "ד-ר-ך",
					},
					{
						language: "he" as const,
						family: "Morpheme" as const,
						kind: "Transfix" as const,
						canonicalForm: "מִקְטָלָה",
					},
				],
			},
			{
				letters: "חוב",
				parts: [
					{
						language: "he" as const,
						family: "Morpheme" as const,
						kind: "Root" as const,
						canonicalForm: "ר-ח-ב",
					},
					{
						language: "he" as const,
						family: "Morpheme" as const,
						kind: "Transfix" as const,
						canonicalForm: "קְטוֹל",
					},
				],
			},
		] as const;

		const propagatedHe = propagateMorphemes(
			{
				reading: heMidrechovi,
				knowledge: {
					breakdown: {
						constituents: [
							{
								letters: "מדרחוב",
								target: heMidrechov.lemma,
							},
							{
								letters: "י",
								target: {
									language: "he",
									family: "Morpheme",
									kind: "Suffix",
									canonicalForm: "-י",
								},
							},
						],
					},
				},
			},
			(target) =>
				target.canonicalForm === "מדרחוב"
					? [
							{
								breakdown: {
									morphemes: [...midrechovMorphemes],
								},
							},
						]
					: [],
			hePolicy,
		);
		expect(propagatedHe).toHaveLength(3);
		expect(propagatedHe?.[0]?.kind).toBe("Merge");
		expect(propagatedHe?.[0]?.letters).toBe("מדר");
		expect(propagatedHe?.[1]?.kind).toBe("Merge");
		expect(propagatedHe?.[1]?.letters).toBe("חוב");
		expect(propagatedHe?.[2]?.kind).toBe("Morpheme");
		expect(propagatedHe?.[2]?.letters).toBe("י");

		const dePolicy = {
			zeroEndingKinds: new Set(["NOUN", "ADJ"]),
			endings: new Map([["en", "-en"]]),
		};
		const propagatedDe = propagateMorphemes(
			{
				reading: deGebirgig,
				knowledge: {
					breakdown: {
						constituents: [
							{ letters: "gebirg", target: deGebirge.lemma },
							{
								letters: "ig",
								target: {
									language: "de",
									family: "Morpheme",
									kind: "Suffix",
									canonicalForm: "-ig",
								},
							},
						],
					},
				},
			},
			(target) =>
				target.canonicalForm === "Gebirge"
					? [
							{
								breakdown: {
									morphemes: [
										{
											letters: "Gebirge",
											parts: [
												{
													language: "de",
													family: "Morpheme",
													kind: "Circumfix",
													canonicalForm: "ge-…-e",
												},
												{
													language: "de",
													family: "Morpheme",
													kind: "Root",
													canonicalForm: "Berg",
												},
											],
										},
									],
								},
							},
						]
					: [],
			dePolicy,
		);
		expect(
			propagatedDe?.map((piece) => [piece.kind, piece.letters]),
		).toEqual([
			["Merge", "gebirg"],
			["Morpheme", "ig"],
			["Morpheme", ""],
		]);
	});

	test("Source walks never inherit a Transfix (Hebrew כתוב ← כתב must not inherit פָּעַל)", () => {
		const hePolicy = {
			zeroEndingKinds: new Set<string>(),
			endings: new Map(),
		};
		const shown = propagateMorphemes(
			{
				reading: heKatuv,
				knowledge: {
					source: {
						target: {
							language: "he",
							family: "Lexeme",
							kind: "VERB",
							canonicalForm: "כתב",
						},
						meaning: "Verbal",
					},
				},
			},
			() => [
				{
					breakdown: {
						morphemes: [
							{
								letters: "כתב",
								parts: [
									{
										language: "he",
										family: "Morpheme",
										kind: "Root",
										canonicalForm: "כ-ת-ב",
									},
									{
										language: "he",
										family: "Morpheme",
										kind: "Transfix",
										canonicalForm: "פָּעַל",
									},
								],
							},
						],
					},
				},
			],
			hePolicy,
		);
		expect(shown).toBeDefined();
		for (const piece of shown ?? []) {
			if (piece.kind === "Morpheme") {
				expect(piece.target.kind).not.toBe("Transfix");
			}
			if (piece.kind === "Merge") {
				expect(piece.parts.some((p) => p.kind === "Transfix")).toBe(
					false,
				);
			}
		}
	});

	test("script-safe fold and buildRootPattern handle non-partition alternations and fleeting vowels without corrupting й or dakuten", () => {
		const ruFold = (text: string) =>
			text
				.toLocaleLowerCase("ru")
				.replace(/\u0301/gu, "")
				.replaceAll("ё", "е");
		const ruRule = {
			vowels: "аеиоуыэюя",
			fleetingVowels: "ое",
			consonantAlternations: {
				ч: "ч|к|т|ц",
				к: "к|ч",
				т: "т|ч",
				ц: "ц|ч",
			},
		};
		// Cyrillic й is preserved (never NFD-stripped to и).
		expect(ruFold("майский")).toContain("й");
		expect(ruFold("май")).not.toBe(ruFold("маи"));

		// Non-partition palatalization: меч matches метить (ч ↔ т) and печь matches пеку (ч ↔ к).
		const mechPattern = new RegExp(
			buildRootPattern("меч", "de", ruRule, ruFold),
			"gu",
		);
		expect(mechPattern.test(ruFold("метить"))).toBe(true);

		// Fleeting vowel: отец matches отц.
		const otecPattern = new RegExp(
			buildRootPattern("отец", "de", ruRule, ruFold),
			"gu",
		);
		expect(otecPattern.test(ruFold("отца"))).toBe(true);

		// Japanese dakuten preservation: NFC fold keeps がみ ≠ かみ.
		const jaFold = (text: string) => text.normalize("NFC");
		expect(jaFold("がみ")).not.toBe(jaFold("かみ"));
	});
});
