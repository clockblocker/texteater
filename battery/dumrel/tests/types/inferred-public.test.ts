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
			`"type PendingSemanticRelation = { relation: Dumrel.DirectSemanticRelation; target: Dumrel.UnitShadow; }"`,
		);
		expect(await inferred("DirectSemanticRelation")).toMatchInlineSnapshot(
			`"type DirectSemanticRelation = "antonym" | "endonym" | "holonym" | "hypernym" | "nearAntonym" | "nearSynonym" | "synonym""`,
		);
	}, 30_000);

	test("Reading Knowledge lists its aspects by their public types", async () => {
		expect(await inferred("ReadingKnowledge")).toMatchInlineSnapshot(
			`"type ReadingKnowledge = { transcription?: string | undefined; definition?: string | undefined; translations?: { en?: Array<Dumrel.Translation> | undefined; ru?: Array<Dumrel.Translation> | undefined; } | undefined; breakdown?: Breakdown | undefined; semanticRelations?: SemanticRelations | undefined; valency?: Array<Dumrel.ValencyPattern> | undefined; source?: Dumrel.Source | undefined; locutionType?: Dumrel.LocutionType | undefined; sayingType?: SayingType | undefined; formulaRole?: FormulaRole | undefined; }"`,
		);
		expect(await inferred("Breakdown")).toMatchInlineSnapshot(
			`"type Breakdown = { constituents?: Array<BreakdownPiece> | undefined; morphemes?: Array<BreakdownPiece> | undefined; }"`,
		);
		expect(await inferred("ValencyPattern")).toMatchInlineSnapshot(
			`"type ValencyPattern = Dumrel.ValencyComplement[]"`,
		);
		expect(await inferred("ValencyComplement")).toMatchInlineSnapshot(
			`"type ValencyComplement = { kind: "Case"; governedCase: "Nom" | "Acc" | "Dat" | "Gen"; } | { kind: "Preposition"; preposition: Dumling.Lemma<"de", "Lexeme", "ADP">; governedCase: Dumrel.GovernedCase; } | { kind: "Adverbial"; standIn: "Irgendwo" | "Irgendwohin" | "Irgendwie" | "IrgendwieLange" | "IrgendwieViel"; } | { kind: "Predicative"; marker: "None" | "Als" | "Für"; } | { kind: "Clause"; form: "ZuInfinitive" | "BareInfinitive" | "Dass" | "Ob" | "W"; preposition?: Dumling.Lemma<"de", "Lexeme", "ADP"> | undefined; } | { kind: "Reflexive"; governedCase: "Acc" | "Dat"; preposition?: Dumling.Lemma<"de", "Lexeme", "ADP"> | undefined; } | { kind: "Subject"; } | { kind: "DirectObject"; } | { kind: "Preposition"; preposition: Dumling.Lemma<"he", "Lexeme", "ADP">; } | { kind: "Subject"; } | { kind: "DirectObject"; } | { kind: "IndirectObject"; } | { kind: "Preposition"; preposition: Dumling.Lemma<"en", "Lexeme", "ADP">; } | { kind: "Reflexive"; preposition?: Dumling.Lemma<"en", "Lexeme", "ADP"> | undefined; } | { kind: "Subject"; } | { kind: "DirectObject"; } | { kind: "IndirectObject"; } | { kind: "Preposition"; preposition: Dumling.Lemma<"nl", "Lexeme", "ADP">; } | { kind: "Adverbial"; standIn: "Ergens" | "ErgensNaartoe" | "OpEenManier" | "Zolang" | "Zoveel"; } | { kind: "Predicative"; marker: "None" | "Als" | "Voor"; } | { kind: "Clause"; form: "TeInfinitive" | "BareInfinitive" | "Dat" | "Of" | "W"; preposition?: Dumling.Lemma<"nl", "Lexeme", "ADP"> | undefined; } | { kind: "Reflexive"; preposition?: Dumling.Lemma<"nl", "Lexeme", "ADP"> | undefined; }"`,
		);
	}, 30_000);

	test("Knowledge Settings and Request Masks spell out every aspect", async () => {
		expect(await inferred("KnowledgeSettings")).toMatchInlineSnapshot(
			`"type KnowledgeSettings = { transcription?: boolean | undefined; definition?: boolean | undefined; valency?: boolean | undefined; source?: boolean | undefined; locutionType?: boolean | undefined; sayingType?: boolean | undefined; formulaRole?: boolean | undefined; translations?: { en?: boolean | undefined; ru?: boolean | undefined; } | undefined; semanticRelations?: { synonym?: boolean | undefined; nearSynonym?: boolean | undefined; antonym?: boolean | undefined; nearAntonym?: boolean | undefined; hypernym?: boolean | undefined; hyponym?: boolean | undefined; meronym?: boolean | undefined; holonym?: boolean | undefined; endonym?: boolean | undefined; exonym?: boolean | undefined; } | undefined; }"`,
		);
		expect(await inferred("KnowledgeRequestMask")).toMatchInlineSnapshot(
			`"type KnowledgeRequestMask = { transcription?: null | undefined; definition?: null | undefined; valency?: null | undefined; source?: null | undefined; locutionType?: null | undefined; sayingType?: null | undefined; formulaRole?: null | undefined; translations?: { en?: null | undefined; ru?: null | undefined; } | undefined; semanticRelations?: { synonym?: null | undefined; nearSynonym?: null | undefined; antonym?: null | undefined; nearAntonym?: null | undefined; hypernym?: null | undefined; hyponym?: null | undefined; meronym?: null | undefined; holonym?: null | undefined; endonym?: null | undefined; exonym?: null | undefined; } | undefined; }"`,
		);
	}, 30_000);

	test("a Knowledge Change reads as its branches", async () => {
		expect(await inferred("KnowledgeChange", hover)).toMatchInlineSnapshot(
			`"type KnowledgeChange = { kind: "Contribute" | "Correct"; aspect: "transcription" | "definition"; value: string; } | { kind: "Retract"; aspect: "transcription" | "definition"; } | { kind: "Contribute" | "Correct"; aspect: "translations"; language: Dumrel.TranslationLanguage; value: Array<Dumrel.Translation>; } | ... 14 more ... | { ...; }"`,
		);
		expect(await inferred("ScalarKnowledgeChange")).toMatchInlineSnapshot(
			`"type ScalarKnowledgeChange = { kind: "Contribute" | "Correct"; aspect: "transcription" | "definition"; value: string; } | { kind: "Retract"; aspect: "transcription" | "definition"; } | { kind: "Contribute" | "Correct"; aspect: "translations"; language: Dumrel.TranslationLanguage; value: Array<Dumrel.Translation>; } | { kind: "Retract"; aspect: "translations"; language: Dumrel.TranslationLanguage; } | { kind: "Contribute" | "Correct"; aspect: "valency"; value: Array<Dumrel.ValencyPattern>; } | { kind: "Retract"; aspect: "valency"; pattern?: Dumrel.ValencyPattern | undefined; } | { kind: "Contribute" | "Correct"; aspect: "source"; value: Dumrel.Source; } | { kind: "Retract"; aspect: "source"; } | { kind: "Contribute" | "Correct"; aspect: "breakdown"; part: BreakdownPart; value: Array<BreakdownPiece>; } | { kind: "Retract"; aspect: "breakdown"; part: BreakdownPart; } | { kind: "Contribute" | "Correct"; aspect: "locutionType"; value: Dumrel.LocutionType; } | { kind: "Contribute" | "Correct"; aspect: "sayingType"; value: SayingType; } | { kind: "Contribute" | "Correct"; aspect: "formulaRole"; value: FormulaRole; } | { kind: "Retract"; aspect: "locutionType" | "sayingType" | "formulaRole"; }"`,
		);
		expect(
			await inferred("NounSynonymTargetCoordinates"),
		).toMatchInlineSnapshot(
			`"type NounSynonymTargetCoordinates = { language: "de"; family: "Lexeme" | "Locution"; }"`,
		);
	}, 30_000);
});
