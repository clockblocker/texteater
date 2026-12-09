import { isRecord } from "common-utils";
import { type Infer, v } from "convex/values";
import type * as Dumrel from "dumrel/types";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { explanationLanguageValidator } from "../../model/coreValidators";
import {
	extractLemmaGender,
	extractOneLineGloss,
	extractPragmaticSummary,
	summarizeValency,
	toPragmaticBadges,
} from "../notes/knowledgeGloss";
import { unitReadingEmojiDescription } from "../notes/unitReadingFamilies";
import { pragmaticBadgesValidator } from "./types";

const MAX_CONTRAST_READINGS = 4;
const MAX_VISITOR_QUOTES_PER_READING = 2;

export const contrastQuoteValidator = v.object({
	scrollId: v.id("scrolls"),
	sentenceText: v.string(),
	title: v.optional(v.string()),
	target: v.object({
		kind: v.literal("Scroll"),
		scrollId: v.id("scrolls"),
		focusAttestationId: v.optional(v.id("attestations")),
		title: v.optional(v.string()),
	}),
});

export const contrastReadingSummaryValidator = v.object({
	readingId: v.id("readings"),
	canonicalForm: v.string(),
	emojiDescription: v.optional(v.string()),
	gender: v.optional(v.string()),
	kind: v.string(),
	gloss: v.optional(v.string()),
	valencySummary: v.optional(v.array(v.string())),
	pragmatics: pragmaticBadgesValidator,
});

export const contrastItemViewValidator = v.object({
	readingId: v.id("readings"),
	canonicalForm: v.string(),
	emojiDescription: v.optional(v.string()),
	gender: v.optional(v.string()),
	kind: v.string(),
	gloss: v.optional(v.string()),
	pragmatics: pragmaticBadgesValidator,
	coreDistinction: v.string(),
	registerNote: v.optional(v.string()),
	valencyNote: v.optional(v.string()),
	visitorQuotes: v.array(contrastQuoteValidator),
});

export const contrastMinimalPairViewValidator = v.object({
	readingId: v.optional(v.id("readings")),
	canonicalForm: v.optional(v.string()),
	sentence: v.string(),
	translation: v.string(),
	highlight: v.optional(v.string()),
});

export const contrastViewValidator = v.union(
	v.object({
		kind: v.literal("LinkedGuide"),
		guideId: v.string(),
		guideTitle: v.optional(v.string()),
		guideOneLiner: v.optional(v.string()),
		readings: v.array(contrastReadingSummaryValidator),
	}),
	v.object({
		kind: v.literal("Contrasted"),
		cached: v.boolean(),
		language: v.string(),
		explanationLanguage: explanationLanguageValidator,
		headline: v.string(),
		summary: v.string(),
		valencyComparison: v.optional(v.string()),
		items: v.array(contrastItemViewValidator),
		minimalPairs: v.array(contrastMinimalPairViewValidator),
	}),
	v.object({
		kind: v.literal("Uncached"),
		language: v.string(),
		explanationLanguage: explanationLanguageValidator,
		readings: v.array(contrastReadingSummaryValidator),
	}),
	v.object({
		kind: v.literal("Invalid"),
		message: v.string(),
	}),
);

export type ContrastView = Infer<typeof contrastViewValidator>;

export type LoadedContrastReading = {
	readonly readingId: Id<"readings">;
	readonly readingKey: string;
	readonly canonicalForm: string;
	readonly family: string;
	readonly kind: string;
	readonly language: string;
	readonly emojiDescription?: string;
	readonly gender?: string;
	readonly definition?: string;
	readonly translations?: readonly string[];
	readonly gloss?: string;
	readonly valencySummary: readonly string[];
	readonly register?: Dumrel.Register;
	readonly attitude?: Dumrel.Attitude;
	readonly variety?: readonly Dumrel.Variety[];
	readonly pragmatics: Infer<typeof pragmaticBadgesValidator>;
	readonly knowledgeUpdatedAt: number;
	readonly visitorQuotes: readonly Infer<typeof contrastQuoteValidator>[];
};

type StoredContrastPayload = {
	readonly headline: string;
	readonly summary: string;
	readonly valencyComparison?: string;
	readonly items: readonly {
		readonly readingKey: string;
		readonly coreDistinction: string;
		readonly registerNote?: string;
		readonly valencyNote?: string;
	}[];
	readonly minimalPairs: readonly {
		readonly readingKey: string;
		readonly sentence: string;
		readonly translation: string;
		readonly highlight?: string;
	}[];
};

function extractFlatTranslations(
	knowledge: unknown,
	preferredLangs: readonly Dumrel.TranslationLanguage[],
): string[] {
	if (!isRecord(knowledge) || !isRecord(knowledge.translations)) return [];
	const out: string[] = [];
	for (const lang of preferredLangs) {
		const groups = knowledge.translations[lang];
		if (!Array.isArray(groups)) continue;
		for (const group of groups) {
			if (!Array.isArray(group)) continue;
			const text = group
				.map((part) =>
					isRecord(part) && typeof part.text === "string"
						? part.text
						: "",
				)
				.join("")
				.trim();
			if (text.length > 0 && !out.includes(text)) {
				out.push(text);
			}
		}
		if (out.length > 0) break;
	}
	return out.slice(0, 4);
}

async function loadVisitorQuotesForReading(
	ctx: QueryCtx,
	visitorId: string,
	readingId: Id<"readings">,
): Promise<Infer<typeof contrastQuoteValidator>[]> {
	const encounters = await ctx.db
		.query("visitorEncounters")
		.withIndex("by_visitor_id_and_reading_id", (q) =>
			q.eq("visitorId", visitorId).eq("readingId", readingId),
		)
		.take(12);
	const quotes: Infer<typeof contrastQuoteValidator>[] = [];
	const seenSentences = new Set<string>();
	for (const encounter of encounters) {
		if (quotes.length >= MAX_VISITOR_QUOTES_PER_READING) break;
		if (seenSentences.has(encounter.sentenceId)) continue;
		const [sentence, scroll] = await Promise.all([
			ctx.db.get(encounter.sentenceId),
			ctx.db.get(encounter.scrollId),
		]);
		if (!sentence || !scroll) continue;
		seenSentences.add(encounter.sentenceId);
		const title = scroll.title ?? undefined;
		quotes.push({
			scrollId: scroll._id,
			sentenceText: sentence.stitchedText,
			...(title ? { title } : {}),
			target: {
				kind: "Scroll",
				scrollId: scroll._id,
				...(encounter.attestationId
					? { focusAttestationId: encounter.attestationId }
					: {}),
				...(title ? { title } : {}),
			},
		});
	}
	return quotes;
}

async function loadSingleContrastReading(
	ctx: QueryCtx,
	readingId: Id<"readings">,
	visitorId: string,
	preferredLangs: readonly Dumrel.TranslationLanguage[],
): Promise<LoadedContrastReading | null> {
	const reading = await ctx.db.get(readingId);
	if (!reading) return null;
	const [lemma, knowledgeRow, visitorQuotes] = await Promise.all([
		ctx.db.get(reading.lemmaId),
		ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", reading.readingKey),
			)
			.unique(),
		loadVisitorQuotesForReading(ctx, visitorId, reading._id),
	]);
	if (!lemma) return null;
	const knowledge = knowledgeRow?.knowledge;
	const definition =
		isRecord(knowledge) && typeof knowledge.definition === "string"
			? knowledge.definition
			: undefined;
	const emojiDescription =
		reading.emojiDescription !== undefined
			? unitReadingEmojiDescription(reading)
			: undefined;
	const gender = extractLemmaGender(lemma);
	const gloss = extractOneLineGloss(knowledge, preferredLangs);
	const valencySummary = summarizeValency(knowledge) ?? [];
	const pragmaticSummary = extractPragmaticSummary(knowledge);
	const pragmatics = toPragmaticBadges(pragmaticSummary);
	const translations = extractFlatTranslations(knowledge, preferredLangs);
	return {
		readingId: reading._id,
		readingKey: reading.readingKey,
		canonicalForm: lemma.canonicalForm,
		family: lemma.family,
		kind: lemma.kind,
		language: lemma.language,
		...(emojiDescription ? { emojiDescription } : {}),
		...(gender ? { gender } : {}),
		...(definition ? { definition } : {}),
		...(translations.length > 0 ? { translations } : {}),
		...(gloss ? { gloss } : {}),
		valencySummary,
		...(pragmaticSummary.register
			? { register: pragmaticSummary.register }
			: {}),
		...(pragmaticSummary.attitude
			? { attitude: pragmaticSummary.attitude }
			: {}),
		...(pragmaticSummary.variety
			? { variety: pragmaticSummary.variety }
			: {}),
		pragmatics,
		knowledgeUpdatedAt: knowledgeRow?.updatedAt ?? 0,
		visitorQuotes,
	};
}

export async function loadContrastReadings(
	ctx: QueryCtx,
	readingIds: readonly Id<"readings">[],
	visitorId: string,
	explanationLanguage: Dumrel.TranslationLanguage,
): Promise<LoadedContrastReading[] | null> {
	const uniqueIds = [...new Set(readingIds)].slice(0, MAX_CONTRAST_READINGS);
	if (uniqueIds.length < 2) return null;
	const preferredLangs: readonly Dumrel.TranslationLanguage[] =
		explanationLanguage === "ru" ? ["ru", "en"] : ["en", "ru"];

	const loaded = await Promise.all(
		uniqueIds.map((readingId) =>
			loadSingleContrastReading(
				ctx,
				readingId,
				visitorId,
				preferredLangs,
			),
		),
	);
	const valid: LoadedContrastReading[] = loaded.filter(
		(entry): entry is LoadedContrastReading => entry !== null,
	);
	if (valid.length < 2) return null;
	const firstLanguage = valid[0]?.language;
	if (
		!firstLanguage ||
		valid.some((entry) => entry.language !== firstLanguage)
	) {
		return null;
	}
	return valid;
}

export function summarizeContrastReading(
	entry: LoadedContrastReading,
): Infer<typeof contrastReadingSummaryValidator> {
	return {
		readingId: entry.readingId,
		canonicalForm: entry.canonicalForm,
		...(entry.emojiDescription
			? { emojiDescription: entry.emojiDescription }
			: {}),
		...(entry.gender ? { gender: entry.gender } : {}),
		kind: entry.kind,
		...(entry.gloss ? { gloss: entry.gloss } : {}),
		...(entry.valencySummary.length > 0
			? { valencySummary: [...entry.valencySummary] }
			: {}),
		pragmatics: entry.pragmatics,
	};
}

function parseGuideTitleAndOneLiner(
	guideJson: string,
	explanationLanguage: Dumrel.TranslationLanguage,
): { readonly title?: string; readonly oneLiner?: string } {
	try {
		const parsed: unknown = JSON.parse(guideJson);
		if (!isRecord(parsed) || !isRecord(parsed.content)) return {};
		const localized =
			parsed.content[explanationLanguage] ?? parsed.content.en;
		if (!isRecord(localized)) return {};
		return {
			...(typeof localized.title === "string"
				? { title: localized.title }
				: {}),
			...(typeof localized.oneLiner === "string"
				? { oneLiner: localized.oneLiner }
				: {}),
		};
	} catch {
		return {};
	}
}

/**
 * `$0` ADR 0058 Contrast Guide short-circuit: returns a matching authored
 * `scope === "Contrast"` guide when its triggers cover every compared Reading.
 */
export async function findMatchingContrastGuide(
	ctx: QueryCtx,
	language: string,
	readings: readonly LoadedContrastReading[],
	explanationLanguage: Dumrel.TranslationLanguage,
): Promise<{
	readonly guideId: string;
	readonly guideTitle?: string;
	readonly guideOneLiner?: string;
} | null> {
	const guides = await ctx.db
		.query("authoredCatalogGuides")
		.withIndex("by_language", (q) => q.eq("language", language))
		.collect();
	const contrastGuides = guides.filter((g) => g.scope === "Contrast");
	if (contrastGuides.length === 0) return null;

	const readingTriggerSets = readings.map((r) => {
		const keys = new Set<string>([
			`lemma:${r.language}:${r.family}:${r.kind}:${r.canonicalForm}`,
		]);
		if (r.emojiDescription) {
			keys.add(
				`reading:${r.language}:${r.family}:${r.kind}:${r.canonicalForm}:${r.emojiDescription}`,
			);
		}
		return keys;
	});

	for (const guide of contrastGuides) {
		const triggers = await ctx.db
			.query("authoredCatalogGuideTriggers")
			.withIndex("by_guide_id", (q) => q.eq("guideId", guide.guideId))
			.collect();
		const triggerKeys = new Set(triggers.map((t) => t.triggerKey));
		const coversAll = readingTriggerSets.every((candidateKeys) =>
			[...candidateKeys].some((key) => triggerKeys.has(key)),
		);
		if (!coversAll) continue;
		const parsed = parseGuideTitleAndOneLiner(
			guide.guideJson,
			explanationLanguage,
		);
		return {
			guideId: guide.guideId,
			...(parsed.title ? { guideTitle: parsed.title } : {}),
			...(parsed.oneLiner ? { guideOneLiner: parsed.oneLiner } : {}),
		};
	}
	return null;
}

export function buildContrastCacheKey(
	language: string,
	explanationLanguage: Dumrel.TranslationLanguage,
	readings: readonly LoadedContrastReading[],
): {
	readonly cacheKey: string;
	readonly sortedReadingKeys: string[];
	readonly knowledgeFingerprint: string;
} {
	const sorted = [...readings].sort((a, b) =>
		a.readingKey.localeCompare(b.readingKey),
	);
	const sortedReadingKeys = sorted.map((r) => r.readingKey);
	const knowledgeFingerprint = sorted
		.map((r) => `${r.knowledgeUpdatedAt}:${r.gloss ?? ""}`)
		.join("|");
	const cacheKey = `${language}:${explanationLanguage}:${sortedReadingKeys.join("|")}:${knowledgeFingerprint}`;
	return { cacheKey, sortedReadingKeys, knowledgeFingerprint };
}

export function parseStoredContrastPayload(
	rawJson: string,
): StoredContrastPayload | null {
	try {
		const parsed: unknown = JSON.parse(rawJson);
		if (
			!isRecord(parsed) ||
			typeof parsed.headline !== "string" ||
			typeof parsed.summary !== "string" ||
			!Array.isArray(parsed.items) ||
			!Array.isArray(parsed.minimalPairs)
		) {
			return null;
		}
		return parsed as unknown as StoredContrastPayload;
	} catch {
		return null;
	}
}

export function hydrateContrastView(
	payload: StoredContrastPayload,
	readings: readonly LoadedContrastReading[],
	language: string,
	explanationLanguage: Dumrel.TranslationLanguage,
	cached: boolean,
): Extract<ContrastView, { readonly kind: "Contrasted" }> {
	const byKey = new Map(readings.map((r) => [r.readingKey, r] as const));
	const itemByKey = new Map(
		payload.items.map((item) => [item.readingKey, item] as const),
	);

	return {
		kind: "Contrasted",
		cached,
		language,
		explanationLanguage,
		headline: payload.headline,
		summary: payload.summary,
		...(payload.valencyComparison
			? { valencyComparison: payload.valencyComparison }
			: {}),
		items: readings.map((reading) => {
			const generated = itemByKey.get(reading.readingKey);
			return {
				readingId: reading.readingId,
				canonicalForm: reading.canonicalForm,
				...(reading.emojiDescription
					? { emojiDescription: reading.emojiDescription }
					: {}),
				...(reading.gender ? { gender: reading.gender } : {}),
				kind: reading.kind,
				...(reading.gloss ? { gloss: reading.gloss } : {}),
				pragmatics: reading.pragmatics,
				coreDistinction:
					generated?.coreDistinction ?? reading.definition ?? "",
				...(generated?.registerNote
					? { registerNote: generated.registerNote }
					: {}),
				...(generated?.valencyNote
					? { valencyNote: generated.valencyNote }
					: {}),
				visitorQuotes: [...reading.visitorQuotes],
			};
		}),
		minimalPairs: payload.minimalPairs.map((pair) => {
			const matched = byKey.get(pair.readingKey);
			return {
				...(matched ? { readingId: matched.readingId } : {}),
				...(matched ? { canonicalForm: matched.canonicalForm } : {}),
				sentence: pair.sentence,
				translation: pair.translation,
				...(pair.highlight ? { highlight: pair.highlight } : {}),
			};
		}),
	};
}
