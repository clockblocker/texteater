import { afterAll, describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import { close, inferredType } from "typeprobe/testing";

afterAll(close);

type NounReading = Dumling.Reading<"de", "Lexeme", "NOUN">;

export type PendingSemanticRelation = Dumrel.PendingSemanticRelation;
export type DirectSemanticRelation = Dumrel.DirectSemanticRelation;
export type ReadingKnowledge = Dumrel.ReadingKnowledge;
export type KnowledgeSettings = Dumrel.KnowledgeSettings;
export type KnowledgeRequestMask = Dumrel.KnowledgeRequestMask;
export type Breakdown = NonNullable<Dumrel.ReadingKnowledge["breakdown"]>;
export type ValencyPattern = Dumrel.ValencyPattern;
export type ValencyComplement = Dumrel.ValencyComplement;
export type GermanValencyComplement = Dumrel.ValencyComplement<"de">;
export type GermanLinkTarget = Dumrel.LinkTarget<"de">;
export type GermanParadigmChange = Dumrel.ParadigmChange<"de">;
export type KnowledgeChange = Dumrel.KnowledgeChange;
export type ScalarKnowledgeChange = Exclude<
	Dumrel.KnowledgeChange,
	{ aspect: "semanticRelations" }
>;
type NounSynonymReadingChange = Extract<
	Dumrel.KnowledgeChange<NounReading>,
	{
		kind: "Contribute" | "Correct";
		relation: "synonym";
		targetKind: "reading";
	}
>;
export type NounSynonymTargetCoordinates = Pick<
	NounSynonymReadingChange["value"][number]["lemma"],
	"language" | "family"
>;

const full = { full: true } as const;
const hover = { full: false } as const;
const inferred = (name: string, options: typeof full | typeof hover = full) =>
	inferredType(import.meta.url, { name, ...options });

describe("public Dumrel types read as their Domain names", () => {
	test("a Pending Semantic Relation names its relation and Unit Shadow", async () => {
		expect(await inferred("PendingSemanticRelation")).toMatchInlineSnapshot(
			`"type PendingSemanticRelation = { relation: Dumrel.DirectSemanticRelation; target: Dumrel.UnitShadow<Dumling.Language>; }"`,
		);
		expect(await inferred("DirectSemanticRelation")).toMatchInlineSnapshot(
			`"type DirectSemanticRelation = "antonym" | "endonym" | "holonym" | "hypernym" | "nearAntonym" | "nearSynonym" | "synonym""`,
		);
	}, 30_000);

	test("Reading Knowledge lists its aspects by their public types", async () => {
		expect(await inferred("ReadingKnowledge")).toMatchInlineSnapshot(
			`"type ReadingKnowledge = { hebrewParadigm?: { forms: Array<{ form: string; features: { gender?: ("Masc" | "Fem") | undefined; number?: ("Sing" | "Plur" | "Dual") | undefined; person?: ("1" | "2" | "3") | undefined; tense?: ("Past" | "Fut") | undefined; verbForm?: ("Inf" | "Part") | undefined; mood?: "Imp" | undefined; definite?: ("Ind" | "Def" | "Cons") | undefined; voice?: ("Act" | "Mid" | "Pass") | undefined; polarity?: ("Pos" | "Neg") | undefined; }; }>; } | undefined; transcription?: string | undefined; displayForm?: string | undefined; definition?: string | undefined; translations?: { en?: Array<Dumrel.Translation> | undefined; ru?: Array<Dumrel.Translation> | undefined; } | undefined; breakdown?: Breakdown<Dumling.Language> | undefined; semanticRelations?: SemanticRelations<Dumling.Language> | undefined; valency?: Dumrel.ValencyPattern<Dumling.Language>[] | undefined; source?: Dumrel.Source<Dumling.Language> | undefined; locutionType?: Dumrel.LocutionType | undefined; sayingType?: SayingType | undefined; formulaRole?: FormulaRole | undefined; }"`,
		);
		expect(await inferred("Breakdown")).toMatchInlineSnapshot(
			`"type Breakdown = { constituents?: BreakdownPiece<Dumling.Language>[] | undefined; morphemes?: BreakdownPiece<Dumling.Language>[] | undefined; }"`,
		);
		expect(await inferred("ValencyPattern")).toMatchInlineSnapshot(
			`"type ValencyPattern = Dumrel.ValencyComplement<Dumling.Language>[]"`,
		);
		expect(await inferred("ValencyComplement")).toMatchInlineSnapshot(
			`"type ValencyComplement = Dumrel.DutchValencyComplement | EnglishValencyComplement | Dumrel.GermanValencyComplement | HebrewValencyComplement"`,
		);
		expect(await inferred("GermanValencyComplement")).toContain(
			'Dumling.Lemma<"de", "Lexeme", "ADP">',
		);
		expect(await inferred("GermanValencyComplement")).not.toContain('"nl"');
		expect(await inferred("GermanLinkTarget")).toContain(
			"DeLexemeNounLemma",
		);
		expect(await inferred("GermanLinkTarget")).toContain("DeUnitShadow");
		expect(await inferred("GermanLinkTarget")).not.toContain("NlLexeme");
		expect(await inferred("GermanLinkTarget")).not.toContain("EnLexeme");
		expect(await inferred("GermanLinkTarget")).not.toContain("HeLexeme");
		expect(await inferred("GermanLinkTarget")).not.toContain(
			"NlUnitShadow",
		);
		expect(await inferred("GermanParadigmChange")).toContain(
			"DeLexemeNounReading",
		);
		expect(await inferred("GermanParadigmChange")).not.toContain(
			"NlLexeme",
		);
	}, 30_000);

	test("Knowledge Settings and Request Masks spell out every aspect", async () => {
		expect(await inferred("KnowledgeSettings")).toMatchInlineSnapshot(
			`"type KnowledgeSettings = { transcription?: boolean | undefined; displayForm?: boolean | undefined; definition?: boolean | undefined; valency?: boolean | undefined; source?: boolean | undefined; locutionType?: boolean | undefined; sayingType?: boolean | undefined; formulaRole?: boolean | undefined; hebrewParadigm?: boolean | undefined; translations?: { en?: boolean | undefined; ru?: boolean | undefined; } | undefined; semanticRelations?: { synonym?: boolean | undefined; nearSynonym?: boolean | undefined; antonym?: boolean | undefined; nearAntonym?: boolean | undefined; hypernym?: boolean | undefined; hyponym?: boolean | undefined; meronym?: boolean | undefined; holonym?: boolean | undefined; endonym?: boolean | undefined; exonym?: boolean | undefined; } | undefined; }"`,
		);
		expect(await inferred("KnowledgeRequestMask")).toMatchInlineSnapshot(
			`"type KnowledgeRequestMask = { transcription?: null | undefined; displayForm?: null | undefined; definition?: null | undefined; valency?: null | undefined; source?: null | undefined; locutionType?: null | undefined; sayingType?: null | undefined; formulaRole?: null | undefined; hebrewParadigm?: null | undefined; translations?: { en?: null | undefined; ru?: null | undefined; } | undefined; semanticRelations?: { synonym?: null | undefined; nearSynonym?: null | undefined; antonym?: null | undefined; nearAntonym?: null | undefined; hypernym?: null | undefined; hyponym?: null | undefined; meronym?: null | undefined; holonym?: null | undefined; endonym?: null | undefined; exonym?: null | undefined; } | undefined; }"`,
		);
	}, 30_000);

	test("a Knowledge Change reads as its branches", async () => {
		expect(await inferred("KnowledgeChange", hover)).toMatchInlineSnapshot(
			`"type KnowledgeChange = { kind: "Contribute" | "Correct"; aspect: "hebrewParadigm"; value: { forms: Array<{ form: string; features: { gender?: ("Masc" | "Fem") | undefined; number?: ("Sing" | "Plur" | "Dual") | undefined; person?: ("1" | "2" | "3") | undefined; tense?: ("Past" | "Fut") | undefined; verbForm?: ("Inf" | "Part") | undefined; ..."`,
		);
		expect(await inferred("ScalarKnowledgeChange")).toMatchInlineSnapshot(
			`"type ScalarKnowledgeChange = { kind: "Contribute" | "Correct"; aspect: "hebrewParadigm"; value: { forms: Array<{ form: string; features: { gender?: ("Masc" | "Fem") | undefined; number?: ("Sing" | "Plur" | "Dual") | undefined; person?: ("1" | "2" | "3") | undefined; tense?: ("Past" | "Fut") | undefined; verbForm?: ("Inf" | "Part") | undefined; mood?: "Imp" | undefined; definite?: ("Ind" | "Def" | "Cons") | undefined; voice?: ("Act" | "Mid" | "Pass") | undefined; polarity?: ("Pos" | "Neg") | undefined; }; }>; }; } | { kind: "Retract"; aspect: "hebrewParadigm"; } | { kind: "Contribute" | "Correct"; aspect: "transcription" | "displayForm" | "definition"; value: string; } | { kind: "Retract"; aspect: "transcription" | "displayForm" | "definition"; } | { kind: "Contribute" | "Correct"; aspect: "translations"; language: Dumrel.TranslationLanguage; value: Array<Dumrel.Translation>; } | { kind: "Retract"; aspect: "translations"; language: Dumrel.TranslationLanguage; } | { kind: "Contribute" | "Correct"; aspect: "valency"; value: Dumrel.ValencyPattern<Dumling.Language>[]; } | { kind: "Retract"; aspect: "valency"; pattern?: Dumrel.ValencyPattern<Dumling.Language> | undefined; } | { kind: "Contribute" | "Correct"; aspect: "source"; value: Dumrel.Source<Dumling.Language>; } | { kind: "Retract"; aspect: "source"; } | { kind: "Contribute" | "Correct"; aspect: "breakdown"; part: BreakdownPart; value: BreakdownPiece<Dumling.Language>[]; } | { kind: "Retract"; aspect: "breakdown"; part: BreakdownPart; } | { kind: "Contribute" | "Correct"; aspect: "locutionType"; value: Dumrel.LocutionType; } | { kind: "Contribute" | "Correct"; aspect: "sayingType"; value: SayingType; } | { kind: "Contribute" | "Correct"; aspect: "formulaRole"; value: FormulaRole; } | { kind: "Retract"; aspect: "locutionType" | "sayingType" | "formulaRole"; }"`,
		);
		expect(
			await inferred("NounSynonymTargetCoordinates"),
		).toMatchInlineSnapshot(
			`"type NounSynonymTargetCoordinates = { language: "de"; family: "Lexeme" | "Locution"; }"`,
		);
	}, 30_000);
});
