import {
	paginationOptsValidator,
	paginationResultValidator,
} from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
	internalMutation,
	type MutationCtx,
	mutation,
	type QueryCtx,
	query,
} from "./_generated/server";
import { inspectionEnabled } from "./deploymentFlags";
import { requireMutationActorId, requireQueryActorId } from "./model/actor";
import { findDefinitionText } from "./model/definitionTexts";
import {
	inspectionScopeValidator,
	inspectionStepValidator,
	saveInspectionStep,
} from "./model/inspection";
import { deleteExpiredTablesBatch } from "./model/ownedRowCleanup";
import {
	inspectionClickDocValidator,
	inspectionPayloadDocValidator,
	inspectionStepDocValidator,
} from "./model/tables/inspection";
import { readableScroll } from "./scrollViews";

async function findInspectionDefinitionText(
	ctx: QueryCtx | MutationCtx,
	requestId: string,
	ownerReadingKey?: string,
	readingId?: Parameters<typeof ctx.db.get<"readings">>[0],
) {
	if (ownerReadingKey) return findDefinitionText(ctx, ownerReadingKey);
	const resolvedReadingId =
		readingId ??
		(
			await ctx.db
				.query("visitorEncounters")
				.withIndex("by_request_id", (q) => q.eq("requestId", requestId))
				.unique()
		)?.readingId;
	if (!resolvedReadingId) return null;
	const reading = await ctx.db.get(resolvedReadingId);
	return reading ? findDefinitionText(ctx, reading.readingKey) : null;
}

export { saveInspectionStep };

export const beginAnalysis = internalMutation({
	args: {
		requestId: v.string(),
		visitorId: v.string(),
		sourceText: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		if (!inspectionEnabled()) return null;
		await ctx.db.insert("inspectionClicks", {
			requestId: args.requestId,
			visitorId: args.visitorId,
			selectedSegment: "Sentence analysis",
			sentence: args.sourceText,
			selectionKind: "Analysis",
			startedAt: Date.now(),
			resolutionState: "Running",
		});
		return null;
	},
});

export const finishAnalysis = internalMutation({
	args: {
		requestId: v.string(),
		state: v.union(v.literal("Complete"), v.literal("PermanentFailure")),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		if (!inspectionEnabled()) return null;
		const record = await ctx.db
			.query("inspectionClicks")
			.withIndex("by_request_id", (q) =>
				q.eq("requestId", args.requestId),
			)
			.unique();
		if (record?.selectionKind === "Analysis") {
			await ctx.db.patch(record._id, {
				resolutionState: args.state,
				finishedAt: Date.now(),
			});
		}
		return null;
	},
});

const MAX_INSPECTION_HEADING_CHARS = 64;

function inspectionHeadingFor(selectedText: string, fallback: string): string {
	const normalized = selectedText.replace(/\s+/g, " ").trim();
	if (normalized.length === 0) return fallback;
	return normalized.length > MAX_INSPECTION_HEADING_CHARS
		? `${normalized.slice(0, MAX_INSPECTION_HEADING_CHARS - 1)}…`
		: normalized;
}

const selectionInspectionKindValidator = v.union(
	v.literal("SelectionTranslation"),
	v.literal("SelectionContext"),
);

export const beginSelectionInspection = internalMutation({
	args: {
		requestId: v.string(),
		visitorId: v.string(),
		startSentenceId: v.string(),
		selectedText: v.string(),
		selectionKind: selectionInspectionKindValidator,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		if (!inspectionEnabled()) return null;
		const sentenceId = ctx.db.normalizeId(
			"sentences",
			args.startSentenceId,
		);
		const candidateSentence = sentenceId
			? await ctx.db.get(sentenceId)
			: null;
		const scroll = candidateSentence
			? await readableScroll(
					ctx,
					candidateSentence.scrollId,
					args.visitorId,
				)
			: null;
		const sentence = scroll ? candidateSentence : null;
		const fallback =
			args.selectionKind === "SelectionTranslation"
				? "Selection translation"
				: "Passage context";
		const normalizedText = args.selectedText.replace(/\s+/g, " ").trim();
		await ctx.db.insert("inspectionClicks", {
			requestId: args.requestId,
			visitorId: args.visitorId,
			...(sentence ? { sentenceId: sentence._id } : {}),
			selectedSegment: inspectionHeadingFor(args.selectedText, fallback),
			sentence: sentence?.stitchedText ?? (normalizedText || fallback),
			selectionKind: args.selectionKind,
			startedAt: Date.now(),
			resolutionState: "Running",
		});
		return null;
	},
});

export const finishSelectionInspection = internalMutation({
	args: {
		requestId: v.string(),
		state: v.union(v.literal("Complete"), v.literal("PermanentFailure")),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		if (!inspectionEnabled()) return null;
		const record = await ctx.db
			.query("inspectionClicks")
			.withIndex("by_request_id", (q) =>
				q.eq("requestId", args.requestId),
			)
			.unique();
		if (
			record?.selectionKind === "SelectionTranslation" ||
			record?.selectionKind === "SelectionContext"
		) {
			await ctx.db.patch(record._id, {
				resolutionState: args.state,
				finishedAt: Date.now(),
			});
		}
		return null;
	},
});

export const recordSteps = internalMutation({
	args: {
		requestId: v.string(),
		scope: v.optional(inspectionScopeValidator),
		steps: v.array(
			inspectionStepValidator.extend({ payloadJson: v.string() }),
		),
	},
	returns: v.null(),
	handler: async (ctx, { requestId, steps, scope = "Resolution" }) => {
		const click = await ctx.db
			.query("inspectionClicks")
			.withIndex("by_request_id", (q) => q.eq("requestId", requestId))
			.unique();
		if (!click) return null;
		let rootFailed = false;
		if (steps.some((step) => !step.parentId)) {
			const [session, knowledge] = await Promise.all([
				ctx.db
					.query("resolutionSessions")
					.withIndex("by_request_id", (q) =>
						q.eq("requestId", requestId),
					)
					.unique(),
				ctx.db
					.query("knowledgeGenerationAttempts")
					.withIndex("by_attempt_key", (q) =>
						q.eq("attemptKey", requestId),
					)
					.unique(),
			]);
			const definitionText = await findInspectionDefinitionText(
				ctx,
				requestId,
				knowledge?.ownerReadingKey,
				session?.readingId,
			);
			rootFailed =
				(scope === "Knowledge" && knowledge?.state === "Failed") ||
				(scope === "DefinitionText" &&
					definitionText?.state === "Failed") ||
				(scope === "Resolution" &&
					session?.lifecycle.state === "Terminal" &&
					session.lifecycle.outcome === "PermanentFailure");
			await ctx.db.patch(click._id, {
				...(session?.lifecycle.state === "Terminal"
					? {
							resolutionState: session.lifecycle.outcome,
							finishedAt: session.updatedAt,
						}
					: {}),
				...(knowledge ? { knowledgeState: knowledge.state } : {}),
				...(definitionText
					? { definitionTextState: definitionText.state }
					: {}),
			});
		}
		const seenIds = new Set<string>();
		const uniqueSteps = steps.filter((step) => {
			if (seenIds.has(step.id)) return false;
			seenIds.add(step.id);
			return true;
		});
		await Promise.all(
			uniqueSteps.map((step) =>
				saveInspectionStep(
					ctx,
					requestId,
					!step.parentId && rootFailed
						? { ...step, status: "Failure" }
						: step,
				),
			),
		);
		return null;
	},
});
export const list = query({
	args: {
		visitorId: v.optional(v.string()),
		/** Hide selections that reused a stored result and generated nothing. */
		generatingOnly: v.optional(v.boolean()),
		paginationOpts: paginationOptsValidator,
	},
	returns: paginationResultValidator(inspectionClickDocValidator),
	handler: async (ctx, args) => {
		if (!inspectionEnabled()) {
			return { page: [], isDone: true, continueCursor: "" };
		}
		const actorId = await requireQueryActorId(ctx, args.visitorId);
		const clicks = ctx.db
			.query("inspectionClicks")
			.withIndex("by_visitor_id_and_started_at", (q) =>
				q.eq("visitorId", actorId),
			)
			.order("desc");
		return (
			args.generatingOnly
				? clicks.filter((q) =>
						q.neq(q.field("selectionKind"), "Available"),
					)
				: clicks
		).paginate(args.paginationOpts);
	},
});
export const detail = query({
	args: { visitorId: v.optional(v.string()), requestId: v.string() },
	returns: v.union(
		v.null(),
		v.object({
			click: inspectionClickDocValidator,
			state: v.string(),
			finishedAt: v.union(v.number(), v.null()),
			knowledgeState: v.union(v.string(), v.null()),
			definitionTextState: v.union(v.string(), v.null()),
		}),
	),
	handler: async (ctx, args) => {
		if (!inspectionEnabled()) return null;
		const actorId = await requireQueryActorId(ctx, args.visitorId);
		const click = await ctx.db
			.query("inspectionClicks")
			.withIndex("by_request_id", (q) =>
				q.eq("requestId", args.requestId),
			)
			.unique();
		if (!click || click.visitorId !== actorId) return null;
		const [session, knowledge] = await Promise.all([
			ctx.db
				.query("resolutionSessions")
				.withIndex("by_request_id", (q) =>
					q.eq("requestId", args.requestId),
				)
				.unique(),
			ctx.db
				.query("knowledgeGenerationAttempts")
				.withIndex("by_attempt_key", (q) =>
					q.eq("attemptKey", args.requestId),
				)
				.unique(),
		]);
		const definitionText = await findInspectionDefinitionText(
			ctx,
			args.requestId,
			knowledge?.ownerReadingKey,
			session?.readingId,
		);
		return {
			click,
			state:
				click.selectionKind === "Available"
					? "Reused"
					: session?.lifecycle.state === "Terminal"
						? session.lifecycle.outcome
						: session
							? session.lifecycle.activity
							: (click.resolutionState ?? "Session removed"),
			finishedAt:
				session?.lifecycle.state === "Terminal"
					? session.updatedAt
					: (click.finishedAt ?? null),
			knowledgeState: knowledge?.state ?? click.knowledgeState ?? null,
			definitionTextState:
				definitionText?.state ?? click.definitionTextState ?? null,
		};
	},
});
export const steps = query({
	args: {
		visitorId: v.optional(v.string()),
		requestId: v.string(),
		paginationOpts: paginationOptsValidator,
	},
	returns: paginationResultValidator(inspectionStepDocValidator),
	handler: async (ctx, args) => {
		if (!inspectionEnabled()) {
			return { page: [], isDone: true, continueCursor: "" };
		}
		const actorId = await requireQueryActorId(ctx, args.visitorId);
		const click = await ctx.db
			.query("inspectionClicks")
			.withIndex("by_request_id", (q) =>
				q.eq("requestId", args.requestId),
			)
			.unique();
		if (!click || click.visitorId !== actorId)
			throw new Error("Inspection not found.");
		return ctx.db
			.query("inspectionSteps")
			.withIndex("by_request_id_and_started_at", (q) =>
				q.eq("requestId", args.requestId),
			)
			.paginate(args.paginationOpts);
	},
});
export const payload = query({
	args: {
		visitorId: v.optional(v.string()),
		stepId: v.id("inspectionSteps"),
		paginationOpts: paginationOptsValidator,
	},
	returns: paginationResultValidator(inspectionPayloadDocValidator),
	handler: async (ctx, args) => {
		if (!inspectionEnabled()) {
			return { page: [], isDone: true, continueCursor: "" };
		}
		const actorId = await requireQueryActorId(ctx, args.visitorId);
		const step = await ctx.db.get(args.stepId);
		if (!step) throw new Error("Step not found.");
		const click = await ctx.db
			.query("inspectionClicks")
			.withIndex("by_request_id", (q) =>
				q.eq("requestId", step.requestId),
			)
			.unique();
		if (!click || click.visitorId !== actorId)
			throw new Error("Inspection not found.");
		return ctx.db
			.query("inspectionPayloads")
			.withIndex("by_step_id_and_part", (q) =>
				q.eq("stepId", args.stepId),
			)
			.paginate(args.paginationOpts);
	},
});

/** Browser round-trip timing replaces the transaction-frozen selection clock. */
export const recordSelectionTiming = mutation({
	args: {
		visitorId: v.optional(v.string()),
		requestId: v.string(),
		startedAt: v.number(),
		durationMs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		if (!inspectionEnabled()) return null;
		const actorId = await requireMutationActorId(ctx, args.visitorId);
		if (
			!Number.isFinite(args.startedAt) ||
			!Number.isFinite(args.durationMs) ||
			args.durationMs < 0 ||
			args.durationMs > 3_600_000
		)
			throw new Error("Invalid selection timing.");
		const click = await ctx.db
			.query("inspectionClicks")
			.withIndex("by_request_id", (q) =>
				q.eq("requestId", args.requestId),
			)
			.unique();
		if (
			!click ||
			click.visitorId !== actorId ||
			Math.abs(args.startedAt - click.startedAt) > 3_600_000
		)
			return null;
		const step = await ctx.db
			.query("inspectionSteps")
			.withIndex("by_request_id_and_id", (q) =>
				q
					.eq("requestId", args.requestId)
					.eq("id", `${args.requestId}:selection`),
			)
			.unique();
		if (step?.timing === "Unmeasured") {
			await ctx.db.patch(step._id, {
				name:
					click.selectionKind === "Available"
						? "Select segment · reuse stored result"
						: click.selectionKind === "PronounExplanation"
							? "Explain pronoun · schedule run"
							: click.selectionKind === "FolioProcessing"
								? "Make folio clickable · schedule run"
								: "Select segment · schedule resolution",
				owner: "app/web · browser → Convex (round trip)",
				startedAt: args.startedAt,
				durationMs: args.durationMs,
				timing: undefined,
			});
			await ctx.db.patch(click._id, { startedAt: args.startedAt });
		}
		return null;
	},
});

export const INSPECTION_RETENTION_MS = 7 * 24 * 60 * 60 * 1_000;

export const cleanupExpired = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { hasMore } = await deleteExpiredTablesBatch(
			ctx,
			["inspectionClicks", "inspectionSteps", "inspectionPayloads"],
			Date.now() - INSPECTION_RETENTION_MS,
		);
		if (hasMore) {
			await ctx.scheduler.runAfter(
				0,
				internal.resolutionInspection.cleanupExpired,
				{},
			);
		}
		return null;
	},
});
