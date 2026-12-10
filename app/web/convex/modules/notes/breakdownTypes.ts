import { type Infer, v } from "convex/values";
import type * as Dumrel from "dumrel/types";
import type { AuthoredCatalogMorpheme } from "../../../shared/authored-catalog";
import { supportedTargetLanguageValidator } from "../../model/coreValidators";

const breakdownLinkValidator = v.union(
	v.object({
		kind: v.literal("Reading"),
		readingId: v.id("readings"),
		lemmaId: v.id("lemmas"),
	}),
	v.object({ kind: v.literal("Lemma"), lemmaId: v.id("lemmas") }),
	v.object({ kind: v.literal("Shadow"), shadowId: v.id("shadows") }),
	v.object({
		kind: v.literal("Lens"),
		lensKind: v.literal("hub"),
		language: supportedTargetLanguageValidator,
		canonicalForm: v.string(),
		family: v.string(),
		formKind: v.string(),
		shadowId: v.optional(v.id("shadows")),
	}),
);

const breakdownTargetStateValidator = v.union(
	v.literal("Resolved"),
	v.literal("Authored"),
	v.literal("Unmet"),
	v.literal("Ambiguous"),
);

const breakdownMorphemeMetaValidator = v.object({
	separability: v.optional(v.string()),
	derivedPos: v.optional(v.string()),
	derivedGender: v.optional(v.string()),
	seeGuideId: v.optional(v.string()),
	showFormations: v.optional(v.boolean()),
	hasStoredRootExplanation: v.optional(v.boolean()),
});

const breakdownTargetValidator = v.object({
	canonicalForm: v.string(),
	family: v.string(),
	kind: v.string(),
	state: breakdownTargetStateValidator,
	gloss: v.optional(v.string()),
	emojiDescription: v.optional(v.string()),
	gender: v.optional(v.string()),
	isEncountered: v.optional(v.boolean()),
	candidateCount: v.optional(v.number()),
	morphemeMeta: v.optional(breakdownMorphemeMetaValidator),
	/** Null only when neither Lemma, Hub Lens, nor Shadow can be opened. */
	link: v.union(v.null(), breakdownLinkValidator),
});

/**
 * A Reading's Breakdown as its Note shows it (ADR 0050, ADR 0051): the
 * Constituents as stored, and the Morphemic Breakdown walked up them, with
 * every target enriched with state, localized gloss, gender, encounter status,
 * and its direct Note or Hub-Spoke Lens link.
 */
export const breakdownViewValidator = v.object({
	constituents: v.optional(
		v.array(
			v.object({
				letters: v.string(),
				/** Absent for filler: a citation ending, a space, a hyphen. */
				target: v.optional(breakdownTargetValidator),
				/** Present when a constituent itself holds a multi-target Merge atom. */
				parts: v.optional(v.array(breakdownTargetValidator)),
			}),
		),
	),
	morphemes: v.optional(
		v.array(
			v.object({
				letters: v.string(),
				kind: v.string(),
				/** Null for filler and for `Merge` atoms (which carry `parts`). */
				target: v.union(v.null(), breakdownTargetValidator),
				/** Present on 1-level `Merge` atoms (e.g. Hebrew Root x Transfix). */
				parts: v.optional(v.array(breakdownTargetValidator)),
			}),
		),
	),
});

export type BreakdownView = Infer<typeof breakdownViewValidator>;
export type BreakdownTarget = Infer<typeof breakdownTargetValidator>;

export type LoadBreakdownViewOptions = {
	readonly visitorId?: string;
	readonly explanationLanguage?: Dumrel.TranslationLanguage;
};

export function pickAuthoredMorphemeDisplay(
	morpheme: AuthoredCatalogMorpheme,
	explanationLanguage: Dumrel.TranslationLanguage,
	ownerKind: string,
): {
	readonly gloss: string;
	readonly derivedPos?: string;
	readonly derivedGender?: string;
} {
	const matchedSense =
		morpheme.senses.length > 1
			? morpheme.senses.find((sense) => sense.derivedPos === ownerKind)
			: undefined;
	if (matchedSense) {
		return {
			gloss:
				explanationLanguage === "ru"
					? matchedSense.gloss.ru
					: matchedSense.gloss.en,
			...(matchedSense.derivedPos
				? { derivedPos: matchedSense.derivedPos }
				: {}),
			...(matchedSense.derivedGender
				? { derivedGender: matchedSense.derivedGender }
				: {}),
		};
	}
	const lead = morpheme.senses[0];
	return {
		gloss:
			explanationLanguage === "ru" ? morpheme.glossRu : morpheme.glossEn,
		...(lead?.derivedPos ? { derivedPos: lead.derivedPos } : {}),
		...(lead?.derivedGender ? { derivedGender: lead.derivedGender } : {}),
	};
}
