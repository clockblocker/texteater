import { describe, expect, test } from "bun:test";
import {
	authoredMembers,
	germanConnectors,
	germanMorphemeCatalog,
	germanParticles,
	morphemeCatalogFor,
} from "../src/inventories.js";

describe("ADR 0059: German Konnektoren Fixed Population, functionalFacets, and Morpheme Catalog", () => {
	test("authors single-word German CCONJ, SCONJ, and Konjunktionaladverbien connectors with typed facets", () => {
		expect(germanConnectors.length).toBeGreaterThanOrEqual(50);
		const wordClasses = new Set(
			germanConnectors.map((member) => member.lemma.kind),
		);
		expect(wordClasses).toEqual(new Set(["CCONJ", "SCONJ", "ADV"]));

		for (const member of germanConnectors) {
			expect(member.functionalFacets?.kind).toBe("connector");
			expect(member.knowledge.translations?.en?.length).toBeGreaterThan(
				0,
			);
			expect(member.knowledge.translations?.ru?.length).toBeGreaterThan(
				0,
			);
		}

		// Static pragmatic register tags live on ReadingKnowledge at $0 LLM cost.
		const obschon = germanConnectors.find(
			({ lemma }) => lemma.canonicalForm === "obschon",
		);
		expect(obschon?.knowledge.register).toBe("Literary");
		const dennoch = germanConnectors.find(
			({ lemma }) => lemma.canonicalForm === "dennoch",
		);
		expect(dennoch?.knowledge.register).toBe("Formal");
	});

	test("every German modal particle carries modalParticle functionalFacets and mal <-> einmal uses Reading targets", () => {
		const modalMembers = germanParticles.filter(
			({ lemma }) =>
				"partType" in lemma.coreFeatures &&
				lemma.coreFeatures.partType === "Mod",
		);
		expect(modalMembers.length).toBeGreaterThan(30);
		for (const member of modalMembers) {
			expect(member.functionalFacets?.kind).toBe("modalParticle");
			if (member.functionalFacets?.kind === "modalParticle") {
				expect(
					member.functionalFacets.clauseTypes.length,
				).toBeGreaterThan(0);
			}
		}

		const mal = modalMembers.find(
			({ lemma }) => lemma.canonicalForm === "mal",
		);
		expect(mal?.knowledge.register).toBe("Colloquial");
		expect(mal?.knowledge.semanticRelations?.targetKind).toBe("reading");

		const einmal = modalMembers.find(
			({ lemma }) => lemma.canonicalForm === "einmal",
		);
		expect(einmal?.knowledge.semanticRelations?.targetKind).toBe("reading");
	});

	test("hier- pronominal adverbs carry Formal register and pronominalAdverb facets without '(formal)' gloss hacks", () => {
		const hierfuer = authoredMembers.find(
			({ lemma }) =>
				lemma.language === "de" && lemma.canonicalForm === "hierfür",
		);
		expect(hierfuer?.knowledge.register).toBe("Formal");
		expect(hierfuer?.functionalFacets).toEqual({
			kind: "pronominalAdverb",
			series: "hier",
			preposition: "für",
		});
		const enText = (hierfuer?.knowledge.translations?.en ?? [])
			.flat()
			.map((p) => p.text)
			.join(" ");
		expect(enText).not.toContain("(formal)");
	});

	test("germanMorphemeCatalog provides complete EN/RU glosses with unique canonical forms", () => {
		expect(morphemeCatalogFor("de")).toBe(germanMorphemeCatalog);
		expect(germanMorphemeCatalog.length).toBeGreaterThan(45);
		const seen = new Set<string>();
		for (const entry of germanMorphemeCatalog) {
			const key = `${entry.kind}:${entry.canonicalForm}`;
			expect(seen.has(key), key).toBe(false);
			seen.add(key);
			expect(entry.gloss.en.trim().length).toBeGreaterThan(0);
			expect(entry.gloss.ru.trim().length).toBeGreaterThan(0);
			expect(entry.coreFunction.en.trim().length).toBeGreaterThan(0);
			expect(entry.coreFunction.ru.trim().length).toBeGreaterThan(0);
			expect(entry.examples.length).toBeGreaterThan(0);
		}
	});
});
