import {
	lemmaIdentityKey,
	readingIdentityKey,
	sameLemma,
	sameReading,
} from "dumling";
import type * as Dumling from "dumling/types";
import { isPairedStructuralRelation } from "dumrel";

import type {
	PendingSemanticRelationRecord,
	ReadingEntry,
} from "../../domain-types";
import {
	createPendingSemanticRelationRecord,
	pendingSemanticRelationLocatorKey,
	unitShadowOf,
} from "../pending";
import type {
	PlannedRelationAddition,
	PlannedRelationRemoval,
} from "../plan-relation-maintenance";
import {
	coreFeaturesFilterOf,
	type FlattenedRelationEntry,
	relationTargetsOf,
} from "../relation-targets.js";

/**
 * A Lemma-mode claim on a removed Lemma, and the Shadow relation it becomes:
 * the record stored under its locator, or a new one from the Lemma's Shadow,
 * resolved to the removed Lemma for as long as the plan evaluates it.
 */
export type RemovedLemmaClaim<L extends Dumling.Language> = {
	claim: PlannedRelationRemoval<L>;
	record: PendingSemanticRelationRecord<L>;
};

type RemovedTargetClaimsBuckets<L extends Dumling.Language> = {
	readingClaims: PlannedRelationRemoval<L>[];
	retargetedReadingClaims: PlannedRelationAddition<L>[];
	downgradedPairedRecords: PendingSemanticRelationRecord<L>[];
	lemmaClaims: RemovedLemmaClaim<L>[];
};

function alreadyClaimsReading<L extends Dumling.Language>(
	entry: ReadingEntry<L>,
	relation: string,
	target: Dumling.Reading<L>,
): boolean {
	return relationTargetsOf(
		entry.knowledge?.semanticRelations,
		entry.reading.lemma.language,
	).some(
		(item) =>
			item.relation === relation &&
			item.targetKind === "reading" &&
			sameReading(item.target, target),
	);
}

function collectRemovedReadingClaim<L extends Dumling.Language>(
	entry: ReadingEntry<L>,
	item: Extract<FlattenedRelationEntry<L>, { targetKind: "reading" }>,
	readingReplacements: ReadonlyMap<string, Dumling.Reading<L>> | undefined,
	storedByLocator: ReadonlyMap<string, PendingSemanticRelationRecord<L>>,
	buckets: RemovedTargetClaimsBuckets<L>,
): void {
	const { reading } = entry;
	buckets.readingClaims.push({
		reading,
		relation: item.relation,
		targetKind: "reading",
		targetReading: item.target,
	});
	const replacement = readingReplacements?.get(
		readingIdentityKey(item.target),
	);
	if (replacement) {
		if (
			!sameReading(reading, replacement) &&
			!alreadyClaimsReading(entry, item.relation, replacement)
		) {
			buckets.retargetedReadingClaims.push({
				reading,
				relation: item.relation,
				targetKind: "reading",
				targetReading: replacement,
			});
		}
		return;
	}
	if (
		isPairedStructuralRelation(item.relation) &&
		!sameLemma(reading.lemma, item.target.lemma)
	) {
		const filter = coreFeaturesFilterOf(item.target.lemma);
		const fresh = createPendingSemanticRelationRecord<L>(reading, {
			relation: item.relation,
			target: unitShadowOf<L>(item.target.lemma),
			...(filter ? { coreFeaturesFilter: filter } : {}),
		});
		const stored = storedByLocator.get(
			pendingSemanticRelationLocatorKey(fresh.locator),
		);
		buckets.downgradedPairedRecords.push(stored ?? fresh);
	}
}

function collectRemovedLemmaClaim<L extends Dumling.Language>(
	reading: Dumling.Reading<L>,
	item: Extract<FlattenedRelationEntry<L>, { targetKind: "lemma" }>,
	storedByLocator: ReadonlyMap<string, PendingSemanticRelationRecord<L>>,
	buckets: RemovedTargetClaimsBuckets<L>,
): void {
	const fresh = createPendingSemanticRelationRecord<L>(reading, {
		relation: item.relation,
		target: unitShadowOf<L>(item.target),
	});
	const stored = storedByLocator.get(
		pendingSemanticRelationLocatorKey(fresh.locator),
	);
	buckets.lemmaClaims.push({
		claim: {
			reading,
			relation: item.relation,
			targetLemma: item.target,
		},
		record: {
			...(stored ?? fresh),
			resolvedLemma: item.target,
		},
	});
}

/**
 * What a removal does to the claims the Readings it keeps hold on what it
 * removes (system ADR 0011, ADR 0043, ADR 0059):
 *
 * - A Reading-mode claim on a removed Reading with a `readingReplacements`
 *   entry (Merge / Relabel Move `A → B`) is retracted from `A` and re-targeted
 *   to `B` (deduping self-edges and existing duplicate claims).
 * - A Reading-mode claim on a purely deleted Reading is retracted; if the
 *   relation is a paired structural axis (`causativeOf`, `passiveOf`, etc.)
 *   targeting another Lemma, it is downgraded back to an enriched
 *   `PendingSemanticRelationRecord` so it self-heals when the sense returns.
 * - A Lemma-mode claim on a removed Lemma becomes that Lemma's Shadow relation.
 */
export function removedTargetClaims<L extends Dumling.Language>(input: {
	readonly readings: readonly ReadingEntry<L>[];
	readonly records: readonly PendingSemanticRelationRecord<L>[];
	readonly removedLemmas: readonly Dumling.Lemma<L>[];
	readonly removedReadings?: readonly Dumling.Reading<L>[];
	readonly readingReplacements?: ReadonlyMap<string, Dumling.Reading<L>>;
}): RemovedTargetClaimsBuckets<L> {
	const removedLemmaKeys = new Set(input.removedLemmas.map(lemmaIdentityKey));
	const removedReadingKeys = new Set(
		(input.removedReadings ?? []).map(readingIdentityKey),
	);
	const readingGone = (reading: Dumling.Reading<L>) =>
		removedReadingKeys.has(readingIdentityKey(reading)) ||
		removedLemmaKeys.has(lemmaIdentityKey(reading.lemma));
	const storedByLocator = new Map(
		input.records.map((record) => [
			pendingSemanticRelationLocatorKey(record.locator),
			record,
		]),
	);
	const buckets: RemovedTargetClaimsBuckets<L> = {
		readingClaims: [],
		retargetedReadingClaims: [],
		downgradedPairedRecords: [],
		lemmaClaims: [],
	};
	const seen = new Set<string>();

	for (const entry of input.readings) {
		const { reading } = entry;
		const readingKey = readingIdentityKey(reading);
		if (seen.has(readingKey) || readingGone(reading)) continue;
		seen.add(readingKey);

		for (const item of relationTargetsOf(
			entry.knowledge?.semanticRelations,
			reading.lemma.language,
		)) {
			if (item.targetKind === "reading") {
				if (readingGone(item.target)) {
					collectRemovedReadingClaim(
						entry,
						item,
						input.readingReplacements,
						storedByLocator,
						buckets,
					);
				}
			} else if (removedLemmaKeys.has(lemmaIdentityKey(item.target))) {
				collectRemovedLemmaClaim(
					reading,
					item,
					storedByLocator,
					buckets,
				);
			}
		}
	}

	return buckets;
}
