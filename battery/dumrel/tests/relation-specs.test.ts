import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import { checkRelationTargetsWithSpecs } from "../src/context.js";
import { projectSemanticRelationsWithSpecs } from "../src/project-semantic-relations.js";
import {
	directRelationsFor,
	type RelationSpecMap,
	universalRelationSpecs,
	validateRelationSpecs,
} from "../src/relations.js";
import { directSemanticRelationValues } from "../src/vocabulary.js";

function verbReading(
	canonicalForm: string,
	emojiDescription: string,
): Dumling.Reading<"en", "Lexeme", "VERB"> {
	return {
		unitKind: "Reading",
		lemma: {
			unitKind: "Lemma",
			language: "en",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm,
			coreFeatures: { abbr: null, extPos: null, phrasal: null },
		},
		emojiDescription,
	};
}

function nounReading(
	canonicalForm: string,
	emojiDescription: string,
): Dumling.Reading<"en", "Lexeme", "NOUN"> {
	return {
		unitKind: "Reading",
		lemma: {
			unitKind: "Lemma",
			language: "en",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm,
			coreFeatures: {
				abbr: null,
				extPos: null,
				numForm: null,
				numType: null,
			},
		},
		emojiDescription,
	};
}

describe("Case 3: Unified extensible RelationSpec registry (#1395)", () => {
	test("directRelationsFor returns canonical direct relations for every registered language", () => {
		for (const language of ["de", "nl", "en", "he"] as const) {
			expect(directRelationsFor(language)).toEqual(
				directSemanticRelationValues,
			);
		}
	});

	test("many-to-one inverse (honorific & humble -> neutral) projects cleanly with zero cross-leakage and is strictly projection-only", () => {
		const keigoSpecs: RelationSpecMap = {
			honorific: {
				inverse: "neutral",
				substituteThroughSynonyms: false,
				transitive: false,
			},
			humble: {
				inverse: "neutral",
				substituteThroughSynonyms: false,
				transitive: false,
			},
		};
		const taberu = verbReading("eat", "🍽");
		const meshiagaru = verbReading("dine", "👑");
		const itadaku = verbReading("partake", "🙇");
		const synEat = verbReading("consume", "🍽");

		const result = projectSemanticRelationsWithSpecs(
			[
				{
					reading: taberu,
					knowledge: {
						semanticRelations: {
							synonym: [synEat.lemma],
							honorific: [meshiagaru.lemma],
							humble: [itadaku.lemma],
						},
					},
				},
				{ reading: meshiagaru, knowledge: {} },
				{ reading: itadaku, knowledge: {} },
				{ reading: synEat, knowledge: {} },
			],
			keigoSpecs,
		);
		expect(result.success).toBe(true);
		if (!result.success) return;

		const summary = result.value.map((edge) => [
			edge.source.lemma.canonicalForm,
			edge.relation,
			edge.target.unitKind === "Lemma"
				? edge.target.canonicalForm
				: edge.target.lemma.canonicalForm,
			edge.provenance,
		]);
		expect(summary).toContainEqual(["dine", "neutral", "eat", "inferred"]);
		expect(summary).toContainEqual([
			"partake",
			"neutral",
			"eat",
			"inferred",
		]);
		// Zero cross-leakage between honorific and humble, and no synonym propagation.
		expect(
			summary.filter(
				([source, relation]) =>
					source === "consume" &&
					(relation === "honorific" || relation === "humble"),
			),
		).toEqual([]);
		expect(
			summary.filter(
				([source, relation]) =>
					(source === "dine" && relation === "humble") ||
					(source === "partake" && relation === "honorific"),
			),
		).toEqual([]);

		// Registering the many-to-one inverse `neutral` as a direct relation is rejected.
		expect(() =>
			validateRelationSpecs({
				...universalRelationSpecs,
				...keigoSpecs,
				neutral: {
					inverse: "honorific",
					substituteThroughSynonyms: false,
				},
			}),
		).toThrow(/projection-only/);

		// Storing projection-only `neutral` directly on a Reading is rejected.
		const badDirect = projectSemanticRelationsWithSpecs(
			[
				{
					reading: meshiagaru,
					knowledge: {
						semanticRelations: { neutral: [taberu.lemma] },
					},
				},
				{ reading: taberu, knowledge: {} },
			],
			keigoSpecs,
		);
		expect(badDirect.success).toBe(false);
	});

	test("one-way cross-POS relation (inverse: null) projects zero inverses and enforces allowedTargetKinds", () => {
		const classifierSpec = {
			inverse: null,
			substituteThroughSynonyms: false,
			allowedSourceKinds: ["NOUN"] as const,
			allowedTargetKinds: ["NUM"] as const,
		};
		const classifierSpecs: RelationSpecMap = {
			...universalRelationSpecs,
			classifier: classifierSpec,
		};
		const book = nounReading("book", "📚");
		const measureWord: Dumling.Reading<"en", "Lexeme", "NUM"> = {
			unitKind: "Reading",
			lemma: {
				unitKind: "Lemma",
				language: "en",
				family: "Lexeme",
				kind: "NUM",
				canonicalForm: "volume",
				coreFeatures: {
					abbr: null,
					extPos: null,
					numForm: null,
					numType: null,
				},
			},
			emojiDescription: "🔢",
		};
		const wrongTarget = verbReading("read", "📖");

		// Cross-POS Lexeme NOUN -> Lexeme NUM passes relationSpace and allowedTargetKinds.
		expect(
			checkRelationTargetsWithSpecs(
				book,
				"classifier",
				[measureWord.lemma],
				classifierSpecs,
				{ source: ["classifier"], targets: ["classifier"] },
			),
		).toBeUndefined();

		// Wrong target Kind (VERB) is rejected by allowedTargetKinds.
		expect(
			checkRelationTargetsWithSpecs(
				book,
				"classifier",
				[wrongTarget.lemma],
				classifierSpecs,
				{ source: ["classifier"], targets: ["classifier"] },
			),
		).toBeDefined();

		// Projection keeps direct edge and projects zero inverse edges onto the classifier.
		const projected = projectSemanticRelationsWithSpecs(
			[
				{
					reading: book,
					knowledge: {
						semanticRelations: {
							classifier: [measureWord.lemma],
						},
					},
				},
				{ reading: measureWord, knowledge: {} },
			],
			{ classifier: classifierSpec },
		);
		expect(projected.success).toBe(true);
		if (!projected.success) return;
		expect(
			projected.value.filter(
				(edge) => edge.source.lemma.canonicalForm === "volume",
			),
		).toEqual([]);
		expect(
			projected.value.filter(
				(edge) =>
					edge.source.lemma.canonicalForm === "book" &&
					edge.relation === "classifier",
			),
		).toHaveLength(1);
	});

	test("substituteThroughSynonyms: false blocks synonym propagation and respects ADR 0011 polysemy closure", () => {
		const aspectSpecs: RelationSpecMap = {
			aspectPartner: {
				inverse: "aspectPartner",
				substituteThroughSynonyms: false,
				allowedSourceKinds: ["VERB"],
				allowedTargetKinds: ["VERB"],
			},
		};
		const takeImpf = verbReading("grab", "✋");
		const snatchSyn = verbReading("snatch", "✋");
		const takePerf1 = verbReading("seize", "✋");
		const takePerf2 = verbReading("seize", "🏰");

		// Single-Reading target: projects symmetric aspectPartner, never leaks to synonym.
		const single = projectSemanticRelationsWithSpecs(
			[
				{
					reading: takeImpf,
					knowledge: {
						semanticRelations: {
							synonym: [snatchSyn.lemma],
							aspectPartner: [takePerf1.lemma],
						},
					},
				},
				{ reading: snatchSyn, knowledge: {} },
				{ reading: takePerf1, knowledge: {} },
			],
			aspectSpecs,
		);
		expect(single.success).toBe(true);
		if (!single.success) return;
		const singleEdges = single.value.map((edge) => [
			edge.source.lemma.canonicalForm,
			edge.relation,
			edge.target.unitKind === "Lemma"
				? edge.target.canonicalForm
				: edge.target.lemma.canonicalForm,
			edge.provenance,
		]);
		expect(singleEdges).toContainEqual([
			"snatch",
			"synonym",
			"grab",
			"inferred",
		]);
		expect(singleEdges).not.toContainEqual([
			"snatch",
			"aspectPartner",
			"seize",
			"inferred",
		]);
		expect(singleEdges).toContainEqual([
			"seize",
			"aspectPartner",
			"grab",
			"inferred",
		]);

		// Universal 10 relations sort before language-pack relations deterministically.
		const grabRelations = single.value
			.filter((edge) => edge.source.lemma.canonicalForm === "grab")
			.map((edge) => edge.relation);
		expect(grabRelations).toEqual(["synonym", "aspectPartner"]);

		// Polysemous target (2 Readings): closes(Lemma) is false so Lemma-mode inverse stops (ADR 0011).
		const poly = projectSemanticRelationsWithSpecs(
			[
				{
					reading: takeImpf,
					knowledge: {
						semanticRelations: {
							aspectPartner: [takePerf1.lemma],
						},
					},
				},
				{ reading: takePerf1, knowledge: {} },
				{ reading: takePerf2, knowledge: {} },
			],
			aspectSpecs,
		);
		expect(poly.success).toBe(true);
		if (!poly.success) return;
		expect(
			poly.value.filter(
				(edge) => edge.source.lemma.canonicalForm === "seize",
			),
		).toEqual([]);
	});

	test("transitive closure runs before inverse projection so transitive hops project their inverses", () => {
		const hierarchySpecs: RelationSpecMap = {
			broader: {
				inverse: "narrower",
				substituteThroughSynonyms: true,
				transitive: true,
			},
			narrower: {
				inverse: "broader",
				substituteThroughSynonyms: true,
				transitive: true,
			},
		};
		const poodle = nounReading("Pudel", "🐩");
		const dog = nounReading("Hund", "🐕");
		const animal = nounReading("Tier", "🐾");

		const projected = projectSemanticRelationsWithSpecs(
			[
				{
					reading: poodle,
					knowledge: { semanticRelations: { broader: [dog.lemma] } },
				},
				{
					reading: dog,
					knowledge: {
						semanticRelations: { broader: [animal.lemma] },
					},
				},
				{ reading: animal, knowledge: {} },
			],
			hierarchySpecs,
		);
		expect(projected.success).toBe(true);
		if (!projected.success) return;

		const edges = projected.value.map((edge) => [
			edge.source.lemma.canonicalForm,
			edge.relation,
			edge.target.unitKind === "Reading"
				? edge.target.lemma.canonicalForm
				: edge.target.canonicalForm,
			edge.provenance,
		]);
		expect(edges).toContainEqual(["Pudel", "broader", "Tier", "inferred"]);
		expect(edges).toContainEqual(["Tier", "narrower", "Pudel", "inferred"]);

		// Symmetric transitive relation (`Alpha -equiv-> Beta` and `Gamma -equiv-> Beta`)
		// closes both directions across the shared node (`Alpha <-> Gamma`).
		const equivSpecs: RelationSpecMap = {
			equiv: {
				inverse: "equiv",
				substituteThroughSynonyms: false,
				transitive: true,
			},
		};
		const alpha = nounReading("Alpha", "🅰️");
		const beta = nounReading("Beta", "🅱️");
		const gamma = nounReading("Gamma", "🌀");
		const symProjected = projectSemanticRelationsWithSpecs(
			[
				{
					reading: alpha,
					knowledge: { semanticRelations: { equiv: [beta.lemma] } },
				},
				{ reading: beta, knowledge: {} },
				{
					reading: gamma,
					knowledge: { semanticRelations: { equiv: [beta.lemma] } },
				},
			],
			equivSpecs,
		);
		expect(symProjected.success).toBe(true);
		if (!symProjected.success) return;
		const symEdges = symProjected.value.map((edge) => [
			edge.source.lemma.canonicalForm,
			edge.relation,
			edge.target.unitKind === "Reading"
				? edge.target.lemma.canonicalForm
				: edge.target.canonicalForm,
			edge.provenance,
		]);
		expect(symEdges).toContainEqual([
			"Alpha",
			"equiv",
			"Gamma",
			"inferred",
		]);
		expect(symEdges).toContainEqual([
			"Gamma",
			"equiv",
			"Alpha",
			"inferred",
		]);
	});
});
