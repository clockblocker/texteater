import {
	type MorphemeCatalogEntry,
	type MorphemeCatalogPartRef,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

export type CompoundParticleSpec = {
	readonly form: string;
	readonly tier?: "core" | "compound";
	readonly en: string;
	readonly ru: string;
	readonly detailEn: string;
	readonly detailRu: string;
	readonly parts?: readonly MorphemeCatalogPartRef[];
	readonly examples: readonly string[];
};

export const p = (canonicalForm: string): MorphemeCatalogPartRef => ({
	kind: "Prefix",
	canonicalForm,
});

export const s = (canonicalForm: string): MorphemeCatalogPartRef => ({
	kind: "Suffix",
	canonicalForm,
});

export function buildCompoundParticles(
	specs: readonly CompoundParticleSpec[],
): readonly MorphemeCatalogEntry[] {
	return specs.map((spec) =>
		singleSenseMorpheme({
			language: "de",
			canonicalForm: spec.form,
			kind: "Prefix",
			separability: "Separable",
			derivedPos: "VERB",
			catalogTier: spec.tier ?? "compound",
			gloss: { en: spec.en, ru: spec.ru },
			coreFunction: { en: spec.detailEn, ru: spec.detailRu },
			formalCues: [
				{
					guideId: "de/separable-verbs",
					bandId: "separable",
					certainty: "always",
					slotVisibility: "earned",
					formationFilter: { pos: "VERB" },
				},
			],
			...(spec.parts ? { parts: spec.parts } : {}),
			examples: spec.examples,
		}),
	);
}
