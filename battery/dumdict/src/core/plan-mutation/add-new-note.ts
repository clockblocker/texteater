import {
	lemmaIdentityKey,
	readingIdentityKey,
	sameLemma,
	sameReading,
} from "dumling";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import type {
	LemmaRecord,
	PendingSemanticRelationRecord,
	PlannedChangeOp,
	ReadingEntry,
	SurfaceEntry,
} from "../../domain-types";
import { makeSurfaceId } from "../../dumling-id";
import {
	parseAsReadingEntry,
	unwrapDumdictParse,
} from "../../parsing/lightweight-parsers";
import type { AddNewNoteRequest } from "../../public";
import type { AddNewNoteContext } from "../../storage";
import { lemmaLanguage, readingLemma } from "../identity";
import { applyParadigm, paradigmChange } from "../occurrence/paradigm";
import {
	createPendingSemanticRelationRecord,
	deduplicatePendingSemanticRelationRecords,
	pendingSemanticRelationLocatorKey,
} from "../pending";
import {
	planRelationMaintenance,
	type RelationRequest,
} from "../plan-relation-maintenance";
import { relationAdditionsToPatches } from "./relation-additions-to-patches";
import { relationRemovalsToPatches } from "./relation-removals-to-patches";
import type { PlanMutationRejected, PlanMutationResult } from "./result";
import { shadowRecordChanges, shadowRequest } from "./shadow-record-changes";

function uniqueBy<T>(values: T[], keyFor: (value: T) => string): T[] {
	const seen = new Set<string>();
	return values.filter((value) => {
		const key = keyFor(value);
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

function appendRelation<L extends Dumling.Language>(
	knowledge: Dumrel.LanguageReadingKnowledge<L>,
	relation: Dumrel.DirectSemanticRelation,
	target: Dumling.Lemma<L>,
) {
	const semanticRelations =
		knowledge.semanticRelations !== undefined &&
		knowledge.semanticRelations.targetKind !== "reading" &&
		knowledge.semanticRelations.targetKind !== "mixed"
			? knowledge.semanticRelations
			: {};
	const existing = semanticRelations[relation] ?? [];
	if (!existing.some((value) => sameLemma(value, target)))
		semanticRelations[relation] = [...existing, target];
	knowledge.semanticRelations = semanticRelations;
}

function makePendingRecords<L extends Dumling.Language>(
	slice: AddNewNoteContext<L>,
	request: AddNewNoteRequest<L>,
): PendingSemanticRelationRecord<L>[] {
	const existing = new Set(
		slice.exactPendingRelations.map(({ locator }) =>
			pendingSemanticRelationLocatorKey(locator),
		),
	);
	return deduplicatePendingSemanticRelationRecords(
		(request.draft.relations ?? []).flatMap((relation) => {
			if (relation.target.kind !== "pending") return [];
			const record = createPendingSemanticRelationRecord<L>(
				request.draft.reading,
				relation.target.pending,
			);
			return existing.has(
				pendingSemanticRelationLocatorKey(record.locator),
			)
				? []
				: [record];
		}),
	);
}

function explicitTargetsArePresent<L extends Dumling.Language>(
	slice: AddNewNoteContext<L>,
	request: AddNewNoteRequest<L>,
) {
	const lemmas = new Set(
		slice.explicitExistingLemmaTargets.map(({ lemma }) =>
			lemmaIdentityKey(lemma),
		),
	);
	return (request.draft.relations ?? []).every(
		(relation) =>
			relation.target.kind === "pending" ||
			lemmas.has(lemmaIdentityKey(relation.target.lemma)),
	);
}

/**
 * Plans a parsed draft, whose relation targets all use its Reading's
 * language (the planner's request check refuses others).
 */
export function planAddNewNote<L extends Dumling.Language>(
	slice: AddNewNoteContext<L>,
	request: AddNewNoteRequest<L>,
): PlanMutationResult<L> | PlanMutationRejected {
	const { reading, note } = request.draft;
	const lemma = readingLemma(reading);
	if (
		(request.draft.relations ?? []).some(
			(relation) =>
				relation.target.kind === "existing" &&
				sameLemma(relation.target.lemma, lemma),
		)
	)
		return {
			status: "rejected",
			code: "selfRelation",
			message: "A Reading cannot relate directly to its own Lemma.",
		};
	if (slice.existingReading)
		return {
			status: "rejected",
			code: "readingAlreadyExists",
			message: "Reading already exists.",
		};
	if (slice.existingOwnedSurfaces.length > 0)
		return {
			status: "rejected",
			code: "ownedSurfaceAlreadyExists",
			message: "An owned surface already exists.",
		};
	if (!explicitTargetsArePresent(slice, request))
		return {
			status: "rejected",
			code: "relationTargetMissing",
			message: "An explicit relation target Lemma is missing.",
		};
	if (slice.attestationLinksWithRefs.length > 0)
		return {
			status: "rejected",
			code: "occurrenceAttestedElsewhere",
			message:
				"An occurrence of the draft is already attested elsewhere.",
		};
	const paradigm = applyParadigm({
		lemma,
		readings: [...slice.lemmaReadings, reading],
		paradigm: slice.existingLemma?.paradigm,
		changes: request.draft.paradigmChanges ?? [],
	});
	if (!paradigm.ok)
		return {
			status: "rejected",
			code: "invalidRequest",
			message: paradigm.message,
		};

	const baseReading: ReadingEntry<L> = { reading, ...note };
	const lemmaRecord: LemmaRecord<L> = {
		lemma,
		...(!slice.existingLemma && paradigm.paradigm
			? { paradigm: paradigm.paradigm }
			: {}),
	};
	const ownedSurfaceEntries: SurfaceEntry<L>[] = uniqueBy(
		(request.draft.ownedSurfaces ?? []).map(
			({ surface, note: surfaceNote }) => ({
				id: makeSurfaceId(lemmaLanguage(lemma), surface),
				surface,
				ownerLemma: lemma,
				...surfaceNote,
			}),
		),
		({ id }) => id,
	);
	const newPending = makePendingRecords(slice, request);
	const newPendingKeys = new Set(
		newPending.map(({ locator }) =>
			pendingSemanticRelationLocatorKey(locator),
		),
	);
	// Adding the Lemma re-evaluates every stored Shadow it matches.
	const reevaluated = deduplicatePendingSemanticRelationRecords(
		slice.pendingRelationsMatchingProposedLemma,
	).filter(
		(record) =>
			!newPendingKeys.has(
				pendingSemanticRelationLocatorKey(record.locator),
			),
	);
	const requests: RelationRequest<L>[] = [
		...(request.draft.relations ?? []).flatMap((relation) =>
			relation.target.kind === "existing" && "relation" in relation
				? [
						{
							sourceReading: reading,
							relation: relation.relation,
							target: {
								kind: "lemma" as const,
								lemma: relation.target.lemma,
							},
						},
					]
				: [],
		),
		...newPending.map((record) => shadowRequest(record, "propose")),
		...reevaluated.map((record) => shadowRequest(record, "reevaluate")),
	];
	const relationPlan = planRelationMaintenance({
		lemmas: [
			...slice.relationLemmas,
			...(slice.existingLemma ? [] : [lemmaRecord]),
		],
		readings: [...slice.relationReadings, baseReading],
		requests,
	});
	if (relationPlan.status === "rejected") return relationPlan;

	const knowledge: Dumrel.LanguageReadingKnowledge<L> = {};
	for (const addition of relationPlan.additions) {
		if (
			addition.targetKind !== "reading" &&
			sameReading(addition.reading, reading)
		)
			appendRelation(knowledge, addition.relation, addition.targetLemma);
	}
	// Relation targets become the new entry's Knowledge, and only the whole
	// entry checks them against its Reading (a target shares its family).
	const storedReading: ReadingEntry<L> =
		Object.keys(knowledge).length === 0
			? baseReading
			: unwrapDumdictParse(
					parseAsReadingEntry(
						{ ...baseReading, knowledge },
						lemmaLanguage(lemma),
					),
				);
	const patches = [
		...relationRemovalsToPatches(
			relationPlan.removals,
			slice.relationReadings,
			slice.revision,
		),
		...relationAdditionsToPatches(
			relationPlan.additions.filter(
				(addition) => !sameReading(addition.reading, reading),
			),
			slice.revision,
		),
	];
	const records = shadowRecordChanges(
		relationPlan.shadowOutcomes,
		reevaluated,
		slice.revision,
	);

	const changes: PlannedChangeOp<L>[] = [];
	if (!slice.existingLemma)
		changes.push({
			type: "createLemma",
			record: lemmaRecord,
			preconditions: [
				{ kind: "revisionMatches", revision: slice.revision },
				{ kind: "lemmaMissing", lemma },
			],
		});
	// A link names a Surface the draft adds or one the Lemma already owns.
	const draftSurfaceIds = new Set(ownedSurfaceEntries.map(({ id }) => id));
	const linkedSurfaces = uniqueBy(
		note.attestationLinks.flatMap(({ surfaceId }) =>
			draftSurfaceIds.has(surfaceId) ? [] : [surfaceId],
		),
		(id) => id,
	);
	changes.push(
		{
			type: "createReading",
			entry: storedReading,
			preconditions: [
				{ kind: "revisionMatches", revision: slice.revision },
				{ kind: "lemmaExists", lemma },
				{ kind: "readingMissing", reading },
				...linkedSurfaces.map((surfaceId) => ({
					kind: "surfaceExists" as const,
					surfaceId,
				})),
			],
		},
		...(slice.existingLemma
			? paradigmChange(
					slice.revision,
					lemma,
					slice.existingLemma.paradigm,
					paradigm.paradigm,
				)
			: []),
		...patches,
		...records.deletions,
		...records.creations,
		...ownedSurfaceEntries.map(
			(entry): PlannedChangeOp<L> => ({
				type: "createOwnedSurface",
				entry,
				preconditions: [
					{ kind: "revisionMatches", revision: slice.revision },
					{ kind: "lemmaExists", lemma },
					{ kind: "surfaceMissing", surfaceId: entry.id },
				],
			}),
		),
	);

	return {
		status: "planned",
		baseRevision: slice.revision,
		changes,
		affected: {
			lemmas: [lemma],
			readings: uniqueBy(
				[
					reading,
					...relationPlan.additions.map(({ reading }) => reading),
					...relationPlan.removals.map(({ reading }) => reading),
				],
				readingIdentityKey,
			),
			surfaceIds: ownedSurfaceEntries.map(({ id }) => id),
			pendingIds: uniqueBy(
				records.touched.map(({ locator }) => locator.targetPendingId),
				(id) => id,
			),
		},
		summary: { message: "Added new learner reading." },
	};
}
