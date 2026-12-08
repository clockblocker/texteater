import { expect, test } from "bun:test";
import {
	knowledgeChangeSchema,
	pendingSemanticRelationSchema,
	readingKnowledgeSchema,
	schemasFor,
} from "../src/schemas.js";

test("canonical schemas retain concrete Zod composition surfaces", () => {
	expect(
		readingKnowledgeSchema
			.pick({ definition: true })
			.parse({ definition: " x " }),
	).toEqual({ definition: "x" });
	expect(
		knowledgeChangeSchema.safeParse({
			kind: "Retract",
			aspect: "definition",
		}).success,
	).toBe(true);
	expect(
		pendingSemanticRelationSchema.shape.target.options.every(
			(schema) => schema.shape.family !== undefined,
		),
	).toBe(true);
});

test("canonical schemas reject malformed Dumling relation targets", () => {
	expect(
		readingKnowledgeSchema.safeParse({
			semanticRelations: { synonym: [{}] },
		}).success,
	).toBe(false);
});

test("Knowledge change schemas correlate structured aspects with their values", () => {
	expect(
		knowledgeChangeSchema.safeParse({
			kind: "Contribute",
			aspect: "breakdown",
			part: "morphemes",
			value: [
				{
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "Haus",
				},
			],
		}).success,
	).toBe(false);
});

test("schemasFor(language) restricts lemmas, unit shadows, and valency complements to one language", () => {
	const de = schemasFor("de");
	const nl = schemasFor("nl");
	const deShadow = {
		language: "de",
		family: "Lexeme",
		kind: "NOUN",
		canonicalForm: "Haus",
	};
	const nlShadow = {
		language: "nl",
		family: "Lexeme",
		kind: "NOUN",
		canonicalForm: "huis",
	};
	expect(de.linkTargetSchema.safeParse(deShadow).success).toBe(true);
	expect(de.linkTargetSchema.safeParse(nlShadow).success).toBe(false);
	expect(nl.linkTargetSchema.safeParse(nlShadow).success).toBe(true);
	expect(nl.linkTargetSchema.safeParse(deShadow).success).toBe(false);
	expect(
		de.valencyComplementSchema.safeParse({
			kind: "Adverbial",
			standIn: "Place",
		}).success,
	).toBe(true);
	expect(
		de.valencyComplementSchema.safeParse({
			kind: "Predicative",
			marker: "Voor",
		}).success,
	).toBe(false);
	expect(
		nl.valencyComplementSchema.safeParse({
			kind: "Adverbial",
			standIn: "Place",
		}).success,
	).toBe(true);
	expect(
		nl.valencyComplementSchema.safeParse({
			kind: "Predicative",
			marker: "Für",
		}).success,
	).toBe(false);
	expect(
		nl.valencyComplementSchema.safeParse({
			kind: "Case",
			governedCase: "Acc",
		}).success,
	).toBe(false);
});
