import { readingIdentityKey } from "dumling";
import type * as Dumling from "dumling/types";

import type { PlannedChangeOp, StoreRevision } from "../../domain-types";
import { relationAdditionsToPatches } from "./relation-additions-to-patches";
import { relationRemovalsToPatches } from "./relation-removals-to-patches";
import { removedTargetClaims } from "./removed-target-claims";
import { shadowRecordChanges } from "./shadow-record-changes";

/**
 * The writes that move the claims a removal leaves on what it removes, in
 * the plan that removes it (`removeOccurrence` / `removeReading`). Every claim
 * targeting a removed Reading or Lemma is retracted; Merge/Relabel moves
 * re-target Reading-mode claims to the replacement Reading, pure deletions of
 * paired structural claims downgrade to enriched pending Shadows, and
 * Lemma-mode claims on removed Lemmas leave their Shadow relation pending.
 */
export function planRemovedTargetClaims<L extends Dumling.Language>(
	revision: StoreRevision,
	input: Parameters<typeof removedTargetClaims<L>>[0],
): {
	changes: PlannedChangeOp<L>[];
	readings: Dumling.Reading<L>[];
	pendingIds: string[];
} {
	const {
		readingClaims,
		retargetedReadingClaims,
		downgradedPairedRecords,
		lemmaClaims,
	} = removedTargetClaims(input);
	const claims = [...readingClaims, ...lemmaClaims.map(({ claim }) => claim)];
	const writes = shadowRecordChanges(
		[
			...lemmaClaims.map(({ record }) => {
				const { resolvedLemma: _removed, ...pending } = record;
				return { record, next: pending };
			}),
			...downgradedPairedRecords.map((record) => {
				const { resolvedLemma: _removed, ...pending } = record;
				return { record, next: pending };
			}),
		],
		input.records,
		revision,
	);
	const readings = new Map(
		[...claims, ...retargetedReadingClaims].map(({ reading }) => [
			readingIdentityKey(reading),
			reading,
		]),
	);
	return {
		changes: [
			...relationRemovalsToPatches(claims, input.readings, revision),
			...relationAdditionsToPatches(retargetedReadingClaims, revision),
			...writes.deletions,
			...writes.creations,
		],
		readings: [...readings.values()],
		pendingIds: [
			...new Set(
				writes.touched.map(({ locator }) => locator.targetPendingId),
			),
		],
	};
}
