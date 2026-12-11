import { isRecord } from "common-utils";
import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import { defaultHeadednessFor, rootFamilyModelFor } from "dumrel";
import type * as Dumrel from "dumrel/types";
import type {
	AuthoredCatalogMorphemeFormalCue,
	FormalCueCertainty,
} from "../../../shared/authored-catalog";
import { resolveGuideCopy } from "../../../shared/guide-matcher";
import type {
	CompiledAuthoredGuide,
	GuideAccumulatorBand,
} from "../../../shared/guide-types";
import { isSupportedTargetLanguage } from "../../../shared/supported-target-language";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import { loadFormations, loadRootFamilyFormations } from "../notes/breakdown";
import { extractOneLineGloss } from "../notes/knowledgeGloss";
import { unitReadingEmojiDescription } from "../notes/unitReadingFamilies";
import type { HubSpokeLensView } from "./types";

function countFormationStats(
	formations: Awaited<ReturnType<typeof loadFormations>>,
) {
	let asHeadCount = 0;
	let asModifierCount = 0;
	let totalCount = 0;
	let encounteredCount = 0;
	for (const group of formations) {
		for (const item of group.formations) {
			totalCount += 1;
			if ((item.encounterCount ?? 0) > 0) encounteredCount += 1;
			if (item.headRole === "head") asHeadCount += 1;
			else if (item.headRole === "modifier") asModifierCount += 1;
		}
	}
	return { asHeadCount, asModifierCount, totalCount, encounteredCount };
}

async function loadStoredRootReadings(
	ctx: QueryCtx,
	language: string,
	canonicalForm: string,
	preferredLangs: readonly Dumrel.TranslationLanguage[],
) {
	if (!isSupportedTargetLanguage(language)) {
		return { storedLemmaId: undefined, storedReadings: [] };
	}
	const folded = foldCase(canonicalForm, language);
	const lemmas = await ctx.db
		.query("lemmas")
		.withIndex("by_shadow_descriptor", (q) =>
			q
				.eq("language", language)
				.eq("foldedCanonicalForm", folded)
				.eq("family", "Morpheme")
				.eq("kind", "Root"),
		)
		.take(2);
	const lemma = lemmas[0];
	if (!lemma) return { storedLemmaId: undefined, storedReadings: [] };
	const readings = await ctx.db
		.query("readings")
		.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
		.take(5);
	const knows = await Promise.all(
		readings.map((r) =>
			ctx.db
				.query("accumulatedKnowledge")
				.withIndex("by_owner_reading_key", (q) =>
					q.eq("ownerReadingKey", r.readingKey),
				)
				.unique(),
		),
	);
	const storedReadings = readings.map((reading, idx) => {
		const know = knows[idx]?.knowledge;
		const gloss = extractOneLineGloss(know, preferredLangs);
		const definition =
			isRecord(know) && typeof know.definition === "string"
				? know.definition.trim()
				: undefined;
		return {
			readingId: reading._id,
			emojiDescription: unitReadingEmojiDescription(reading),
			...(gloss ? { gloss } : {}),
			...(definition ? { definition } : {}),
		};
	});
	return { storedLemmaId: lemma._id, storedReadings };
}

function pickLocalized(
	copy: { readonly en: string; readonly ru: string },
	lang: Dumrel.TranslationLanguage,
): string {
	return lang === "ru" ? copy.ru : copy.en;
}

function formatFormalCueLabel(
	cue: AuthoredCatalogMorphemeFormalCue,
	band: GuideAccumulatorBand,
	lang: Dumrel.TranslationLanguage,
): string {
	if (cue.label) return pickLocalized(cue.label, lang);
	const short = pickLocalized(band.shortLabel, lang);
	const prefix = (certainty: FormalCueCertainty): string | null => {
		if (lang === "ru") {
			switch (certainty) {
				case "always":
					return "всегда";
				case "usually":
					return "обычно";
				case "inherits":
					return "наследует";
				case "split":
				case "conditional":
					return null;
			}
		}
		switch (certainty) {
			case "always":
				return "always";
			case "usually":
				return "usually";
			case "inherits":
				return "inherits";
			case "split":
			case "conditional":
				return null;
		}
	};
	const lead = prefix(cue.certainty);
	return lead ? `${lead} ${short}` : short;
}

type ResolvedHubFormalCue = NonNullable<
	NonNullable<HubSpokeLensView["morphemeHeader"]>["formalCues"]
>[number];

function resolveSenseFormalCues(
	cues: readonly AuthoredCatalogMorphemeFormalCue[] | undefined,
	guidesById: ReadonlyMap<string, CompiledAuthoredGuide>,
	explanationLanguage: Dumrel.TranslationLanguage,
): ResolvedHubFormalCue[] | undefined {
	if (!cues || cues.length === 0) return undefined;
	const resolved: ResolvedHubFormalCue[] = [];
	for (const cue of cues) {
		const guide = guidesById.get(cue.guideId);
		const band = guide?.accumulatorBands?.find(
			(candidate) => candidate.id === cue.bandId,
		);
		if (!guide || !band) continue;
		const guideTitle = resolveGuideCopy(guide, explanationLanguage).copy
			.title;
		const bandLabel = pickLocalized(band.label, explanationLanguage);
		const condition = cue.condition
			? pickLocalized(cue.condition, explanationLanguage)
			: undefined;
		resolved.push({
			guideId: cue.guideId,
			bandId: cue.bandId,
			certainty: cue.certainty,
			label: formatFormalCueLabel(cue, band, explanationLanguage),
			...(condition !== undefined ? { condition } : {}),
			...(band.tone !== undefined ? { tone: band.tone } : {}),
			guideTitle,
			bandLabel,
			target: {
				kind: "Guide",
				guideId: cue.guideId,
				bandId: cue.bandId,
				title: guideTitle,
			},
		});
	}
	return resolved.length > 0 ? resolved : undefined;
}

function formatMorphemeSenseView(
	sense: NonNullable<
		Awaited<
			ReturnType<
				ReturnType<
					typeof convexAuthoredCatalogPort
				>["morphemeByKindAndForm"]
			>
		>
	>["senses"][number],
	guidesById: ReadonlyMap<string, CompiledAuthoredGuide>,
	explanationLanguage: Dumrel.TranslationLanguage,
) {
	const formalCues = resolveSenseFormalCues(
		sense.formalCues,
		guidesById,
		explanationLanguage,
	);
	return {
		...(sense.label
			? { label: pickLocalized(sense.label, explanationLanguage) }
			: {}),
		gloss: pickLocalized(sense.gloss, explanationLanguage),
		coreFunction: pickLocalized(sense.coreFunction, explanationLanguage),
		...(sense.derivedPos ? { derivedPos: sense.derivedPos } : {}),
		...(sense.derivedGender ? { derivedGender: sense.derivedGender } : {}),
		...(sense.readingHint
			? {
					readingHint: pickLocalized(
						sense.readingHint,
						explanationLanguage,
					),
				}
			: {}),
		...(formalCues ? { formalCues } : {}),
		examples: [...sense.examples],
	};
}

async function resolveMorphemeHubParts(
	catalog: ReturnType<typeof convexAuthoredCatalogPort>,
	language: string,
	parts: readonly { readonly kind: string; readonly canonicalForm: string }[],
	explanationLanguage: Dumrel.TranslationLanguage,
) {
	if (!isSupportedTargetLanguage(language)) return undefined;
	const targetLang = language;
	return Promise.all(
		parts.map(async (part) => {
			const partEntry = await catalog.morphemeByKindAndForm(
				targetLang,
				part.kind,
				part.canonicalForm,
			);
			const form = partEntry?.canonicalForm ?? part.canonicalForm;
			return {
				kind: part.kind,
				canonicalForm: form,
				...(partEntry
					? {
							gloss:
								explanationLanguage === "ru"
									? partEntry.glossRu
									: partEntry.glossEn,
						}
					: {}),
				target: {
					kind: "Lens" as const,
					lensKind: "hub" as const,
					language: targetLang,
					canonicalForm: form,
					family: "Morpheme" as const,
					formKind: part.kind,
				},
			};
		}),
	);
}

async function loadRootHubSpokeLens(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly canonicalForm: string;
		readonly shadowId?: Id<"shadows">;
		readonly visitorId: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
		readonly defaultHeadedness: HubSpokeLensView["defaultHeadedness"];
		readonly preferredLangs: readonly Dumrel.TranslationLanguage[];
	},
): Promise<HubSpokeLensView> {
	const [rootFamily, storedRoot] = await Promise.all([
		loadRootFamilyFormations(
			ctx,
			input.shadowId
				? { shadowId: input.shadowId, language: input.language }
				: {
						language: input.language,
						canonicalForm: input.canonicalForm,
						kind: "Root",
					},
			{ visitorId: input.visitorId },
		),
		loadStoredRootReadings(
			ctx,
			input.language,
			input.canonicalForm,
			input.preferredLangs,
		),
	]);
	const stats = countFormationStats(rootFamily.formations);
	const baseEncountered = rootFamily.baseLexemes.filter(
		(b) => (b.encounterCount ?? 0) > 0,
	).length;
	const rootFamilyModel = isSupportedTargetLanguage(input.language)
		? rootFamilyModelFor(input.language as Dumling.Language)
		: "concatenative";
	const rootShadowId = rootFamily.rootShadowId ?? input.shadowId;
	return {
		language: input.language,
		canonicalForm: input.canonicalForm,
		family: "Morpheme",
		kind: "Root",
		explanationLanguage: input.explanationLanguage,
		defaultHeadedness: input.defaultHeadedness,
		rootHeader: {
			...(rootShadowId ? { rootShadowId } : {}),
			...(storedRoot.storedLemmaId
				? { storedLemmaId: storedRoot.storedLemmaId }
				: {}),
			storedReadings: storedRoot.storedReadings,
			baseLexemes: rootFamily.baseLexemes.map((base) => ({
				readingId: base.readingId,
				canonicalForm: base.canonicalForm,
				emojiDescription: base.emojiDescription,
				kind: base.kind,
				...(base.gender ? { gender: base.gender } : {}),
				...(base.gloss ? { gloss: base.gloss } : {}),
				...(base.encounterCount !== undefined
					? { encounterCount: base.encounterCount }
					: {}),
				target: base.target,
			})),
			rootFamilyModel,
			...(rootFamily.truncatedAtDepth !== undefined
				? { truncatedAtDepth: rootFamily.truncatedAtDepth }
				: {}),
		},
		formations: rootFamily.formations,
		asHeadCount: stats.asHeadCount,
		asModifierCount: stats.asModifierCount,
		totalCount: stats.totalCount + rootFamily.baseLexemes.length,
		encounteredCount: stats.encounteredCount + baseEncountered,
	};
}

function buildMorphemeHubHeader(
	morpheme: NonNullable<
		Awaited<
			ReturnType<
				ReturnType<
					typeof convexAuthoredCatalogPort
				>["morphemeByKindAndForm"]
			>
		>
	>,
	explanationLanguage: Dumrel.TranslationLanguage,
	resolvedParts:
		| Awaited<ReturnType<typeof resolveMorphemeHubParts>>
		| undefined,
	guidesById: ReadonlyMap<string, CompiledAuthoredGuide>,
): NonNullable<HubSpokeLensView["morphemeHeader"]> {
	const senses = morpheme.senses.map((sense) =>
		formatMorphemeSenseView(sense, guidesById, explanationLanguage),
	);
	const leadCues = senses.length === 1 ? senses[0]?.formalCues : undefined;
	const seeGuide = morpheme.seeGuideId
		? guidesById.get(morpheme.seeGuideId)
		: undefined;
	const seeGuideTitle = seeGuide
		? resolveGuideCopy(seeGuide, explanationLanguage).copy.title
		: undefined;
	return {
		...(morpheme.separability
			? { separability: morpheme.separability }
			: {}),
		gloss:
			explanationLanguage === "ru" ? morpheme.glossRu : morpheme.glossEn,
		coreFunction:
			explanationLanguage === "ru"
				? morpheme.coreFunctionRu
				: morpheme.coreFunctionEn,
		senses,
		...(leadCues ? { formalCues: leadCues } : {}),
		...(morpheme.allomorphs && morpheme.allomorphs.length > 0
			? { allomorphs: [...morpheme.allomorphs] }
			: {}),
		...(resolvedParts && resolvedParts.length > 0
			? { parts: resolvedParts }
			: {}),
		examples: [...morpheme.examples],
		...(morpheme.seeGuideId ? { seeGuideId: morpheme.seeGuideId } : {}),
		...(seeGuideTitle ? { seeGuideTitle } : {}),
		showFormations: morpheme.showFormations,
	};
}

async function lookupHubMorpheme(
	catalog: ReturnType<typeof convexAuthoredCatalogPort>,
	input: {
		readonly language: string;
		readonly canonicalForm: string;
		readonly family?: string;
		readonly kind?: string;
	},
) {
	if (input.family === "Morpheme" && input.kind === "Root") return null;
	if (input.kind) {
		return catalog.morphemeByKindAndForm(
			input.language,
			input.kind,
			input.canonicalForm,
		);
	}
	return catalog.morphemeByForm
		? catalog.morphemeByForm(input.language, input.canonicalForm)
		: null;
}

export async function loadHubSpokeLens(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly canonicalForm: string;
		readonly family?: string;
		readonly kind?: string;
		readonly shadowId?: Id<"shadows">;
		readonly visitorId: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
	},
): Promise<HubSpokeLensView> {
	const catalog = convexAuthoredCatalogPort(ctx);
	const preferredLangs: readonly Dumrel.TranslationLanguage[] =
		input.explanationLanguage === "ru" ? ["ru", "en"] : ["en", "ru"];
	const morpheme = await lookupHubMorpheme(catalog, input);
	const family = input.family ?? (morpheme ? "Morpheme" : "Lexeme");
	const kind = input.kind ?? (morpheme ? morpheme.kind : "VERB");
	const normalizedForm = morpheme?.canonicalForm ?? input.canonicalForm;
	const defaultHeadedness = isSupportedTargetLanguage(input.language)
		? defaultHeadednessFor(input.language as Dumling.Language)
		: "none";

	if (family === "Morpheme" && kind === "Root") {
		return loadRootHubSpokeLens(ctx, {
			language: input.language,
			canonicalForm: normalizedForm,
			...(input.shadowId ? { shadowId: input.shadowId } : {}),
			visitorId: input.visitorId,
			explanationLanguage: input.explanationLanguage,
			defaultHeadedness,
			preferredLangs,
		});
	}

	const showFormations = morpheme ? morpheme.showFormations : true;
	const guideIdsToFetch = [
		...new Set([
			...(morpheme?.seeGuideId ? [morpheme.seeGuideId] : []),
			...(morpheme?.senses.flatMap(
				(sense) => sense.formalCues?.map((cue) => cue.guideId) ?? [],
			) ?? []),
		]),
	];
	const [formations, fetchedGuides, resolvedParts] = await Promise.all([
		showFormations
			? loadFormations(
					ctx,
					input.shadowId
						? {
								shadowId: input.shadowId,
								language: input.language,
							}
						: {
								language: input.language,
								canonicalForm: normalizedForm,
								family,
								kind,
							},
					{ visitorId: input.visitorId },
				)
			: Promise.resolve([]),
		Promise.all(guideIdsToFetch.map((id) => catalog.guideById(id))),
		morpheme?.parts
			? resolveMorphemeHubParts(
					catalog,
					input.language,
					morpheme.parts,
					input.explanationLanguage,
				)
			: Promise.resolve(undefined),
	]);

	const { asHeadCount, asModifierCount, totalCount, encounteredCount } =
		countFormationStats(formations);
	const guidesById = new Map<string, CompiledAuthoredGuide>();
	for (const guide of fetchedGuides) {
		if (guide) guidesById.set(guide.id, guide);
	}

	return {
		language: input.language,
		canonicalForm: normalizedForm,
		family,
		kind,
		explanationLanguage: input.explanationLanguage,
		defaultHeadedness,
		...(morpheme
			? {
					morphemeHeader: buildMorphemeHubHeader(
						morpheme,
						input.explanationLanguage,
						resolvedParts,
						guidesById,
					),
				}
			: {}),
		formations,
		asHeadCount,
		asModifierCount,
		totalCount,
		encounteredCount,
	};
}
