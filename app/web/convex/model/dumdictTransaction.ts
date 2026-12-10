import {
	type AddNewNoteRequest,
	type ApplyGeneratedKnowledgeRequest,
	type CleanupRelationsRequest,
	type CleanupRelationsSlice,
	createDumdictPlanner,
	type DumdictPlanConflict,
	type DumdictPlanOutcome,
	type EnsureOwnedSurfaceRequest,
	type EnsureReadingEntryRequest,
	type MutationRejectedCode,
	type ReadingEntryContext,
	type ReadingEntryContextLoad,
	type ReevaluateShadowsRequest,
	type ReevaluateShadowsSlice,
} from "dumdict/planning";
import {
	SCROLL_TARGET_LANGUAGE,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import {
	type ReadingEntryContextArgs,
	readingEntryContextArgs,
} from "../dumdictStorage/contextRequest";
import type { PlannedChange } from "../dumdictStorage/preflight";
import {
	generatedKnowledgeContextChanges,
	loadCleanupRelationsSlice,
	loadReadingEntryContextSlice,
	loadReevaluateShadowsSlice,
} from "../dumdictStorage/queries";
import { MAX_PLANNED_CHANGES } from "../dumdictStorage/storage";
import { applyParsedDumdictPlanInLanguage } from "../dumdictStorage/transaction";
import { pendingLocatorIndexKey } from "./dumdictPendingIndexes";

export { completeAuthoredComponentKnowledge } from "../dumdictStorage/authoredKnowledge";
/**
 * The transaction-local pieces a host write uses beside the workflow methods:
 * the commit budget and the revision a request carries, the Dictionary
 * lookups it branches on, the reviewed-component writes outside a planned
 * commit, and the applier for a plan built elsewhere. The slice loaders
 * are the reads the workflow methods plan from, exported so tests can check
 * a slice and its commit budget directly, and the key builder turns a
 * Dumdict storage request into the args those loaders take.
 */
export {
	type ReadingEntryContextArgs,
	readingEntryContextArgs,
} from "../dumdictStorage/contextRequest";
export { dictionaryPlanResult } from "../dumdictStorage/dictionaryPlan";
export {
	loadCleanupRelationsSlice,
	loadOccurrenceSlice,
	loadReadingEntryContextSlice,
	loadReevaluateShadowsSlice,
	loadRekeySurfacesSlice,
	storedReadingsOf,
} from "../dumdictStorage/queries";
export {
	DICTIONARY_REVISION,
	findCanonicalLemmaByKey,
	findCanonicalReadingByKey,
	findReadingByKey,
	findReadingRowByKey,
	MAX_PLANNED_CHANGES,
	ownedSurfaceExists,
	pendingLocatorKey,
	readingEntryExistsByKey,
} from "../dumdictStorage/storage";
export {
	applyDumdictPlanInTransaction,
	materializeGrammaticalComponent,
} from "../dumdictStorage/transaction";

type DumdictTransactionPlan = {
	readonly changes: readonly PlannedChange[];
};

/** Outcome of planning and committing one dictionary workflow in the host transaction. */
export type DumdictTransactionOutcome =
	| {
			readonly status: "committed";
			readonly plan: DumdictTransactionPlan;
			/** The planner's summary of what the plan changed. */
			readonly message: string;
			/** Readings inserted or adopted during this commit. */
			readonly createdReadings?: ReadonlyArray<{
				readonly readingKey: string;
				readonly readingId: Id<"readings">;
			}>;
	  }
	| {
			readonly status: "rejected";
			readonly code: MutationRejectedCode;
			readonly message?: string;
	  }
	/** A stale workset found while planning, or a commit whose preconditions failed. */
	| DumdictPlanConflict;

/**
 * A plan with more changes than one commit takes. Nothing was written, so
 * the caller may split its request and send the parts.
 */
type DumdictOverBudget = {
	readonly status: "overBudget";
	readonly plannedChanges: number;
};

export type DumdictTransaction<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
> = {
	/** Plan a new Reading Note against the transaction's own state and apply it. */
	readonly addNewNote: (
		request: AddNewNoteRequest<L>,
	) => Promise<DumdictTransactionOutcome>;
	readonly ensureOwnedSurface: (
		request: EnsureOwnedSurfaceRequest<L>,
	) => Promise<DumdictTransactionOutcome>;
	readonly ensureReadingEntry: (
		request: EnsureReadingEntryRequest<L>,
	) => Promise<DumdictTransactionOutcome>;
	/** The one workflow a caller can split, so it reports an over-budget plan. */
	readonly applyGeneratedKnowledge: (
		request: ApplyGeneratedKnowledgeRequest<L>,
	) => Promise<DumdictTransactionOutcome | DumdictOverBudget>;
	readonly cleanupRelations: (
		request: CleanupRelationsRequest<L>,
	) => Promise<DumdictTransactionOutcome>;
	/**
	 * Re-evaluates the stored Shadows a Lemma change names. A plan larger
	 * than one commit writes nothing and reports its size.
	 */
	readonly reevaluateShadows: (
		request: ReevaluateShadowsRequest<L>,
	) => Promise<DumdictTransactionOutcome | DumdictOverBudget>;
};

/**
 * Transaction-local Shared Demo Dictionary persistence seam.
 *
 * The returned module never opens a nested Convex transaction. Dictionary
 * writes therefore commit or roll back with the host write that requested
 * them. Workflow methods plan where the data is: they read the slice from
 * `ctx.db`, plan with the same Dumdict planners as the Effect service, and
 * apply in the same transaction. A plan therefore commits against the reads
 * it was built from, so Convex's optimistic concurrency, not a revision check
 * or a retry loop, resolves concurrent writers.
 */
function createDumdictTransactionInLanguage<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	language: L,
	options?: {
		readonly inspectRequestId?: string;
		readonly deferAccumulatedKnowledgeForReadingKey?: string;
	},
): DumdictTransaction<L> {
	const planner = createDumdictPlanner(language);
	function contextArgs(load: ReadingEntryContextLoad<L>) {
		return readingEntryContextArgs(planner.contextRequest(load));
	}
	async function loadContext<Load extends ReadingEntryContextLoad<L>>(
		load: Load,
		args: ReadingEntryContextArgs = contextArgs(load),
	) {
		const slice = await loadReadingEntryContextSlice(ctx, args);
		return slice as unknown as Extract<
			ReadingEntryContext<L>,
			{ intent: Load["intent"] }
		>;
	}
	async function apply(
		outcome: DumdictPlanOutcome<L>,
	): Promise<DumdictTransactionOutcome> {
		if (outcome.status !== "planned") return outcome;
		const changes = outcome.plan
			.changes as unknown as readonly PlannedChange<L>[];
		const commit = await applyParsedDumdictPlanInLanguage(
			ctx,
			changes,
			language,
			options,
		);
		return commit.status === "committed"
			? {
					status: "committed",
					plan: {
						changes: changes as unknown as readonly PlannedChange[],
					},
					message: outcome.summary.message,
					...(commit.createdReadingIds.size > 0
						? {
								createdReadings: [
									...commit.createdReadingIds.entries(),
								].map(([readingKey, readingId]) => ({
									readingKey,
									readingId,
								})),
							}
						: {}),
				}
			: commit;
	}
	return {
		addNewNote: async (request) =>
			apply(
				planner.addNewNote(
					await loadContext({ intent: "addNewNote", request }),
					request,
				),
			),
		ensureOwnedSurface: async (request) =>
			apply(
				planner.ensureOwnedSurface(
					await loadContext({
						intent: "ensureOwnedSurface",
						request,
					}),
					request,
				),
			),
		ensureReadingEntry: async (request) =>
			apply(
				planner.ensureReadingEntry(
					await loadContext({
						intent: "ensureReadingEntry",
						request,
					}),
					request,
				),
			),
		applyGeneratedKnowledge: async (request) => {
			const load = {
				intent: "applyGeneratedKnowledge",
				request,
			} as const;
			const args = contextArgs(load);
			// The context is sized for the plan, so both bound one commit.
			const contextChanges =
				args.intent === "applyGeneratedKnowledge"
					? generatedKnowledgeContextChanges(args)
					: 0;
			if (contextChanges > MAX_PLANNED_CHANGES)
				return { status: "overBudget", plannedChanges: contextChanges };
			const outcome = planner.applyGeneratedKnowledge(
				await loadContext(load, args),
				request,
			);
			if (
				outcome.status === "planned" &&
				outcome.plan.changes.length > MAX_PLANNED_CHANGES
			)
				return {
					status: "overBudget",
					plannedChanges: outcome.plan.changes.length,
				};
			return apply(outcome);
		},
		cleanupRelations: async (request) =>
			apply(
				planner.cleanupRelations(
					(await loadCleanupRelationsSlice(
						ctx,
						request.resolutions.map(({ locator }) =>
							pendingLocatorIndexKey(locator),
						),
						language,
					)) as unknown as CleanupRelationsSlice<L>,
					request,
				),
			),
		reevaluateShadows: async (request) => {
			const outcome = planner.reevaluateShadows(
				(await loadReevaluateShadowsSlice(
					ctx,
					request,
					language,
				)) as unknown as ReevaluateShadowsSlice<L>,
				request,
			);
			if (
				outcome.status === "planned" &&
				outcome.plan.changes.length > MAX_PLANNED_CHANGES
			)
				return {
					status: "overBudget",
					plannedChanges: outcome.plan.changes.length,
				};
			return apply(outcome);
		},
	};
}

export function createDumdictTransaction(
	ctx: MutationCtx,
	options?: {
		readonly inspectRequestId?: string;
		readonly deferAccumulatedKnowledgeForReadingKey?: string;
		readonly language?: undefined;
	},
): DumdictTransaction<typeof SCROLL_TARGET_LANGUAGE>;
export function createDumdictTransaction<L extends SupportedTargetLanguage>(
	ctx: MutationCtx,
	options: {
		readonly language: L;
		readonly inspectRequestId?: string;
		readonly deferAccumulatedKnowledgeForReadingKey?: string;
	},
): DumdictTransaction<L>;
export function createDumdictTransaction(
	ctx: MutationCtx,
	options?: {
		readonly language?: SupportedTargetLanguage;
		readonly inspectRequestId?: string;
		readonly deferAccumulatedKnowledgeForReadingKey?: string;
	},
) {
	return createDumdictTransactionInLanguage(
		ctx,
		options?.language ?? SCROLL_TARGET_LANGUAGE,
		options,
	);
}
