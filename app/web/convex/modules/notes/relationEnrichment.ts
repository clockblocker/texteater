import { isRecord } from "common-utils";
import type * as Dumling from "dumling/types";
import { isPairedStructuralRelation } from "dumrel";
import type * as Dumrel from "dumrel/types";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../../server/linguisticIdentity";
import type { ReflexiveSlot } from "../../../shared/reflexive-slot";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
	countVisitorReadingEncounters,
	extractLemmaGender,
	extractOneLineGloss,
	extractPragmaticSummary,
} from "./knowledgeGloss";
import { storedReflexiveSlot } from "./readingReflexive";
import { unitReadingEmojiDescription } from "./unitReadingFamilies";

export type EnrichedRelationProjection = {
	readonly relation: Dumrel.SemanticRelation;
	readonly targetCanonicalForm: string;
	readonly targetReflexive: ReflexiveSlot | null;
	readonly provenance: "direct" | "inferred";
	readonly target:
		| { readonly kind: "Lemma"; readonly lemmaId: Id<"lemmas"> }
		| { readonly kind: "Reading"; readonly readingId: Id<"readings"> };
	readonly targetReadingId?: Id<"readings">;
	readonly targetEmojiDescription?: string;
	readonly targetGender?: string;
	readonly targetKind?: string;
	readonly targetGloss?: string;
	readonly targetRegister?: Dumrel.Register;
	readonly targetAttitude?: Dumrel.Attitude;
	readonly targetVariety?: Dumrel.Variety[];
	readonly encounterCount?: number;
	readonly isEncountered?: boolean;
	readonly tier?: "tier1" | "tier2";
};

type RawProjectedItem =
	| {
			readonly relation: Dumrel.SemanticRelation;
			readonly targetKind: "reading";
			readonly targetReading: Dumling.Reading;
			readonly provenance: "direct" | "inferred";
	  }
	| {
			readonly relation: Dumrel.SemanticRelation;
			readonly targetKind: "lemma";
			readonly targetLemma: Dumling.Lemma;
			readonly provenance: "direct" | "inferred";
	  };

export type LoadedNeighborhoodData = {
	readonly readingDocsByUnit: ReadonlyMap<unknown, Doc<"readings">>;
	readonly lemmaDocsByValue: ReadonlyMap<unknown, Doc<"lemmas">>;
	readonly readingsByKey: ReadonlyMap<string, Doc<"readings">>;
	readonly lemmasByKey: ReadonlyMap<string, Doc<"lemmas">>;
	readonly accumulatedKnowledge: ReadonlyMap<
		string,
		Doc<"accumulatedKnowledge"> | null
	>;
};

function relationTier(relation: Dumrel.SemanticRelation): "tier1" | "tier2" {
	return isPairedStructuralRelation(relation) ||
		relation === "baseVerbOf" ||
		relation === "activeOf"
		? "tier1"
		: "tier2";
}

function compareEnrichedRelations(
	left: EnrichedRelationProjection,
	right: EnrichedRelationProjection,
): number {
	const leftEnc = left.isEncountered ? 1 : 0;
	const rightEnc = right.isEncountered ? 1 : 0;
	if (leftEnc !== rightEnc) return rightEnc - leftEnc;
	const leftCount = left.encounterCount ?? 0;
	const rightCount = right.encounterCount ?? 0;
	if (leftCount !== rightCount) return rightCount - leftCount;
	const leftTier = left.tier === "tier1" ? 1 : 0;
	const rightTier = right.tier === "tier1" ? 1 : 0;
	if (leftTier !== rightTier) return rightTier - leftTier;
	const leftDirect = left.provenance === "direct" ? 1 : 0;
	const rightDirect = right.provenance === "direct" ? 1 : 0;
	if (leftDirect !== rightDirect) return rightDirect - leftDirect;
	return left.targetCanonicalForm.localeCompare(right.targetCanonicalForm);
}

function collectCandidateReadingIds(
	projections: readonly RawProjectedItem[],
	loaded: LoadedNeighborhoodData,
	lemmaReadingsMap: ReadonlyMap<Id<"lemmas">, Doc<"readings">[]>,
): Id<"readings">[] {
	const ids: Id<"readings">[] = [];
	for (const item of projections) {
		if (item.targetKind === "reading") {
			const doc =
				loaded.readingDocsByUnit.get(item.targetReading) ??
				loaded.readingsByKey.get(
					readingIdentityKey(item.targetReading),
				);
			if (doc) ids.push(doc._id);
			continue;
		}
		const lemmaDoc =
			loaded.lemmaDocsByValue.get(item.targetLemma) ??
			loaded.lemmasByKey.get(lemmaIdentityKey(item.targetLemma));
		if (!lemmaDoc) continue;
		for (const reading of lemmaReadingsMap.get(lemmaDoc._id) ?? []) {
			ids.push(reading._id);
		}
	}
	return ids;
}

function pragmaticFields(knowledge: unknown) {
	const pragmatics = extractPragmaticSummary(knowledge);
	return {
		...(pragmatics.register ? { targetRegister: pragmatics.register } : {}),
		...(pragmatics.attitude ? { targetAttitude: pragmatics.attitude } : {}),
		...(pragmatics.variety
			? { targetVariety: [...pragmatics.variety] }
			: {}),
	};
}

function enrichReadingItem(
	item: Extract<RawProjectedItem, { targetKind: "reading" }>,
	loaded: LoadedNeighborhoodData,
	encounterByReading: ReadonlyMap<Id<"readings">, number>,
	options?: {
		readonly visitorId?: string;
		readonly preferredTranslationLanguages?: readonly Dumrel.TranslationLanguage[];
	},
): EnrichedRelationProjection | null {
	const targetDoc =
		loaded.readingDocsByUnit.get(item.targetReading) ??
		loaded.readingsByKey.get(readingIdentityKey(item.targetReading));
	if (!targetDoc) return null;
	const targetKnowledge = loaded.accumulatedKnowledge.get(
		targetDoc.readingKey,
	)?.knowledge;
	const gloss = extractOneLineGloss(
		targetKnowledge,
		options?.preferredTranslationLanguages,
	);
	const gender = extractLemmaGender(item.targetReading.lemma.coreFeatures);
	const encounterCount = encounterByReading.get(targetDoc._id) ?? 0;
	return {
		relation: item.relation,
		targetCanonicalForm: item.targetReading.lemma.canonicalForm,
		targetReflexive: storedReflexiveSlot(
			targetKnowledge,
			item.targetReading.lemma.language,
		),
		provenance: item.provenance,
		target: { kind: "Reading", readingId: targetDoc._id },
		targetReadingId: targetDoc._id,
		targetEmojiDescription: unitReadingEmojiDescription(targetDoc),
		...(gender ? { targetGender: gender } : {}),
		targetKind: item.targetReading.lemma.kind,
		...(gloss ? { targetGloss: gloss } : {}),
		...pragmaticFields(targetKnowledge),
		...(options?.visitorId
			? { encounterCount, isEncountered: encounterCount > 0 }
			: {}),
		tier: relationTier(item.relation),
	};
}

function enrichLemmaItem(
	item: Extract<RawProjectedItem, { targetKind: "lemma" }>,
	loaded: LoadedNeighborhoodData,
	lemmaReadingsMap: ReadonlyMap<Id<"lemmas">, Doc<"readings">[]>,
	encounterByReading: ReadonlyMap<Id<"readings">, number>,
	options?: {
		readonly visitorId?: string;
		readonly preferredTranslationLanguages?: readonly Dumrel.TranslationLanguage[];
	},
): EnrichedRelationProjection | null {
	const targetDoc =
		loaded.lemmaDocsByValue.get(item.targetLemma) ??
		loaded.lemmasByKey.get(lemmaIdentityKey(item.targetLemma));
	if (!targetDoc) return null;
	const readingsForLemma = lemmaReadingsMap.get(targetDoc._id) ?? [];
	const singleReading =
		readingsForLemma.length === 1 ? readingsForLemma[0] : undefined;
	const representativeReading =
		singleReading ??
		readingsForLemma.find(
			(r) => (encounterByReading.get(r._id) ?? 0) > 0,
		) ??
		readingsForLemma[0];
	const repKnowledge = representativeReading
		? loaded.accumulatedKnowledge.get(representativeReading.readingKey)
				?.knowledge
		: undefined;
	const gloss = extractOneLineGloss(
		repKnowledge,
		options?.preferredTranslationLanguages,
	);
	const gender = extractLemmaGender(targetDoc.coreFeatures);
	const encounterCount = readingsForLemma.reduce(
		(sum, r) => sum + (encounterByReading.get(r._id) ?? 0),
		0,
	);
	const emoji =
		singleReading && isRecord(singleReading)
			? unitReadingEmojiDescription(singleReading)
			: undefined;
	return {
		relation: item.relation,
		targetCanonicalForm: targetDoc.canonicalForm,
		targetReflexive: null,
		provenance: item.provenance,
		target: { kind: "Lemma", lemmaId: targetDoc._id },
		...(singleReading ? { targetReadingId: singleReading._id } : {}),
		...(emoji ? { targetEmojiDescription: emoji } : {}),
		...(gender ? { targetGender: gender } : {}),
		targetKind: targetDoc.kind,
		...(gloss ? { targetGloss: gloss } : {}),
		...pragmaticFields(repKnowledge),
		...(options?.visitorId
			? { encounterCount, isEncountered: encounterCount > 0 }
			: {}),
		tier: relationTier(item.relation),
	};
}

/**
 * Resolves Visitor encounter counts, glosses, emoji descriptions, gender, and
 * pragmatic metadata for projected semantic relations, sorting encountered
 * items first (ADR 0059).
 */
export async function enrichRelationProjections(
	ctx: QueryCtx,
	projections: readonly RawProjectedItem[],
	loaded: LoadedNeighborhoodData,
	options?: {
		readonly visitorId?: string;
		readonly preferredTranslationLanguages?: readonly Dumrel.TranslationLanguage[];
	},
): Promise<EnrichedRelationProjection[]> {
	const lemmaReadingsMap = new Map<Id<"lemmas">, Doc<"readings">[]>();
	for (const reading of loaded.readingsByKey.values()) {
		const bucket = lemmaReadingsMap.get(reading.lemmaId);
		if (bucket) bucket.push(reading);
		else lemmaReadingsMap.set(reading.lemmaId, [reading]);
	}

	const candidateReadingIds = collectCandidateReadingIds(
		projections,
		loaded,
		lemmaReadingsMap,
	);
	const encounterByReading = options?.visitorId
		? await countVisitorReadingEncounters(
				ctx,
				options.visitorId,
				candidateReadingIds,
			)
		: new Map<Id<"readings">, number>();

	const enriched: EnrichedRelationProjection[] = [];
	for (const item of projections) {
		const row =
			item.targetKind === "reading"
				? enrichReadingItem(item, loaded, encounterByReading, options)
				: enrichLemmaItem(
						item,
						loaded,
						lemmaReadingsMap,
						encounterByReading,
						options,
					);
		if (row) enriched.push(row);
	}

	if (options?.visitorId) {
		enriched.sort(compareEnrichedRelations);
	}
	return enriched;
}
