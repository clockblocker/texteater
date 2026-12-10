import type { Infer } from "convex/values";
import type * as Dumrel from "dumrel/types";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { inspectionRequested } from "./inspection";
import { recordKnowledgeProductionRun } from "./knowledgeProductionRuns";
import type { knowledgeProductionEvidenceValidator } from "./validators";

/**
 * The Knowledge Attempt module. It owns every attempt transition: demand,
 * promotion of the next Waiting attempt, claim, publication progress, each
 * settled outcome, stale recovery, and deletion. One scheduling path starts
 * every run together with its watchdog. A transition that ends a run names
 * the run it ends, so a late action can never settle its replacement.
 * Callers ask it to move an attempt; nothing else writes an attempt row.
 */

export type KnowledgeAttempt = Doc<"knowledgeGenerationAttempts">;

/** Longer than a Convex action may run, so a quiet run is a dead one. */
export const STALE_KNOWLEDGE_RUN_AFTER_MS = 11 * 60 * 1_000;

/**
 * How long a Reading whose Knowledge run failed starts no other run. Failure
 * codes cannot tell a passing failure from a lasting one, and every click and
 * opened note demands again under its own attemptKey, so the cooldown holds
 * for the Reading, not the attempt. Only an interrupted run is exempt: its
 * action died, and the model never answered.
 */
export const KNOWLEDGE_RETRY_COOLDOWN_MS = 5 * 60 * 1_000;

const INTERRUPTED_MESSAGE =
	"Knowledge generation was interrupted. Please retry.";

/**
 * The run an ending transition belongs to. `null` is a run whose action
 * never claimed it; such an action may only end an attempt still Scheduled.
 */
export type KnowledgeRun = number | null;

export type KnowledgeAttemptEnding =
	| { readonly kind: "Committed" }
	| { readonly kind: "LostRace" }
	| {
			readonly kind: "Failed";
			readonly failureCode: string;
			readonly failureMessage: string;
	  };

export function findKnowledgeAttempt(
	ctx: MutationCtx | QueryCtx,
	attemptKey: string,
) {
	return ctx.db
		.query("knowledgeGenerationAttempts")
		.withIndex("by_attempt_key", (q) => q.eq("attemptKey", attemptKey))
		.unique();
}

function claimedRun(attempt: KnowledgeAttempt): number {
	return attempt.runNumber ?? 1;
}

/** Whether `run` is the attempt's current run and may still end it. */
export function ownsKnowledgeRun(
	attempt: KnowledgeAttempt,
	run: KnowledgeRun,
): boolean {
	return run === null
		? attempt.state === "Scheduled"
		: attempt.state === "Running" && claimedRun(attempt) === run;
}

async function findActiveAttempt(
	ctx: MutationCtx,
	ownerReadingKey: string,
): Promise<KnowledgeAttempt | null> {
	const [scheduled, running] = await Promise.all(
		(["Scheduled", "Running"] as const).map((state) =>
			ctx.db
				.query("knowledgeGenerationAttempts")
				.withIndex(
					"by_owner_reading_key_and_state_and_updated_at",
					(q) =>
						q
							.eq("ownerReadingKey", ownerReadingKey)
							.eq("state", state),
				)
				.take(1),
		),
	);
	return scheduled?.[0] ?? running?.[0] ?? null;
}

function coversDemand(
	existing: KnowledgeAttempt,
	requested: {
		readonly translationLanguages: readonly Dumrel.TranslationLanguage[];
		readonly attestationId?: Id<"attestations">;
	},
): boolean {
	if (
		requested.attestationId !== undefined &&
		existing.attestationId === undefined
	) {
		return false;
	}
	const covered = new Set(existing.translationLanguages ?? ["en"]);
	return requested.translationLanguages.every((language) =>
		covered.has(language),
	);
}

/**
 * How much longer the Reading's latest failure holds back its next run, or 0.
 * The index range holds only failures inside the cooldown.
 */
async function knowledgeCooldownRemaining(
	ctx: MutationCtx,
	ownerReadingKey: string,
): Promise<number> {
	const now = Date.now();
	const recentFailures = ctx.db
		.query("knowledgeGenerationAttempts")
		.withIndex("by_owner_reading_key_and_state_and_updated_at", (q) =>
			q
				.eq("ownerReadingKey", ownerReadingKey)
				.eq("state", "Failed")
				.gt("updatedAt", now - KNOWLEDGE_RETRY_COOLDOWN_MS),
		)
		.order("desc");
	for await (const failed of recentFailures) {
		if (failed.failureCode !== "interrupted")
			return failed.updatedAt + KNOWLEDGE_RETRY_COOLDOWN_MS - now;
	}
	return 0;
}

/** The one scheduling path: the run's action and the watchdog that guards it. */
async function startRun(
	ctx: MutationCtx,
	attempt: Pick<KnowledgeAttempt, "attemptKey" | "runNumber">,
	knownInspect?: boolean,
): Promise<void> {
	const inspect =
		knownInspect ?? (await inspectionRequested(ctx, attempt.attemptKey));
	await ctx.scheduler.runAfter(
		0,
		internal.knowledgeGenerationActions.runKnowledgeGeneration,
		{ attemptKey: attempt.attemptKey, ...(inspect ? { inspect } : {}) },
	);
	await ctx.scheduler.runAfter(
		STALE_KNOWLEDGE_RUN_AFTER_MS,
		internal.knowledgeGeneration.recoverStaleRun,
		{
			attemptKey: attempt.attemptKey,
			runNumber: (attempt.runNumber ?? 0) + 1,
		},
	);
}

/** Queues a Failed attempt again, behind an active one or at once. */
async function retryFailedAttempt(
	ctx: MutationCtx,
	attempt: KnowledgeAttempt,
): Promise<void> {
	const waiting =
		(await findActiveAttempt(ctx, attempt.ownerReadingKey)) !== null;
	await ctx.db.patch(attempt._id, {
		state: waiting ? "Waiting" : "Scheduled",
		failureCode: undefined,
		failureMessage: undefined,
		updatedAt: Date.now(),
	});
	if (!waiting) await startRun(ctx, attempt);
}

/**
 * Starts the Reading's longest-waiting demand once no attempt is active.
 * During a cooldown it schedules itself for the cooldown's end instead.
 */
export async function promoteNextWaiting(
	ctx: MutationCtx,
	ownerReadingKey: string,
): Promise<void> {
	const [waiting] = await ctx.db
		.query("knowledgeGenerationAttempts")
		.withIndex("by_owner_reading_key_and_state_and_updated_at", (q) =>
			q.eq("ownerReadingKey", ownerReadingKey).eq("state", "Waiting"),
		)
		.take(1);
	if (!waiting || (await findActiveAttempt(ctx, ownerReadingKey)) !== null)
		return;
	const cooldown = await knowledgeCooldownRemaining(ctx, ownerReadingKey);
	if (cooldown > 0) {
		await ctx.scheduler.runAfter(
			cooldown,
			internal.knowledgeGeneration.promoteWaiting,
			{ ownerReadingKey },
		);
		return;
	}
	await ctx.db.patch(waiting._id, {
		state: "Scheduled",
		updatedAt: Date.now(),
	});
	await startRun(ctx, waiting);
}

/**
 * Records one occurrence's demand for Knowledge. A repeated demand is
 * idempotent, and one for a Failed attempt retries it. Only one attempt per
 * Reading is active, and later demands wait behind it unless an active or
 * already-waiting attempt already covers the requested translation languages.
 * While the Reading cools down after a failure, a demand starts nothing and
 * records nothing; the next one after the cooldown does.
 */
export async function demandKnowledgeAttempt(
	ctx: MutationCtx,
	demand: {
		readonly attemptKey: string;
		readonly visitorId: string;
		readonly readingId: Id<"readings">;
		readonly attestationId?: Id<"attestations">;
		readonly contextHint?: string;
		readonly ownerReadingKey: string;
		readonly translationLanguages: readonly Dumrel.TranslationLanguage[];
		readonly inspect?: boolean;
	},
): Promise<void> {
	const { inspect, attestationId, contextHint, ...baseRow } = demand;
	const attemptRow = {
		...baseRow,
		...(attestationId !== undefined ? { attestationId } : {}),
		...(contextHint !== undefined ? { contextHint } : {}),
	};
	const existing = await findKnowledgeAttempt(ctx, attemptRow.attemptKey);
	if (existing) {
		if (
			existing.visitorId !== attemptRow.visitorId ||
			existing.readingId !== attemptRow.readingId ||
			existing.attestationId !== attestationId ||
			existing.ownerReadingKey !== attemptRow.ownerReadingKey
		) {
			throw new Error("attemptKey collides with a different occurrence.");
		}
		if (
			existing.state === "Failed" &&
			(await knowledgeCooldownRemaining(
				ctx,
				attemptRow.ownerReadingKey,
			)) === 0
		)
			await retryFailedAttempt(ctx, existing);
		return;
	}
	if ((await knowledgeCooldownRemaining(ctx, attemptRow.ownerReadingKey)) > 0)
		return;
	const active = await findActiveAttempt(ctx, attemptRow.ownerReadingKey);
	if (active) {
		if (coversDemand(active, attemptRow)) return;
		const waitingRows = await ctx.db
			.query("knowledgeGenerationAttempts")
			.withIndex("by_owner_reading_key_and_state_and_updated_at", (q) =>
				q
					.eq("ownerReadingKey", attemptRow.ownerReadingKey)
					.eq("state", "Waiting"),
			)
			.take(8);
		if (waitingRows.some((row) => coversDemand(row, attemptRow))) {
			return;
		}
	}
	const now = Date.now();
	await ctx.db.insert("knowledgeGenerationAttempts", {
		...attemptRow,
		translationLanguages: [...attemptRow.translationLanguages],
		state: active ? "Waiting" : "Scheduled",
		createdAt: now,
		updatedAt: now,
	});
	if (!active) await startRun(ctx, attemptRow, inspect);
}

/**
 * Claims the Scheduled attempt for a new run and returns its number. Any
 * other state means the action is late or duplicated and must not run.
 */
export async function claimKnowledgeRun(
	ctx: MutationCtx,
	attempt: KnowledgeAttempt,
): Promise<number | null> {
	if (attempt.state !== "Scheduled") return null;
	const runNumber = (attempt.runNumber ?? 0) + 1;
	await ctx.db.patch(attempt._id, {
		state: "Running",
		runNumber,
		publicationSequence: undefined,
		failureCode: undefined,
		failureMessage: undefined,
		updatedAt: Date.now(),
	});
	return runNumber;
}

/** Records an incremental publication; it also shows the run is alive. */
export async function recordKnowledgePublication(
	ctx: MutationCtx,
	attempt: KnowledgeAttempt,
	publicationSequence: number,
): Promise<void> {
	await ctx.db.patch(attempt._id, {
		publicationSequence,
		updatedAt: Date.now(),
	});
}

/**
 * Ends `run` of the attempt and starts the next Waiting demand for its
 * Reading. Returns false, writing nothing, when `run` no longer owns it.
 */
export async function endKnowledgeRun(
	ctx: MutationCtx,
	attempt: KnowledgeAttempt,
	run: KnowledgeRun,
	ending: KnowledgeAttemptEnding,
	values: { readonly publicationSequence?: number } = {},
): Promise<boolean> {
	if (!ownsKnowledgeRun(attempt, run)) return false;
	await ctx.db.patch(attempt._id, {
		...values,
		state: ending.kind,
		failureCode:
			ending.kind === "Failed"
				? ending.failureCode.slice(0, 100)
				: undefined,
		failureMessage:
			ending.kind === "Failed" ? ending.failureMessage : undefined,
		updatedAt: Date.now(),
	});
	await promoteNextWaiting(ctx, attempt.ownerReadingKey);
	return true;
}

/** Fails `run`, keeping its production evidence beside the attempt. */
export async function failKnowledgeRun(
	ctx: MutationCtx,
	attempt: KnowledgeAttempt,
	run: KnowledgeRun,
	failure: { readonly failureCode: string; readonly failureMessage: string },
	productionEvidence?: Infer<typeof knowledgeProductionEvidenceValidator>,
): Promise<boolean> {
	if (!ownsKnowledgeRun(attempt, run)) return false;
	if (productionEvidence)
		await recordKnowledgeProductionRun(
			ctx,
			attempt,
			productionEvidence,
			"Failure",
		);
	return endKnowledgeRun(ctx, attempt, run, { kind: "Failed", ...failure });
}

/**
 * The watchdog `startRun` schedules. A run that stayed quiet longer than an
 * action may live lost its action, so the attempt fails as interrupted and
 * the next demand starts; a learner's retry reruns it.
 */
export async function recoverStaleKnowledgeRun(
	ctx: MutationCtx,
	args: { readonly attemptKey: string; readonly runNumber: number },
): Promise<boolean> {
	const attempt = await findKnowledgeAttempt(ctx, args.attemptKey);
	if (!attempt) return false;
	const run: KnowledgeRun =
		attempt.state === "Scheduled" &&
		(attempt.runNumber ?? 0) + 1 === args.runNumber
			? null
			: args.runNumber;
	if (!ownsKnowledgeRun(attempt, run)) return false;
	const age = Date.now() - attempt.updatedAt;
	if (age < STALE_KNOWLEDGE_RUN_AFTER_MS) {
		await ctx.scheduler.runAfter(
			STALE_KNOWLEDGE_RUN_AFTER_MS - age,
			internal.knowledgeGeneration.recoverStaleRun,
			args,
		);
		return false;
	}
	return endKnowledgeRun(ctx, attempt, run, {
		kind: "Failed",
		failureCode: "interrupted",
		failureMessage: INTERRUPTED_MESSAGE,
	});
}

const DELETE_ATTEMPTS_WAVE_SIZE = 32;
const RUNS_PER_ATTEMPT_QUERY = 32;

async function deleteAttemptWave(
	ctx: MutationCtx,
	wave: readonly KnowledgeAttempt[],
	remainingBudget: number,
	endedActiveOwners: Set<string>,
): Promise<{ deleted: number; complete: boolean }> {
	const runCap = Math.min(remainingBudget, RUNS_PER_ATTEMPT_QUERY);
	const runsByAttempt = await Promise.all(
		wave.map((attempt) =>
			ctx.db
				.query("knowledgeProductionRuns")
				.withIndex("by_attempt_key_and_run", (q) =>
					q.eq("attemptKey", attempt.attemptKey),
				)
				.take(runCap + 1),
		),
	);
	let deleted = 0;
	let complete = true;
	const deletePromises: Promise<void>[] = [];
	for (const [index, attempt] of wave.entries()) {
		if (deleted >= remainingBudget) {
			complete = false;
			break;
		}
		const fetched = runsByAttempt[index] ?? [];
		const runsToDelete = fetched.slice(
			0,
			Math.min(runCap, remainingBudget - deleted),
		);
		for (const run of runsToDelete)
			deletePromises.push(ctx.db.delete(run._id));
		deleted += runsToDelete.length;
		if (
			fetched.length > runCap ||
			runsToDelete.length < fetched.length ||
			deleted >= remainingBudget
		) {
			complete = false;
			break;
		}
		deletePromises.push(ctx.db.delete(attempt._id));
		deleted += 1;
		if (attempt.state === "Scheduled" || attempt.state === "Running") {
			endedActiveOwners.add(attempt.ownerReadingKey);
		}
	}
	if (deletePromises.length > 0) await Promise.all(deletePromises);
	return { deleted, complete };
}

/**
 * Deletes attempts with their production runs, spending at most `budget`
 * deletions, and starts the next Waiting demand of every Reading whose
 * active attempt went.
 */
export async function deleteKnowledgeAttempts(
	ctx: MutationCtx,
	attempts: readonly KnowledgeAttempt[],
	budget: number,
): Promise<{ deleted: number; complete: boolean }> {
	if (attempts.length === 0) return { deleted: 0, complete: true };
	if (budget <= 0) return { deleted: 0, complete: false };
	let deleted = 0;
	let complete = true;
	const endedActiveOwners = new Set<string>();
	for (
		let offset = 0;
		offset < attempts.length;
		offset += DELETE_ATTEMPTS_WAVE_SIZE
	) {
		if (deleted >= budget) {
			complete = false;
			break;
		}
		const wave = attempts.slice(offset, offset + DELETE_ATTEMPTS_WAVE_SIZE);
		const step = await deleteAttemptWave(
			ctx,
			wave,
			budget - deleted,
			endedActiveOwners,
		);
		deleted += step.deleted;
		if (!step.complete) {
			complete = false;
			break;
		}
	}
	if (endedActiveOwners.size > 0) {
		await Promise.all(
			[...endedActiveOwners].map((ownerReadingKey) =>
				promoteNextWaiting(ctx, ownerReadingKey),
			),
		);
	}
	return { deleted, complete };
}
