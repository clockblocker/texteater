import { isRecord } from "common-utils";
import type * as Dumrel from "dumrel/types";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

/** Formats a single Dumrel Translation (piece array or string) into plain text. */
export function formatTranslationText(translation: unknown): string | null {
	if (typeof translation === "string") {
		const trimmed = translation.trim();
		return trimmed.length > 0 ? trimmed : null;
	}
	if (!Array.isArray(translation)) return null;
	const parts: string[] = [];
	for (const piece of translation) {
		if (isRecord(piece) && typeof piece.text === "string") {
			parts.push(piece.text);
		}
	}
	const joined = parts.join(" ").replace(/\s+/gu, " ").trim();
	return joined.length > 0 ? joined : null;
}

/**
 * Extracts a concise 1-line gloss from Reading Knowledge (`translations` in
 * preferred order, falling back to `definition`).
 */
export function extractOneLineGloss(
	knowledge: unknown,
	preferredLanguages: readonly Dumrel.TranslationLanguage[] = ["en", "ru"],
): string | undefined {
	if (!isRecord(knowledge)) return undefined;
	const translations = knowledge.translations;
	if (isRecord(translations)) {
		for (const language of preferredLanguages) {
			const list = translations[language];
			if (!Array.isArray(list) || list.length === 0) continue;
			const texts = list
				.slice(0, 2)
				.map(formatTranslationText)
				.filter((text): text is string => text !== null);
			if (texts.length > 0) return texts.join(", ");
		}
	}
	if (
		typeof knowledge.definition === "string" &&
		knowledge.definition.trim().length > 0
	) {
		const trimmed = knowledge.definition.trim();
		return trimmed.length > 90 ? `${trimmed.slice(0, 87)}…` : trimmed;
	}
	return undefined;
}

export type PragmaticSummary = {
	readonly register?: Dumrel.Register;
	readonly attitude?: Dumrel.Attitude;
	readonly variety?: readonly Dumrel.Variety[];
};

export function extractPragmaticSummary(knowledge: unknown): PragmaticSummary {
	if (!isRecord(knowledge)) return {};
	const register =
		typeof knowledge.register === "string" &&
		knowledge.register !== "Neutral"
			? (knowledge.register as Dumrel.Register)
			: undefined;
	const attitude =
		typeof knowledge.attitude === "string"
			? (knowledge.attitude as Dumrel.Attitude)
			: undefined;
	const variety =
		Array.isArray(knowledge.variety) && knowledge.variety.length > 0
			? (knowledge.variety.filter(
					(value): value is Dumrel.Variety =>
						typeof value === "string",
				) as Dumrel.Variety[])
			: undefined;
	return {
		...(register ? { register } : {}),
		...(attitude ? { attitude } : {}),
		...(variety && variety.length > 0 ? { variety } : {}),
	};
}

export function toPragmaticBadges(pragmatics: PragmaticSummary): {
	register?: Dumrel.Register;
	attitude?: Dumrel.Attitude;
	variety?: Dumrel.Variety[];
} {
	return {
		...(pragmatics.register ? { register: pragmatics.register } : {}),
		...(pragmatics.attitude ? { attitude: pragmatics.attitude } : {}),
		...(pragmatics.variety ? { variety: [...pragmatics.variety] } : {}),
	};
}

function summarizeValencyComplement(comp: unknown): string | null {
	if (!isRecord(comp)) return null;
	if (comp.kind === "Case" && typeof comp.governedCase === "string") {
		return comp.governedCase !== "Nom" ? comp.governedCase : null;
	}
	if (comp.kind === "Preposition" && isRecord(comp.preposition)) {
		const prep = String(comp.preposition.canonicalForm ?? "");
		const c =
			typeof comp.governedCase === "string"
				? ` + ${comp.governedCase}`
				: "";
		return `${prep}${c}`;
	}
	if (comp.kind === "Reflexive") {
		return typeof comp.governedCase === "string"
			? `sich (${comp.governedCase})`
			: "sich";
	}
	if (comp.kind === "Clause" && typeof comp.form === "string") {
		return comp.form;
	}
	return null;
}

export function summarizeValency(
	knowledge: unknown,
	maxPatterns = 3,
): string[] | undefined {
	if (!isRecord(knowledge) || !Array.isArray(knowledge.valency))
		return undefined;
	const out: string[] = [];
	for (const pattern of knowledge.valency.slice(0, maxPatterns)) {
		if (!Array.isArray(pattern)) continue;
		const parts = pattern
			.map(summarizeValencyComplement)
			.filter((part): part is string => part !== null);
		if (parts.length > 0) out.push(parts.join(" · "));
	}
	return out.length > 0 ? out : undefined;
}

export function extractLemmaGender(coreFeatures: unknown): string | undefined {
	if (!isRecord(coreFeatures)) return undefined;
	return typeof coreFeatures.gender === "string"
		? coreFeatures.gender
		: undefined;
}

/** Counts a Visitor's encounters for a bounded set of Reading IDs. */
export async function countVisitorReadingEncounters(
	ctx: QueryCtx,
	visitorId: string,
	readingIds: readonly Id<"readings">[],
): Promise<Map<Id<"readings">, number>> {
	const uniqueIds = [...new Set(readingIds)];
	const counts = await Promise.all(
		uniqueIds.map(async (readingId) => {
			const rows = await ctx.db
				.query("visitorEncounters")
				.withIndex("by_visitor_id_and_reading_id", (q) =>
					q.eq("visitorId", visitorId).eq("readingId", readingId),
				)
				.take(100);
			return [readingId, rows.length] as const;
		}),
	);
	return new Map(counts);
}

/** Fast 1-read check for whether a Visitor has encountered each Reading in a Scroll. */
export async function hasVisitorEncounteredReadings(
	ctx: QueryCtx,
	visitorId: string,
	readingIds: readonly Id<"readings">[],
): Promise<ReadonlySet<Id<"readings">>> {
	const uniqueIds = [...new Set(readingIds)];
	const hits = await Promise.all(
		uniqueIds.map(async (readingId) => {
			const row = await ctx.db
				.query("visitorEncounters")
				.withIndex("by_visitor_id_and_reading_id", (q) =>
					q.eq("visitorId", visitorId).eq("readingId", readingId),
				)
				.first();
			return row ? readingId : null;
		}),
	);
	return new Set(hits.filter((id): id is Id<"readings"> => id !== null));
}
