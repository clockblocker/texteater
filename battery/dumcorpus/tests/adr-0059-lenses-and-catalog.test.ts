import { describe, expect, test } from "bun:test";
import { zeroEndingCanonicalForm } from "dumling";
import { authoredGuides } from "../src/guides.js";
import { germanConnectors } from "../src/inventories/de/connectors.js";
import {
	dutchMorphemeCatalog,
	germanMorphemeCatalog,
	morphemeCatalogFor,
	morphemeCatalogLanguages,
	morphemeKeyFor,
} from "../src/inventories/de/morpheme-catalog.js";
import { dutchInterfixes } from "../src/inventories/nl/morphology.js";
import {
	allMorphemeCatalogEntries,
	authoredMembers,
	dutchInseparablePrefixes,
	dutchMorphemePolicy,
	dutchSeparableParticles,
	germanCitationEndings,
	germanHyphenPrefixes,
	germanInterfixes,
	germanParticles,
	germanPrefixes,
	germanSeparableParticles,
	germanSuffixes,
} from "../src/inventories.js";

type CatalogEntry = (typeof allMorphemeCatalogEntries)[number];

function assertHyphenFormat(entry: CatalogEntry, key: string) {
	if (entry.kind === "Prefix") {
		expect(entry.canonicalForm.endsWith("-"), key).toBe(true);
		expect(entry.canonicalForm.startsWith("-"), key).toBe(false);
		return;
	}
	if (entry.kind === "Suffix" || entry.kind === "Suffixoid") {
		expect(entry.canonicalForm.startsWith("-"), key).toBe(true);
		expect(entry.canonicalForm.endsWith("-"), key).toBe(false);
		return;
	}
	if (entry.kind === "Interfix") {
		expect(entry.canonicalForm.startsWith("-"), key).toBe(true);
		expect(entry.canonicalForm.endsWith("-"), key).toBe(true);
		expect(entry.showFormations, key).toBe(true);
		return;
	}
	if (entry.kind === "Ending") {
		expect(entry.showFormations, key).toBe(false);
		if (entry.canonicalForm !== zeroEndingCanonicalForm) {
			expect(entry.canonicalForm.startsWith("-"), key).toBe(true);
			expect(entry.canonicalForm.endsWith("-"), key).toBe(false);
		}
	}
}

function indexAndVerifyCatalogEntries(guideIds: ReadonlySet<string>) {
	const byKey = new Map<string, CatalogEntry>();
	const aliasKeys = new Map<string, string>();
	for (const entry of allMorphemeCatalogEntries) {
		const key = morphemeKeyFor(
			entry.language,
			entry.kind,
			entry.canonicalForm,
		);
		expect(byKey.has(key), `duplicate morpheme key ${key}`).toBe(false);
		byKey.set(key, entry);
		assertHyphenFormat(entry, key);

		expect(entry.gloss.en.trim().length, key).toBeGreaterThan(0);
		expect(entry.gloss.ru.trim().length, key).toBeGreaterThan(0);
		expect(entry.coreFunction.en.trim().length, key).toBeGreaterThan(0);
		expect(entry.coreFunction.ru.trim().length, key).toBeGreaterThan(0);
		expect(entry.senses.length, key).toBeGreaterThan(0);
		expect(entry.examples.length, key).toBeGreaterThan(0);
		for (const sense of entry.senses) {
			expect(sense.gloss.en.trim().length, key).toBeGreaterThan(0);
			expect(sense.gloss.ru.trim().length, key).toBeGreaterThan(0);
			expect(sense.coreFunction.en.trim().length, key).toBeGreaterThan(0);
			expect(sense.coreFunction.ru.trim().length, key).toBeGreaterThan(0);
			expect(sense.examples.length, key).toBeGreaterThan(0);
			for (const ex of sense.examples) {
				const re = new RegExp(`\\b${ex}\\b`, "u");
				expect(
					re.test(sense.coreFunction.en),
					`${key} sense coreFunction.en leaks canned example "${ex}"`,
				).toBe(false);
				expect(
					re.test(sense.coreFunction.ru),
					`${key} sense coreFunction.ru leaks canned example "${ex}"`,
				).toBe(false);
				expect(
					re.test(sense.gloss.en),
					`${key} sense gloss.en leaks canned example "${ex}"`,
				).toBe(false);
				expect(
					re.test(sense.gloss.ru),
					`${key} sense gloss.ru leaks canned example "${ex}"`,
				).toBe(false);
			}
		}
		for (const ex of entry.examples) {
			const re = new RegExp(`\\b${ex}\\b`, "u");
			expect(
				re.test(entry.coreFunction.en),
				`${key} coreFunction.en leaks canned example "${ex}"`,
			).toBe(false);
			expect(
				re.test(entry.coreFunction.ru),
				`${key} coreFunction.ru leaks canned example "${ex}"`,
			).toBe(false);
		}
		if (entry.seeGuideId) {
			expect(
				guideIds.has(entry.seeGuideId),
				`missing guide ${entry.seeGuideId} referenced by ${key}`,
			).toBe(true);
		}
		for (const allomorph of entry.allomorphs ?? []) {
			const aKey = morphemeKeyFor(entry.language, entry.kind, allomorph);
			expect(aliasKeys.has(aKey), `colliding allomorph ${aKey}`).toBe(
				false,
			);
			aliasKeys.set(aKey, key);
		}
	}
	for (const entry of allMorphemeCatalogEntries) {
		for (const part of entry.parts ?? []) {
			const refKey = morphemeKeyFor(
				entry.language,
				part.kind,
				part.canonicalForm,
			);
			expect(
				byKey.has(refKey),
				`dangling part ${refKey} on ${entry.canonicalForm}`,
			).toBe(true);
		}
	}
	return byKey;
}

function assertGermanCatalogCoverage(byKey: ReadonlyMap<string, CatalogEntry>) {
	for (const prefix of [...germanPrefixes, ...germanHyphenPrefixes]) {
		expect(
			byKey.has(morphemeKeyFor("de", "Prefix", prefix.canonicalForm)),
			`missing DE prefix ${prefix.canonicalForm}`,
		).toBe(true);
	}
	for (const particle of germanSeparableParticles) {
		expect(
			byKey.has(morphemeKeyFor("de", "Prefix", `${particle}-`)),
			`missing DE separable particle ${particle}-`,
		).toBe(true);
	}
	for (const dual of [
		"durch-",
		"hinter-",
		"über-",
		"um-",
		"unter-",
		"voll-",
		"wider-",
		"wieder-",
	]) {
		expect(
			byKey.get(morphemeKeyFor("de", "Prefix", dual))?.separability,
		).toBe("Dual");
	}
	for (const suffix of germanSuffixes) {
		const entry = byKey.get(
			morphemeKeyFor("de", "Suffix", suffix.canonicalForm),
		);
		expect(
			entry,
			`missing DE suffix ${suffix.canonicalForm}`,
		).toBeDefined();
		if (`-${suffix.spelled}` !== suffix.canonicalForm) {
			expect(entry?.allomorphs).toContain(`-${suffix.spelled}`);
		}
	}
	for (const interfix of germanInterfixes) {
		expect(
			byKey.has(morphemeKeyFor("de", "Interfix", interfix)),
			`missing DE interfix ${interfix}`,
		).toBe(true);
	}
	for (const endings of Object.values(germanCitationEndings)) {
		for (const ending of endings ?? []) {
			const entry = byKey.get(
				morphemeKeyFor("de", "Ending", ending.canonicalForm),
			);
			expect(
				entry,
				`missing DE ending ${ending.canonicalForm}`,
			).toBeDefined();
			if (`-${ending.spelled}` !== ending.canonicalForm) {
				expect(entry?.allomorphs).toContain(`-${ending.spelled}`);
			}
		}
	}
	expect(
		byKey.has(morphemeKeyFor("de", "Ending", zeroEndingCanonicalForm)),
	).toBe(true);
}

function assertDutchCatalogCoverage(byKey: ReadonlyMap<string, CatalogEntry>) {
	for (const prefix of dutchInseparablePrefixes) {
		expect(
			byKey.get(morphemeKeyFor("nl", "Prefix", `${prefix}-`))
				?.separability,
		).toBe("Inseparable");
	}
	for (const particle of dutchSeparableParticles) {
		expect(
			byKey.has(morphemeKeyFor("nl", "Prefix", `${particle}-`)),
			`missing NL particle ${particle}-`,
		).toBe(true);
	}
	for (const interfix of dutchInterfixes) {
		expect(
			byKey.has(morphemeKeyFor("nl", "Interfix", interfix)),
			`missing NL interfix ${interfix}`,
		).toBe(true);
	}
	for (const canonicalEnding of new Set(
		dutchMorphemePolicy.endings.values(),
	)) {
		expect(
			byKey.has(morphemeKeyFor("nl", "Ending", canonicalEnding)),
			`missing NL ending ${canonicalEnding}`,
		).toBe(true);
	}
	expect(
		byKey.has(morphemeKeyFor("nl", "Ending", zeroEndingCanonicalForm)),
	).toBe(true);
	expect(
		byKey.get(morphemeKeyFor("nl", "Suffix", "-je"))?.allomorphs,
	).toEqual(["-tje", "-etje", "-pje", "-kje"]);
}

function assertCrossKindNonCollisions(
	byKey: ReadonlyMap<string, CatalogEntry>,
) {
	const cases = [
		["Prefix", "er-"],
		["Suffix", "-er"],
		["Interfix", "-er-"],
		["Prefix", "e-"],
		["Ending", "-e"],
		["Interfix", "-e-"],
		["Ending", "-en"],
		["Interfix", "-en-"],
		["Suffix", "-s"],
		["Interfix", "-s-"],
	] as const;
	for (const [kind, form] of cases) {
		expect(byKey.get(morphemeKeyFor("de", kind, form))?.kind).toBe(kind);
	}
}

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

	test("DE and NL morpheme catalogs achieve 100% inventory bijection, valid guide links, and zero cross-kind collisions", () => {
		expect(morphemeCatalogLanguages).toEqual(["de", "nl"]);
		expect(morphemeCatalogFor("de")).toBe(germanMorphemeCatalog);
		expect(morphemeCatalogFor("nl")).toBe(dutchMorphemeCatalog);
		expect(allMorphemeCatalogEntries.length).toBe(
			germanMorphemeCatalog.length + dutchMorphemeCatalog.length,
		);

		const guideIds = new Set(authoredGuides.map((g) => g.id));
		const byKey = indexAndVerifyCatalogEntries(guideIds);
		assertGermanCatalogCoverage(byKey);
		assertCrossKindNonCollisions(byKey);
		assertDutchCatalogCoverage(byKey);
	});
});
