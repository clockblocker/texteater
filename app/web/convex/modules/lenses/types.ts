import { type Infer, v } from "convex/values";
import { attitudeValues, registerValues, varietyValues } from "dumrel";
import {
	explanationLanguageValidator,
	literalUnion,
} from "../../model/coreValidators";
import { formationsValidator } from "../notes/breakdown";

export const lensKindValidator = v.union(
	v.literal("matrix"),
	v.literal("faceted"),
	v.literal("comparative"),
	v.literal("hubSpoke"),
);

export const facetedLensIdValidator = v.union(
	v.literal("konnektoren"),
	v.literal("modalpartikeln"),
	v.literal("adpositions"),
	v.literal("wh-adverbs"),
	v.literal("government"),
);

export const matrixLensIdValidator = v.union(
	v.literal("pronominaladverbien"),
	v.literal("de-posture-motion"),
);

export const comparativeAxisValidator = v.union(
	v.literal("causativeOf"),
	v.literal("converse"),
	v.literal("antonym"),
);

export const pragmaticBadgesValidator = v.object({
	register: v.optional(literalUnion(registerValues)),
	attitude: v.optional(literalUnion(attitudeValues)),
	variety: v.optional(v.array(literalUnion(varietyValues))),
});

export const lensCatalogCardValidator = v.object({
	id: v.string(),
	lensKind: lensKindValidator,
	title: v.string(),
	subtitle: v.string(),
	encounteredCount: v.number(),
	totalCount: v.number(),
	badge: v.optional(v.string()),
	/** Optional parameter payload for deep-linking (e.g. `facetKey`, `axis`, `canonicalForm`). */
	param: v.optional(v.string()),
});

export const lensCatalogValidator = v.object({
	language: v.string(),
	explanationLanguage: explanationLanguageValidator,
	closedClass: v.array(lensCatalogCardValidator),
	openMatrices: v.array(lensCatalogCardValidator),
	governmentFacets: v.array(
		v.object({
			facetKey: v.string(),
			facetKind: v.string(),
			label: v.string(),
			readingCount: v.number(),
			sampleForms: v.array(v.string()),
		}),
	),
	morphemeHubs: v.array(
		v.object({
			morphemeKey: v.string(),
			canonicalForm: v.string(),
			kind: v.string(),
			separability: v.optional(v.string()),
			gloss: v.string(),
			examples: v.array(v.string()),
		}),
	),
	comparativeAxes: v.array(lensCatalogCardValidator),
});

export const facetedLensRowValidator = v.object({
	rowKey: v.string(),
	readingKey: v.optional(v.string()),
	readingId: v.optional(v.id("readings")),
	canonicalForm: v.string(),
	displayForm: v.string(),
	emojiDescription: v.optional(v.string()),
	kind: v.string(),
	gloss: v.optional(v.string()),
	facets: v.record(v.string(), v.array(v.string())),
	valencySummary: v.optional(v.array(v.string())),
	pragmatics: pragmaticBadgesValidator,
	usageTip: v.optional(v.string()),
	seeGuideId: v.optional(v.string()),
	encounterCount: v.number(),
	isEncountered: v.boolean(),
	isAuthored: v.boolean(),
});

export const facetedLensViewValidator = v.object({
	lensId: facetedLensIdValidator,
	title: v.string(),
	subtitle: v.string(),
	facetKey: v.optional(v.string()),
	explanationLanguage: explanationLanguageValidator,
	columns: v.array(
		v.object({
			key: v.string(),
			label: v.string(),
			values: v.array(v.string()),
		}),
	),
	rows: v.array(facetedLensRowValidator),
	encounteredCount: v.number(),
	totalCount: v.number(),
});

export const matrixCellChipValidator = v.object({
	chipKey: v.string(),
	readingKey: v.optional(v.string()),
	readingId: v.optional(v.id("readings")),
	lemmaId: v.optional(v.id("lemmas")),
	displayForm: v.string(),
	canonicalForm: v.string(),
	emojiDescription: v.optional(v.string()),
	gloss: v.optional(v.string()),
	separability: v.optional(v.union(v.literal("Sep"), v.literal("Insep"))),
	senseCount: v.number(),
	encounterCount: v.number(),
	isEncountered: v.boolean(),
	isAuthored: v.boolean(),
	pragmatics: pragmaticBadgesValidator,
});

export const matrixLensViewValidator = v.object({
	lensId: matrixLensIdValidator,
	title: v.string(),
	subtitle: v.string(),
	explanationLanguage: explanationLanguageValidator,
	columnHeaders: v.array(
		v.object({
			key: v.string(),
			label: v.string(),
			sublabel: v.optional(v.string()),
		}),
	),
	rows: v.array(
		v.object({
			rowKey: v.string(),
			label: v.string(),
			sublabel: v.optional(v.string()),
			cells: v.array(
				v.object({
					columnKey: v.string(),
					chips: v.array(matrixCellChipValidator),
				}),
			),
		}),
	),
	encounteredCount: v.number(),
	totalCount: v.number(),
});

export const comparativeEndpointValidator = v.object({
	readingId: v.optional(v.id("readings")),
	lemmaId: v.optional(v.id("lemmas")),
	readingKey: v.optional(v.string()),
	canonicalForm: v.string(),
	emojiDescription: v.optional(v.string()),
	gender: v.optional(v.string()),
	kind: v.string(),
	gloss: v.optional(v.string()),
	valencySummary: v.optional(v.array(v.string())),
	pragmatics: pragmaticBadgesValidator,
	encounterCount: v.number(),
	isEncountered: v.boolean(),
});

export const comparativeLensViewValidator = v.object({
	axis: comparativeAxisValidator,
	title: v.string(),
	subtitle: v.string(),
	leftHeader: v.string(),
	rightHeader: v.string(),
	pairs: v.array(
		v.object({
			pairKey: v.string(),
			left: comparativeEndpointValidator,
			right: comparativeEndpointValidator,
			bothEncountered: v.boolean(),
		}),
	),
	encounteredCount: v.number(),
	totalCount: v.number(),
});

export const hubSpokeLensViewValidator = v.object({
	language: v.string(),
	canonicalForm: v.string(),
	family: v.string(),
	kind: v.string(),
	explanationLanguage: explanationLanguageValidator,
	morphemeHeader: v.optional(
		v.object({
			separability: v.optional(v.string()),
			gloss: v.string(),
			coreFunction: v.string(),
			examples: v.array(v.string()),
		}),
	),
	formations: formationsValidator,
	asHeadCount: v.number(),
	asModifierCount: v.number(),
	totalCount: v.number(),
	encounteredCount: v.number(),
});

export type LensCatalog = Infer<typeof lensCatalogValidator>;
export type FacetedLensView = Infer<typeof facetedLensViewValidator>;
export type MatrixLensView = Infer<typeof matrixLensViewValidator>;
export type ComparativeLensView = Infer<typeof comparativeLensViewValidator>;
export type HubSpokeLensView = Infer<typeof hubSpokeLensViewValidator>;
