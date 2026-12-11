import { type Infer, v } from "convex/values";
import { attitudeValues, registerValues, varietyValues } from "dumrel";
import {
	explanationLanguageValidator,
	literalUnion,
	supportedTargetLanguageValidator,
} from "../../model/coreValidators";
import { formationsValidator } from "../notes/breakdown";

const lensKindValidator = v.union(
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

const lensCatalogCardValidator = v.object({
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

const facetedLensRowValidator = v.object({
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

const matrixCellChipValidator = v.object({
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

const comparativeEndpointValidator = v.object({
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

const hubFormalCueValidator = v.object({
	guideId: v.string(),
	bandId: v.string(),
	certainty: v.union(
		v.literal("always"),
		v.literal("usually"),
		v.literal("split"),
		v.literal("inherits"),
		v.literal("conditional"),
	),
	label: v.string(),
	condition: v.optional(v.string()),
	tone: v.optional(
		v.union(
			v.literal("neutral"),
			v.literal("trigger"),
			v.literal("effect"),
			v.literal("contrast"),
			v.literal("masculine"),
			v.literal("feminine"),
			v.literal("neuter"),
			v.literal("common"),
		),
	),
	guideTitle: v.string(),
	bandLabel: v.string(),
	target: v.object({
		kind: v.literal("Guide"),
		guideId: v.string(),
		bandId: v.string(),
		title: v.string(),
	}),
});

const hubMorphemeSenseValidator = v.object({
	label: v.optional(v.string()),
	gloss: v.string(),
	coreFunction: v.string(),
	derivedPos: v.optional(v.string()),
	derivedGender: v.optional(v.string()),
	readingHint: v.optional(v.string()),
	formalCues: v.optional(v.array(hubFormalCueValidator)),
	examples: v.array(v.string()),
});

const hubMorphemePartValidator = v.object({
	kind: v.string(),
	canonicalForm: v.string(),
	gloss: v.optional(v.string()),
	target: v.object({
		kind: v.literal("Lens"),
		lensKind: v.literal("hub"),
		language: supportedTargetLanguageValidator,
		canonicalForm: v.string(),
		family: v.literal("Morpheme"),
		formKind: v.string(),
	}),
});

const hubRootHeaderValidator = v.object({
	rootShadowId: v.optional(v.id("shadows")),
	storedLemmaId: v.optional(v.id("lemmas")),
	storedReadings: v.array(
		v.object({
			readingId: v.id("readings"),
			emojiDescription: v.string(),
			gloss: v.optional(v.string()),
			definition: v.optional(v.string()),
		}),
	),
	baseLexemes: v.array(
		v.object({
			readingId: v.id("readings"),
			canonicalForm: v.string(),
			emojiDescription: v.string(),
			kind: v.string(),
			gender: v.optional(v.string()),
			gloss: v.optional(v.string()),
			encounterCount: v.optional(v.number()),
			target: v.object({
				kind: v.literal("Reading"),
				readingId: v.id("readings"),
			}),
		}),
	),
	rootFamilyModel: v.string(),
	truncatedAtDepth: v.optional(v.number()),
});

export const hubSpokeLensViewValidator = v.object({
	language: v.string(),
	canonicalForm: v.string(),
	family: v.string(),
	kind: v.string(),
	explanationLanguage: explanationLanguageValidator,
	defaultHeadedness: v.optional(
		v.union(
			v.literal("rightmost"),
			v.literal("leftmost"),
			v.literal("none"),
		),
	),
	morphemeHeader: v.optional(
		v.object({
			separability: v.optional(v.string()),
			gloss: v.string(),
			coreFunction: v.string(),
			senses: v.optional(v.array(hubMorphemeSenseValidator)),
			formalCues: v.optional(v.array(hubFormalCueValidator)),
			allomorphs: v.optional(v.array(v.string())),
			parts: v.optional(v.array(hubMorphemePartValidator)),
			examples: v.array(v.string()),
			seeGuideId: v.optional(v.string()),
			seeGuideTitle: v.optional(v.string()),
			showFormations: v.optional(v.boolean()),
		}),
	),
	rootHeader: v.optional(hubRootHeaderValidator),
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
