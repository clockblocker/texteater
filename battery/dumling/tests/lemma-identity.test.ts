import { describe, expect, test } from "bun:test";
import {
	canonicalFormKey,
	foldCase,
	lemmaIdentityKey,
	normalizeForm,
	plainFormKey,
	readingIdentityKey,
	sameLemma,
	sameReading,
	syncretismView,
	syncretize,
} from "dumling";
import type { Lemma, Reading } from "dumling/types";

const interjection = (canonicalForm: string) =>
	({
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "INTJ",
		canonicalForm,
		coreFeatures: { partType: null },
	}) satisfies Lemma<"de", "Lexeme", "INTJ">;
/** Formal Sie is the third person plural with polite Form (system ADR 0044). */
const personal = (canonicalForm: string, polite: "Form" | null) =>
	({
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "PRON",
		canonicalForm,
		coreFeatures: {
			person: "3",
			polite,
			poss: null,
			pronType: "Prs",
			case: "Nom",
			number: "Plur",
			gender: null,
		},
	}) satisfies Lemma<"de", "Lexeme", "PRON">;

describe("case folding", () => {
	test("folds by the language's rules", () => {
		expect(foldCase("LOL", "de")).toBe("lol");
		expect(foldCase("Straße", "de")).toBe("straße");
		expect(foldCase("Hello", "en")).toBe("hello");
		expect(foldCase("שלום", "he")).toBe("שלום");
		expect(foldCase("\u0132sland", "nl")).toBe("ijsland");
		expect(foldCase("b\u0133na", "nl")).toBe("bijna");
	});
});

describe("form normalization", () => {
	test("trims, NFC-normalizes and writes an open slot as …", () => {
		expect(normalizeForm("  cafe\u0301 ")).toBe("caf\u00e9");
		expect(normalizeForm("um ... willen")).toBe("um … willen");
	});

	test("keys a bare Canonical Form as Lemma identity compares it", () => {
		expect(canonicalFormKey(" Um ... willen", "de")).toBe(
			canonicalFormKey("um … willen", "de"),
		);
		expect(canonicalFormKey("LOL", "de")).toBe("lol");
	});
});

describe("Lemma identity (system ADR 0002)", () => {
	test("ignores the case of the Canonical Form: LOL and lol are one INTJ", () => {
		expect(sameLemma(interjection("LOL"), interjection("lol"))).toBe(true);
		expect(lemmaIdentityKey(interjection("LOL"))).toBe(
			lemmaIdentityKey(interjection("lol")),
		);
		expect(sameLemma(interjection("hurra"), interjection("Hurra"))).toBe(
			true,
		);
	});

	test("keeps words apart by Kind: NOUN Morgen and ADV morgen", () => {
		const noun = {
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "Morgen",
			coreFeatures: { gender: "Masc" },
		} satisfies Lemma<"de", "Lexeme", "NOUN">;
		const adverb = {
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "ADV",
			canonicalForm: "morgen",
			coreFeatures: { comparable: null },
		} satisfies Lemma<"de", "Lexeme", "ADV">;
		expect(sameLemma(noun, adverb)).toBe(false);
	});

	test("keeps words apart by Core gender as written: Balg (child) mixed and der Balg (skin)", () => {
		const balg = (
			gender: Lemma<"de", "Lexeme", "NOUN">["coreFeatures"]["gender"],
		) =>
			({
				unitKind: "Lemma",
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Balg",
				coreFeatures: { gender },
			}) satisfies Lemma<"de", "Lexeme", "NOUN">;
		const child = balg({ mixed: ["Masc", "Neut"] });
		expect(sameLemma(child, balg("Masc"))).toBe(false);
		expect(sameLemma(child, balg({ mixed: ["Masc", "Neut"] }))).toBe(true);
	});

	test("keeps words apart by Core: formal Sie and third-person sie", () => {
		expect(sameLemma(personal("Sie", "Form"), personal("sie", null))).toBe(
			false,
		);
		expect(
			sameLemma(personal("Sie", "Form"), personal("sie", "Form")),
		).toBe(true);
	});

	test("keeps words apart by spelling and Family", () => {
		expect(sameLemma(interjection("lol"), interjection("lool"))).toBe(
			false,
		);
		const locution = {
			...interjection("ach so"),
			family: "Locution",
			coreFeatures: {},
		} as unknown as Lemma;
		expect(sameLemma(interjection("ach so"), locution)).toBe(false);
	});

	test("counts Core Features by their set values, in any order", () => {
		const reordered = {
			...personal("sie", null),
			coreFeatures: {
				gender: null,
				number: "Plur",
				case: "Nom",
				pronType: "Prs",
				person: "3",
			},
		} as unknown as Lemma;
		expect(sameLemma(personal("sie", null), reordered)).toBe(true);
	});

	test("normalizes the Canonical Form as parsing would", () => {
		const slot = (canonicalForm: string) =>
			({
				unitKind: "Lemma",
				language: "de",
				family: "Locution",
				kind: "ADP",
				canonicalForm,
				coreFeatures: {},
			}) as unknown as Lemma;
		expect(sameLemma(slot(" Um ... willen"), slot("um … willen"))).toBe(
			true,
		);
	});
});

describe("Syncretism identity (system ADR 0046)", () => {
	const accusative = (
		canonicalForm: string,
		features: { number: "Sing" | "Plur"; polite?: "Form"; gender?: "Fem" },
	) =>
		({
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "PRON",
			canonicalForm,
			coreFeatures: {
				person: "3",
				polite: features.polite ?? null,
				poss: null,
				pronType: "Prs",
				case: "Acc",
				number: features.number,
				gender: features.gender ?? null,
			},
		}) satisfies Lemma<"de", "Lexeme", "PRON">;
	const feminine = accusative("sie", { number: "Sing", gender: "Fem" });
	const plural = accusative("sie", { number: "Plur" });
	const formal = accusative("Sie", { number: "Plur", polite: "Form" });
	const themOrYou = syncretize([plural, formal]);
	const herOrThem = syncretize([feminine, plural]);
	const herThemOrYou = syncretize([feminine, plural, formal]);

	test("adds the open features to the Lemma's key; the view shares it", () => {
		expect(lemmaIdentityKey(syncretismView(themOrYou) as Lemma)).toBe(
			lemmaIdentityKey(themOrYou),
		);
		expect(JSON.parse(lemmaIdentityKey(themOrYou)).at(-1)).toEqual([
			"polite",
		]);
		expect(JSON.parse(lemmaIdentityKey(plural))).toHaveLength(5);
	});

	test("differs from each unit's and from a plain Lemma with the same Core", () => {
		for (const unit of [plural, formal])
			expect(sameLemma(themOrYou, unit)).toBe(false);
		// 3pl-or-formal sie has plain 3pl sie's Core; only the list differs.
		expect(themOrYou.coreFeatures).toEqual(plural.coreFeatures);
		expect(sameLemma(themOrYou, plural)).toBe(false);
	});

	test("keeps the two-way and three-way sie apart", () => {
		expect(sameLemma(herOrThem, herThemOrYou)).toBe(false);
		expect(sameLemma(themOrYou, herThemOrYou)).toBe(false);
	});

	test("extends to the Reading key", () => {
		const reading = (lemma: Lemma) =>
			({ unitKind: "Reading", lemma, emojiDescription: "👥" }) as Reading;
		expect(readingIdentityKey(reading(themOrYou))).toBe(
			readingIdentityKey(reading(syncretismView(themOrYou) as Lemma)),
		);
		expect(readingIdentityKey(reading(themOrYou))).not.toBe(
			readingIdentityKey(reading(plural)),
		);
	});
});

describe("Reading identity", () => {
	const reading = (canonicalForm: string, emojiDescription: string) =>
		({
			unitKind: "Reading",
			lemma: interjection(canonicalForm),
			emojiDescription,
		}) satisfies Reading<"de", "Lexeme", "INTJ">;

	test("is the Lemma's identity and the Emoji Description", () => {
		expect(readingIdentityKey(reading("LOL", "😂"))).toBe(
			readingIdentityKey(reading("lol", "😂")),
		);
		expect(readingIdentityKey(reading("lol", "😂"))).not.toBe(
			readingIdentityKey(reading("lol", "🙄")),
		);
		expect(readingIdentityKey(reading("lol", "🖱️"))).toBe(
			readingIdentityKey(reading("lol", "🖱")),
		);
	});

	test("sameReading compares by the Reading key", () => {
		expect(sameReading(reading("LOL", "😂"), reading("lol", "😂"))).toBe(
			true,
		);
		expect(sameReading(reading("lol", "😂"), reading("lol", "🙄"))).toBe(
			false,
		);
	});

	test("of a Foreign Reading is its Lemma's", () => {
		const foreign = (canonicalForm: string) =>
			({
				unitKind: "Reading",
				lemma: {
					unitKind: "Lemma",
					language: "de",
					family: "Foreign",
					kind: "Foreign",
					canonicalForm,
					coreFeatures: { sourceLang: "en" },
				},
			}) as unknown as Reading;
		expect(readingIdentityKey(foreign("Whatever"))).toBe(
			readingIdentityKey(foreign("whatever")),
		);
	});
});

describe("plainFormKey (#1393)", () => {
	test("defaults to canonicalFormKey for languages without optional orthographic marks", () => {
		expect(plainFormKey("Straße", "de")).toBe(
			canonicalFormKey("Straße", "de"),
		);
		expect(plainFormKey("Ĳs", "nl")).toBe(canonicalFormKey("Ĳs", "nl"));
		expect(plainFormKey("Color", "en")).toBe(
			canonicalFormKey("Color", "en"),
		);
	});

	test("strips Hebrew niqqud/cantillation for plain lookup while keeping canonicalFormKey exact", () => {
		expect(plainFormKey("סֵפֶר", "he")).toBe("ספר");
		expect(plainFormKey("סַפָּר", "he")).toBe("ספר");
		expect(plainFormKey("ספר", "he")).toBe("ספר");
		expect(canonicalFormKey("סֵפֶר", "he")).not.toBe(
			canonicalFormKey("ספר", "he"),
		);
	});
});
