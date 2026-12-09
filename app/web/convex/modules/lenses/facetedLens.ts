import { isRecord } from "common-utils";
import type * as Dumrel from "dumrel/types";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
	countVisitorReadingEncounters,
	extractOneLineGloss,
	extractPragmaticSummary,
	summarizeValency,
	toPragmaticBadges,
} from "../notes/knowledgeGloss";
import { unitReadingEmojiDescription } from "../notes/unitReadingFamilies";
import type { FacetedLensView } from "./types";

export type FacetedLensId =
	| "konnektoren"
	| "modalpartikeln"
	| "adpositions"
	| "wh-adverbs"
	| "government";

type ParsedAuthoredLensEntry = {
	readonly readingKey: string;
	readonly canonicalForm: string;
	readonly emojiDescription?: string;
	readonly kind: string;
	readonly knowledge: unknown;
	readonly facets: Record<string, unknown>;
	readonly usageTip?: Readonly<Record<Dumrel.TranslationLanguage, string>>;
	readonly seeGuideId?: string;
};

const LENS_TO_FACET_KIND: Readonly<
	Record<Exclude<FacetedLensId, "government">, string>
> = {
	konnektoren: "connector",
	modalpartikeln: "modalParticle",
	adpositions: "adposition",
	"wh-adverbs": "whAdverb",
};

const LENS_METADATA: Readonly<
	Record<
		Exclude<FacetedLensId, "government">,
		{
			readonly title: string;
			readonly subtitle: string;
			readonly columns: readonly {
				readonly key: string;
				readonly label: string;
			}[];
		}
	>
> = {
	konnektoren: {
		title: "Konnektoren",
		subtitle:
			"German connectors organized by discourse role, clause word order (Position 0 / V2 / Verbletzt), and register.",
		columns: [
			{ key: "discourseRelation", label: "Function" },
			{ key: "clauseOrder", label: "Word order" },
			{ key: "register", label: "Register" },
		],
	},
	modalpartikeln: {
		title: "Modalpartikeln",
		subtitle:
			"German modal particles mapped by clause type and speaker stance.",
		columns: [
			{ key: "clauseTypes", label: "Clause types" },
			{ key: "pragmaticTone", label: "Tone" },
		],
	},
	adpositions: {
		title: "Präpositionen & Kasus",
		subtitle:
			"German prepositions, postpositions, and two-way Wechselpräpositionen derived directly from the ADP Case Table.",
		columns: [
			{ key: "governedCases", label: "Case" },
			{ key: "twoWay", label: "Two-way" },
			{ key: "positions", label: "Position" },
		],
	},
	"wh-adverbs": {
		title: "W-Wörter & Interrogativa",
		subtitle:
			"Question and relative adverbs across reason, place, time, manner, and quantity.",
		columns: [
			{ key: "domain", label: "Domain" },
			{ key: "interrogative", label: "Uses" },
		],
	},
};

function stringArray(value: unknown): string[] {
	if (typeof value === "string" && value.length > 0) return [value];
	if (Array.isArray(value)) {
		return value.filter(
			(item): item is string =>
				typeof item === "string" && item.length > 0,
		);
	}
	return [];
}

function extractFacetValues(
	lensId: Exclude<FacetedLensId, "government">,
	facets: Record<string, unknown>,
	pragmatics: { readonly register?: string },
): Record<string, string[]> {
	switch (lensId) {
		case "konnektoren":
			return {
				discourseRelation: stringArray(facets.discourseRelation),
				clauseOrder: stringArray(facets.clauseOrder),
				register: [pragmatics.register ?? "Neutral"],
			};
		case "modalpartikeln":
			return {
				clauseTypes: stringArray(facets.clauseTypes),
				pragmaticTone: stringArray(facets.pragmaticTone),
			};
		case "adpositions":
			return {
				governedCases: stringArray(facets.governedCases),
				twoWay: [
					facets.twoWay === true ? "Wechsel (Acc/Dat)" : "Fixed",
				],
				positions: stringArray(facets.positions),
			};
		case "wh-adverbs": {
			const uses: string[] = [];
			if (facets.interrogative === true) uses.push("Question");
			if (facets.relative === true) uses.push("Relative");
			return {
				domain: stringArray(facets.domain),
				interrogative: uses.length > 0 ? uses : ["Adverb"],
			};
		}
	}
}

export async function loadAuthoredFacetEntries(
	ctx: QueryCtx,
	language: string,
	facetKind: string,
): Promise<ParsedAuthoredLensEntry[]> {
	const rows = await ctx.db
		.query("authoredCatalogReadings")
		.withIndex("by_language", (q) => q.eq("language", language))
		.collect();
	const matched: ParsedAuthoredLensEntry[] = [];
	for (const row of rows) {
		if (!row.functionalFacetsJson) continue;
		const facets = JSON.parse(row.functionalFacetsJson) as unknown;
		if (!isRecord(facets) || facets.kind !== facetKind) continue;
		const reading = JSON.parse(row.readingJson) as unknown;
		const lemma = JSON.parse(row.lemmaJson) as unknown;
		if (!isRecord(lemma) || typeof lemma.canonicalForm !== "string")
			continue;
		matched.push({
			readingKey: row.readingKey,
			canonicalForm: lemma.canonicalForm,
			emojiDescription:
				isRecord(reading) &&
				typeof reading.emojiDescription === "string"
					? reading.emojiDescription
					: undefined,
			kind: typeof lemma.kind === "string" ? lemma.kind : "ADV",
			knowledge: JSON.parse(row.knowledgeJson) as unknown,
			facets,
			usageTip: row.usageTipJson
				? (JSON.parse(row.usageTipJson) as Readonly<
						Record<Dumrel.TranslationLanguage, string>
					>)
				: undefined,
			seeGuideId: row.seeGuideId,
		});
	}
	return matched;
}

async function loadGovernmentFacetedLens(
	ctx: QueryCtx,
	language: string,
	facetKey: string,
	visitorId: string,
	explanationLanguage: Dumrel.TranslationLanguage,
) {
	const edges = await ctx.db
		.query("governmentEdges")
		.withIndex("by_language_and_facet_key", (q) =>
			q.eq("language", language).eq("facetKey", facetKey),
		)
		.take(200);
	const label = edges[0]?.label ?? facetKey;
	const readingDocs = await Promise.all(
		edges.map((edge) =>
			ctx.db
				.query("readings")
				.withIndex("by_reading_key", (q) =>
					q.eq("readingKey", edge.ownerReadingKey),
				)
				.unique(),
		),
	);
	const knowledgeDocs = await Promise.all(
		edges.map((edge) =>
			ctx.db
				.query("accumulatedKnowledge")
				.withIndex("by_owner_reading_key", (q) =>
					q.eq("ownerReadingKey", edge.ownerReadingKey),
				)
				.unique(),
		),
	);
	const validReadingIds = readingDocs
		.filter((doc): doc is Doc<"readings"> => doc !== null)
		.map((doc) => doc._id);
	const encounters = await countVisitorReadingEncounters(
		ctx,
		visitorId,
		validReadingIds,
	);
	const preferredLangs: readonly Dumrel.TranslationLanguage[] =
		explanationLanguage === "ru" ? ["ru", "en"] : ["en", "ru"];

	const kindValues = new Set<string>();
	const registerValuesSet = new Set<string>();
	const rows = edges.map((edge, index) => {
		const readingDoc = readingDocs[index] ?? null;
		const knowledge = knowledgeDocs[index]?.knowledge;
		const pragmatics = extractPragmaticSummary(knowledge);
		const gloss = extractOneLineGloss(knowledge, preferredLangs);
		const valencySummary = summarizeValency(knowledge);
		const encounterCount = readingDoc
			? (encounters.get(readingDoc._id) ?? 0)
			: 0;
		kindValues.add(edge.ownerKind);
		registerValuesSet.add(pragmatics.register ?? "Neutral");
		const facets: Record<string, string[]> = {
			kind: [edge.ownerKind],
			register: [pragmatics.register ?? "Neutral"],
		};
		return {
			rowKey: edge.ownerReadingKey,
			readingKey: edge.ownerReadingKey,
			...(readingDoc ? { readingId: readingDoc._id } : {}),
			canonicalForm: edge.ownerCanonicalForm,
			displayForm: edge.ownerCanonicalForm,
			...(readingDoc
				? { emojiDescription: unitReadingEmojiDescription(readingDoc) }
				: {}),
			kind: edge.ownerKind,
			...(gloss ? { gloss } : {}),
			facets,
			...(valencySummary ? { valencySummary } : {}),
			pragmatics: toPragmaticBadges(pragmatics),
			encounterCount,
			isEncountered: encounterCount > 0,
			isAuthored: false,
		};
	});

	rows.sort((left, right) => {
		if (left.isEncountered !== right.isEncountered) {
			return left.isEncountered ? -1 : 1;
		}
		if (left.encounterCount !== right.encounterCount) {
			return right.encounterCount - left.encounterCount;
		}
		return left.canonicalForm.localeCompare(right.canonicalForm);
	});

	return {
		lensId: "government" as const,
		title: `Valency: ${label}`,
		subtitle: `Readings governing ${label}, sorted by your encounters first.`,
		facetKey,
		explanationLanguage,
		columns: [
			{
				key: "kind",
				label: "Word class",
				values: [...kindValues].sort(),
			},
			{
				key: "register",
				label: "Register",
				values: [...registerValuesSet].sort(),
			},
		],
		rows,
		encounteredCount: rows.filter((row) => row.isEncountered).length,
		totalCount: rows.length,
	};
}

function buildAuthoredFacetedRow(input: {
	readonly entry: ParsedAuthoredLensEntry;
	readonly authoredLensId: Exclude<FacetedLensId, "government">;
	readonly explanationLanguage: Dumrel.TranslationLanguage;
	readonly preferredLangs: readonly Dumrel.TranslationLanguage[];
	readonly readingIdByKey: ReadonlyMap<string, Id<"readings">>;
	readonly encounters: ReadonlyMap<Id<"readings">, number>;
	readonly columnValues: ReadonlyMap<string, Set<string>>;
}) {
	const { entry } = input;
	const readingId = input.readingIdByKey.get(entry.readingKey);
	const encounterCount = readingId
		? (input.encounters.get(readingId) ?? 0)
		: 0;
	const pragmatics = extractPragmaticSummary(entry.knowledge);
	const gloss = extractOneLineGloss(entry.knowledge, input.preferredLangs);
	const facets = extractFacetValues(
		input.authoredLensId,
		entry.facets,
		pragmatics,
	);
	for (const [colKey, vals] of Object.entries(facets)) {
		const bucket = input.columnValues.get(colKey);
		if (!bucket) continue;
		for (const val of vals) bucket.add(val);
	}
	const usageTip =
		entry.usageTip?.[input.explanationLanguage] ?? entry.usageTip?.en;
	return {
		rowKey: entry.readingKey,
		readingKey: entry.readingKey,
		...(readingId ? { readingId } : {}),
		canonicalForm: entry.canonicalForm,
		displayForm: entry.canonicalForm,
		...(entry.emojiDescription
			? { emojiDescription: entry.emojiDescription }
			: {}),
		kind: entry.kind,
		...(gloss ? { gloss } : {}),
		facets,
		pragmatics: toPragmaticBadges(pragmatics),
		...(usageTip ? { usageTip } : {}),
		...(entry.seeGuideId ? { seeGuideId: entry.seeGuideId } : {}),
		encounterCount,
		isEncountered: encounterCount > 0,
		isAuthored: true,
	};
}

export async function loadFacetedLens(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly lensId: FacetedLensId;
		readonly facetKey?: string;
		readonly visitorId: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
		readonly showUnmetGaps?: boolean;
	},
): Promise<FacetedLensView> {
	if (input.lensId === "government") {
		return loadGovernmentFacetedLens(
			ctx,
			input.language,
			input.facetKey ?? "",
			input.visitorId,
			input.explanationLanguage,
		);
	}

	const facetKind = LENS_TO_FACET_KIND[input.lensId];
	const meta = LENS_METADATA[input.lensId];
	const entries = await loadAuthoredFacetEntries(
		ctx,
		input.language,
		facetKind,
	);
	const readingDocs = await Promise.all(
		entries.map((entry) =>
			ctx.db
				.query("readings")
				.withIndex("by_reading_key", (q) =>
					q.eq("readingKey", entry.readingKey),
				)
				.unique(),
		),
	);
	const readingIdByKey = new Map<string, Id<"readings">>();
	for (const doc of readingDocs) {
		if (doc) readingIdByKey.set(doc.readingKey, doc._id);
	}
	const encounters = await countVisitorReadingEncounters(
		ctx,
		input.visitorId,
		[...readingIdByKey.values()],
	);
	const preferredLangs: readonly Dumrel.TranslationLanguage[] =
		input.explanationLanguage === "ru" ? ["ru", "en"] : ["en", "ru"];

	const columnValues = new Map<string, Set<string>>(
		meta.columns.map((col) => [col.key, new Set<string>()]),
	);

	const authoredLensId = input.lensId;
	const allRows = entries.map((entry) =>
		buildAuthoredFacetedRow({
			entry,
			authoredLensId,
			explanationLanguage: input.explanationLanguage,
			preferredLangs,
			readingIdByKey,
			encounters,
			columnValues,
		}),
	);

	allRows.sort((left, right) => {
		if (left.isEncountered !== right.isEncountered) {
			return left.isEncountered ? -1 : 1;
		}
		if (left.encounterCount !== right.encounterCount) {
			return right.encounterCount - left.encounterCount;
		}
		return left.canonicalForm.localeCompare(right.canonicalForm);
	});

	const encounteredCount = allRows.filter((row) => row.isEncountered).length;
	const showUnmet = input.showUnmetGaps ?? true;
	const rows = showUnmet
		? allRows
		: allRows.filter((row) => row.isEncountered);

	return {
		lensId: input.lensId,
		title: meta.title,
		subtitle: meta.subtitle,
		explanationLanguage: input.explanationLanguage,
		columns: meta.columns.map((col) => ({
			key: col.key,
			label: col.label,
			values: [...(columnValues.get(col.key) ?? [])].sort(),
		})),
		rows,
		encounteredCount,
		totalCount: allRows.length,
	};
}
