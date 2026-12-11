import { isRecord } from "common-utils";
import { morphemeCatalogKey } from "../../shared/authored-catalog";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import {
	extractLemmaGender,
	extractOneLineGloss,
} from "../modules/notes/knowledgeGloss";
import { unitReadingEmojiDescription } from "../modules/notes/unitReadingFamilies";
import { convexAuthoredCatalogPort } from "./authoredCatalog";

const SKIPPED_MORPHEME_KINDS = new Set(["Root", "Ending"]);
const PREFIX_KINDS = new Set(["Prefix"]);
const SUFFIX_KINDS = new Set(["Suffix", "Suffixoid", "Postfix"]);
const NON_OUTERMOST_PIECE_KINDS = new Set(["Ending", "Filler"]);

type ExtractedMorphemeTarget = {
	readonly language: string;
	readonly kind: string;
	readonly canonicalForm: string;
	readonly isOutermost: boolean;
};

function readMorphemeTarget(value: unknown): {
	readonly language: string;
	readonly kind: string;
	readonly canonicalForm: string;
} | null {
	if (!isRecord(value)) return null;
	if (value.family !== "Morpheme") return null;
	if (
		typeof value.language !== "string" ||
		typeof value.kind !== "string" ||
		typeof value.canonicalForm !== "string"
	) {
		return null;
	}
	if (SKIPPED_MORPHEME_KINDS.has(value.kind)) return null;
	if (value.canonicalForm.trim().length === 0) return null;
	return {
		language: value.language,
		kind: value.kind,
		canonicalForm: value.canonicalForm,
	};
}

function collectPieceTargets(piece: unknown): readonly {
	readonly language: string;
	readonly kind: string;
	readonly canonicalForm: string;
}[] {
	if (!isRecord(piece)) return [];
	const raw = Array.isArray(piece.parts)
		? piece.parts
		: piece.target !== undefined
			? [piece.target]
			: [];
	const out: {
		readonly language: string;
		readonly kind: string;
		readonly canonicalForm: string;
	}[] = [];
	for (const candidate of raw) {
		const parsed = readMorphemeTarget(candidate);
		if (parsed) out.push(parsed);
	}
	return out;
}

function isOutermostAt(
	kind: string,
	index: number,
	firstMeaningfulIndex: number,
	lastNonEndingIndex: number,
): boolean {
	if (PREFIX_KINDS.has(kind)) return index === firstMeaningfulIndex;
	if (SUFFIX_KINDS.has(kind)) return index === lastNonEndingIndex;
	return true;
}

function computePieceBoundaries(pieces: readonly unknown[]): {
	readonly firstMeaningfulIndex: number;
	readonly lastNonEndingIndex: number;
} {
	let firstMeaningfulIndex = -1;
	let lastNonEndingIndex = -1;
	for (const [index, piece] of pieces.entries()) {
		const pieceKind =
			isRecord(piece) && typeof piece.kind === "string"
				? piece.kind
				: undefined;
		if (pieceKind === "Filler") continue;
		if (firstMeaningfulIndex === -1) firstMeaningfulIndex = index;
		if (!pieceKind || !NON_OUTERMOST_PIECE_KINDS.has(pieceKind)) {
			lastNonEndingIndex = index;
		}
	}
	return { firstMeaningfulIndex, lastNonEndingIndex };
}

function recordPieceTargets(
	byRawKey: Map<string, ExtractedMorphemeTarget>,
	pieces: unknown,
	onlyIfAbsent: boolean,
): void {
	if (!Array.isArray(pieces) || pieces.length === 0) return;
	const { firstMeaningfulIndex, lastNonEndingIndex } =
		computePieceBoundaries(pieces);
	for (const [index, piece] of pieces.entries()) {
		for (const target of collectPieceTargets(piece)) {
			const rawKey = morphemeCatalogKey(
				target.language,
				target.kind,
				target.canonicalForm,
			);
			const prev = byRawKey.get(rawKey);
			if (onlyIfAbsent && prev) continue;
			const isOutermost = isOutermostAt(
				target.kind,
				index,
				firstMeaningfulIndex,
				lastNonEndingIndex,
			);
			if (!prev || (!prev.isOutermost && isOutermost)) {
				byRawKey.set(rawKey, { ...target, isOutermost });
			}
		}
	}
}

/**
 * Extracts structural non-Root, non-Ending morphemes from Reading Knowledge
 * `breakdown.morphemes` (with `breakdown.constituents` fallback) and tags
 * whether each morpheme is the outermost/head-governing formant so compound
 * modifiers (`die Mädchenschule`) or inner suffixes (`die Lehrerin`) never
 * pollute outer-affix Grammar Guide Accumulators (ADR 0061).
 */
function extractBreakdownStructuralMorphemes(
	knowledge: unknown,
): readonly ExtractedMorphemeTarget[] {
	if (!isRecord(knowledge) || !isRecord(knowledge.breakdown)) return [];
	const breakdown = knowledge.breakdown;
	const byRawKey = new Map<string, ExtractedMorphemeTarget>();
	recordPieceTargets(byRawKey, breakdown.morphemes, false);
	recordPieceTargets(byRawKey, breakdown.constituents, true);
	return [...byRawKey.values()];
}

function extractHasSepPrefix(lemma: Doc<"lemmas">): boolean | undefined {
	if (!isRecord(lemma.coreFeatures)) return undefined;
	if (!("hasSepPrefix" in lemma.coreFeatures)) return undefined;
	const value = lemma.coreFeatures.hasSepPrefix;
	if (typeof value === "boolean") return value;
	if (typeof value === "string") return value.length > 0;
	if (value === null) return false;
	return undefined;
}

function extractCoreString(
	lemma: Doc<"lemmas">,
	key: string,
): string | undefined {
	if (!isRecord(lemma.coreFeatures)) return undefined;
	const value = lemma.coreFeatures[key];
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

async function resolveCanonicalMorphemeKeys(
	ctx: MutationCtx,
	extracted: readonly ExtractedMorphemeTarget[],
): Promise<ReadonlyMap<string, boolean>> {
	const catalog = convexAuthoredCatalogPort(ctx);
	const resolved = await Promise.all(
		extracted.map(async (item) => {
			const catalogEntry = await catalog.morphemeByKindAndForm(
				item.language,
				item.kind,
				item.canonicalForm,
			);
			const key =
				catalogEntry?.morphemeKey ??
				morphemeCatalogKey(
					item.language,
					item.kind,
					item.canonicalForm,
				);
			return { key, isOutermost: item.isOutermost };
		}),
	);
	const byKey = new Map<string, boolean>();
	for (const item of resolved) {
		const prev = byKey.get(item.key);
		byKey.set(item.key, prev === true || item.isOutermost);
	}
	return byKey;
}

type FormationRowMetadata = {
	readonly canonicalForm: string;
	readonly lemmaKind: string;
	readonly emojiDescription: string;
	readonly glossEn: string | undefined;
	readonly glossRu: string | undefined;
	readonly gender: string | undefined;
	readonly hasSepPrefix: boolean | undefined;
	readonly stratum: string | undefined;
	readonly encounterCount: number;
	readonly lastEncounteredAt: number;
};

function isFormationRowUnchanged(
	stored: Doc<"visitorMorphemeFormations">,
	meta: FormationRowMetadata,
	isOutermost: boolean,
): boolean {
	return (
		stored.canonicalForm === meta.canonicalForm &&
		stored.lemmaKind === meta.lemmaKind &&
		stored.emojiDescription === meta.emojiDescription &&
		stored.glossEn === meta.glossEn &&
		stored.glossRu === meta.glossRu &&
		stored.gender === meta.gender &&
		stored.hasSepPrefix === meta.hasSepPrefix &&
		stored.stratum === meta.stratum &&
		stored.isOutermost === isOutermost &&
		stored.encounterCount === meta.encounterCount &&
		stored.lastEncounteredAt === meta.lastEncounteredAt
	);
}

function buildFormationInsertDoc(
	input: {
		readonly visitorId: string;
		readonly reading: Doc<"readings">;
		readonly lemma: Doc<"lemmas">;
	},
	morphemeKey: string,
	isOutermost: boolean,
	meta: FormationRowMetadata,
) {
	return {
		visitorId: input.visitorId,
		language: input.lemma.language,
		morphemeKey,
		readingId: input.reading._id,
		readingKey: input.reading.readingKey,
		lemmaId: input.lemma._id,
		canonicalForm: meta.canonicalForm,
		lemmaKind: meta.lemmaKind,
		emojiDescription: meta.emojiDescription,
		...(meta.glossEn !== undefined ? { glossEn: meta.glossEn } : {}),
		...(meta.glossRu !== undefined ? { glossRu: meta.glossRu } : {}),
		...(meta.gender !== undefined ? { gender: meta.gender } : {}),
		...(meta.hasSepPrefix !== undefined
			? { hasSepPrefix: meta.hasSepPrefix }
			: {}),
		...(meta.stratum !== undefined ? { stratum: meta.stratum } : {}),
		isOutermost,
		encounterCount: meta.encounterCount,
		lastEncounteredAt: meta.lastEncounteredAt,
	};
}

/**
 * Idempotently syncs `visitorMorphemeFormations` rows for one `(visitorId, reading)`
 * pair. Deletes stale rows if the Reading has no encounters or no structural morphemes.
 */
export async function syncVisitorMorphemeFormationsForReading(
	ctx: MutationCtx,
	input: {
		readonly visitorId: string;
		readonly reading: Doc<"readings">;
		readonly lemma: Doc<"lemmas">;
		readonly knowledge: unknown;
		readonly encounterCount: number;
		readonly lastEncounteredAt: number;
	},
): Promise<number> {
	const existing = await ctx.db
		.query("visitorMorphemeFormations")
		.withIndex("by_visitor_reading", (q) =>
			q
				.eq("visitorId", input.visitorId)
				.eq("readingId", input.reading._id),
		)
		.collect();

	const extracted =
		input.encounterCount > 0
			? extractBreakdownStructuralMorphemes(input.knowledge)
			: [];

	if (extracted.length === 0) {
		if (existing.length > 0) {
			await Promise.all(existing.map((row) => ctx.db.delete(row._id)));
		}
		return 0;
	}

	const desiredKeys = await resolveCanonicalMorphemeKeys(ctx, extracted);
	const existingByKey = new Map<string, Doc<"visitorMorphemeFormations">>();
	const writes: Promise<unknown>[] = [];
	for (const row of existing) {
		if (existingByKey.has(row.morphemeKey)) {
			writes.push(ctx.db.delete(row._id));
		} else {
			existingByKey.set(row.morphemeKey, row);
		}
	}

	const meta: FormationRowMetadata = {
		canonicalForm: input.lemma.canonicalForm,
		lemmaKind: input.lemma.kind,
		emojiDescription: unitReadingEmojiDescription(input.reading),
		glossEn: extractOneLineGloss(input.knowledge, ["en"]),
		glossRu: extractOneLineGloss(input.knowledge, ["ru"]),
		gender: extractLemmaGender(input.lemma.coreFeatures),
		hasSepPrefix: extractHasSepPrefix(input.lemma),
		stratum: extractCoreString(input.lemma, "stratum"),
		encounterCount: input.encounterCount,
		lastEncounteredAt: input.lastEncounteredAt,
	};

	let written = 0;
	for (const [morphemeKey, isOutermost] of desiredKeys) {
		const stored = existingByKey.get(morphemeKey);
		if (stored) {
			existingByKey.delete(morphemeKey);
			if (!isFormationRowUnchanged(stored, meta, isOutermost)) {
				writes.push(ctx.db.patch(stored._id, { ...meta, isOutermost }));
				written += 1;
			}
			continue;
		}
		writes.push(
			ctx.db.insert(
				"visitorMorphemeFormations",
				buildFormationInsertDoc(input, morphemeKey, isOutermost, meta),
			),
		);
		written += 1;
	}

	for (const stale of existingByKey.values()) {
		writes.push(ctx.db.delete(stale._id));
	}
	if (writes.length > 0) await Promise.all(writes);
	return written;
}

/**
 * Recomputes `visitorMorphemeFormations` for one `(visitorId, readingId)` pair
 * by aggregating its live `visitorEncounters` and current `accumulatedKnowledge`.
 */
export async function recomputeVisitorReadingFormations(
	ctx: MutationCtx,
	visitorId: string,
	readingId: Id<"readings">,
	preloaded?: {
		readonly reading?: Doc<"readings">;
		readonly lemma?: Doc<"lemmas">;
		readonly knowledge?: unknown;
	},
): Promise<number> {
	const encounters = await ctx.db
		.query("visitorEncounters")
		.withIndex("by_visitor_id_and_reading_id", (q) =>
			q.eq("visitorId", visitorId).eq("readingId", readingId),
		)
		.collect();

	if (encounters.length === 0) {
		const stale = await ctx.db
			.query("visitorMorphemeFormations")
			.withIndex("by_visitor_reading", (q) =>
				q.eq("visitorId", visitorId).eq("readingId", readingId),
			)
			.collect();
		if (stale.length > 0) {
			await Promise.all(stale.map((row) => ctx.db.delete(row._id)));
		}
		return 0;
	}

	const reading = preloaded?.reading ?? (await ctx.db.get(readingId));
	if (!reading) return 0;
	const [lemma, knowledgeRow] = await Promise.all([
		preloaded?.lemma
			? Promise.resolve(preloaded.lemma)
			: ctx.db.get(reading.lemmaId),
		preloaded && "knowledge" in preloaded
			? Promise.resolve({ knowledge: preloaded.knowledge })
			: ctx.db
					.query("accumulatedKnowledge")
					.withIndex("by_owner_reading_key", (q) =>
						q.eq("ownerReadingKey", reading.readingKey),
					)
					.unique(),
	]);
	if (!lemma) return 0;

	let lastEncounteredAt = 0;
	for (const encounter of encounters) {
		if (encounter.encounteredAt > lastEncounteredAt) {
			lastEncounteredAt = encounter.encounteredAt;
		}
	}

	return syncVisitorMorphemeFormationsForReading(ctx, {
		visitorId,
		reading,
		lemma,
		knowledge: knowledgeRow?.knowledge,
		encounterCount: encounters.length,
		lastEncounteredAt,
	});
}
