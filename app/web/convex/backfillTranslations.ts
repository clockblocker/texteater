import { isRecord } from "common-utils";
import { v } from "convex/values";
import { checkApplyGeneratedKnowledgeRequest } from "dumdict/planning";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { readingIdentityKey } from "../server/linguisticIdentity";
import { parseSupportedReading } from "../server/operationalParsing";
import {
	internalMutation,
	internalQuery,
	type QueryCtx,
} from "./_generated/server";
import { convexAuthoredCatalogPort } from "./model/authoredCatalog";
import { createDumdictTransaction } from "./model/dumdictTransaction";
import {
	loadOccurrenceAttestation,
	readingValue,
} from "./model/occurrenceAttestations";

const BACKFILL_PAGE_SIZE = 50;

const ALLOWED_PRAGMATIC_ASPECTS = new Set(["register", "attitude", "variety"]);

function isStoredTranslation(value: unknown): boolean {
	return (
		Array.isArray(value) &&
		value.length > 0 &&
		value.every(
			(piece) => isRecord(piece) && typeof piece.text === "string",
		)
	);
}

function storedTranslationsOf(
	knowledge: unknown,
): Partial<Record<Dumrel.TranslationLanguage, unknown[]>> {
	if (!isRecord(knowledge) || !isRecord(knowledge.translations)) return {};
	const out: Partial<Record<Dumrel.TranslationLanguage, unknown[]>> = {};
	for (const language of translationLanguageValues) {
		const held = knowledge.translations[language];
		if (
			Array.isArray(held) &&
			held.length > 0 &&
			held.every(isStoredTranslation)
		) {
			out[language] = held;
		}
	}
	return out;
}

function storedMetadataOf(knowledge: unknown) {
	if (!isRecord(knowledge)) return {};
	const definition =
		typeof knowledge.definition === "string" &&
		knowledge.definition.trim() !== ""
			? knowledge.definition.trim()
			: undefined;
	const register =
		typeof knowledge.register === "string" ? knowledge.register : undefined;
	const attitude =
		typeof knowledge.attitude === "string" ? knowledge.attitude : undefined;
	const variety =
		Array.isArray(knowledge.variety) &&
		knowledge.variety.every((item) => typeof item === "string")
			? knowledge.variety
			: undefined;
	return {
		...(definition !== undefined ? { definition } : {}),
		...(register !== undefined ? { register } : {}),
		...(attitude !== undefined ? { attitude } : {}),
		...(variety !== undefined ? { variety } : {}),
	};
}

async function loadCandidateForRow(
	ctx: QueryCtx,
	catalog: ReturnType<typeof convexAuthoredCatalogPort>,
	row: { readonly ownerReadingKey: string; readonly knowledge?: unknown },
) {
	const readingDoc = await ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) =>
			q.eq("readingKey", row.ownerReadingKey),
		)
		.unique();
	if (!readingDoc) return null;
	const lemmaDoc = await ctx.db.get(readingDoc.lemmaId);
	if (!lemmaDoc) return null;
	if (await catalog.hasAuthoredReading(readingValue(readingDoc, lemmaDoc))) {
		return null;
	}
	const entry = await ctx.db
		.query("readingEntries")
		.withIndex("by_reading_id", (q) => q.eq("readingId", readingDoc._id))
		.unique();
	const knowledge =
		isRecord(entry?.record) && entry.record.knowledge !== undefined
			? entry.record.knowledge
			: row.knowledge;
	const translations = storedTranslationsOf(knowledge);
	const languages = Object.keys(translations);
	if (languages.length === 0) return null;
	const firstAttestation = await ctx.db
		.query("attestations")
		.withIndex("by_reading_id", (q) => q.eq("readingId", readingDoc._id))
		.first();
	if (!firstAttestation) return null;
	const occurrence = await loadOccurrenceAttestation(
		ctx,
		firstAttestation._id,
	);
	if (!occurrence) return null;
	return {
		readingId: readingDoc._id,
		readingKey: readingDoc.readingKey,
		reading: occurrence.publicReading,
		encounter: occurrence.encounter,
		attestation: occurrence.publicAttestation,
		translations,
		languages,
		...storedMetadataOf(knowledge),
	};
}

/**
 * Cursor-paginated scan of non-authored Readings that have stored translations
 * and at least one Attestation, for targeted offline register-translation
 * `Correct` backfills (ADR 0047).
 */
export const listCandidates = internalQuery({
	args: {
		cursor: v.optional(v.union(v.string(), v.null())),
		limit: v.optional(v.number()),
	},
	returns: v.object({
		candidates: v.array(
			v.object({
				readingId: v.id("readings"),
				readingKey: v.string(),
				reading: v.any(),
				encounter: v.any(),
				attestation: v.any(),
				translations: v.any(),
				languages: v.array(v.string()),
				definition: v.optional(v.string()),
				register: v.optional(v.string()),
				attitude: v.optional(v.string()),
				variety: v.optional(v.array(v.string())),
			}),
		),
		isDone: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, { cursor, limit }) => {
		const numItems = Math.max(
			1,
			Math.min(limit ?? BACKFILL_PAGE_SIZE, BACKFILL_PAGE_SIZE),
		);
		const page = await ctx.db.query("accumulatedKnowledge").paginate({
			cursor: cursor ?? null,
			numItems,
		});
		const catalog = convexAuthoredCatalogPort(ctx);
		const candidates = [];
		for (const row of page.page) {
			const candidate = await loadCandidateForRow(ctx, catalog, row);
			if (candidate) candidates.push(candidate);
		}
		return {
			candidates,
			isDone: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});

function isAllowedBackfillChange(change: unknown): boolean {
	if (!isRecord(change)) return false;
	if (change.kind === "Correct" && change.aspect === "translations") {
		return true;
	}
	if (
		change.kind === "Contribute" &&
		typeof change.aspect === "string" &&
		ALLOWED_PRAGMATIC_ASPECTS.has(change.aspect)
	) {
		return true;
	}
	return false;
}

/**
 * Applies offline translation `Correct` changes (and any missing pragmatic
 * `Contribute` tags) through Dumdict so `readingEntries` and
 * `accumulatedKnowledge` stay in step (ADR 0047).
 */
export const applyCorrection = internalMutation({
	args: {
		readingId: v.id("readings"),
		reading: v.any(),
		changes: v.array(v.any()),
	},
	returns: v.union(
		v.object({ status: v.literal("Committed") }),
		v.object({ status: v.literal("Rejected"), message: v.string() }),
	),
	handler: async (ctx, args) => {
		if (
			args.changes.length === 0 ||
			!args.changes.every(isAllowedBackfillChange)
		) {
			throw new Error(
				"Translation backfill accepts translation Correct and pragmatic Contribute changes only.",
			);
		}
		const stored = await ctx.db.get(args.readingId);
		if (!stored) {
			return { status: "Rejected" as const, message: "No such Reading." };
		}
		const reading = parseSupportedReading(args.reading);
		if (readingIdentityKey(reading) !== stored.readingKey) {
			throw new Error("The Reading does not match its stored identity.");
		}
		const language = reading.lemma.language;
		const request = checkApplyGeneratedKnowledgeRequest(language, {
			reading,
			changes: [...args.changes],
			pendingRelations: [],
		});
		const outcome =
			request.status === "ok"
				? await createDumdictTransaction(ctx, {
						language,
					}).applyGeneratedKnowledge(request.request)
				: request;
		if (outcome.status !== "committed") {
			return {
				status: "Rejected" as const,
				message:
					("message" in outcome ? outcome.message : undefined) ??
					"The translation correction could not be planned.",
			};
		}
		return { status: "Committed" as const };
	},
});
