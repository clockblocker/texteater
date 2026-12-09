import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { api } from "../convex/_generated/api";
import {
	createTestConvex,
	submitText,
	type TestConvexDb,
} from "./support/convex";
import { unavailableProviders } from "./support/providers";

/*
 * A hosted deployment leaves TF_ADMIN and TF_INSPECTION unset, so an
 * anonymous caller can neither wipe shared data nor read or capture inspection.
 */

const FLAGS = ["TF_ADMIN", "TF_INSPECTION", "TF_ALLOW_ANONYMOUS"] as const;
const previous = Object.fromEntries(
	FLAGS.map((name) => [name, process.env[name]]),
);

beforeEach(() => {
	jest.useFakeTimers();
	for (const name of FLAGS) delete process.env[name];
});

afterEach(() => {
	jest.useRealTimers();
	for (const name of FLAGS) {
		const value = previous[name];
		if (value === undefined) delete process.env[name];
		else process.env[name] = value;
	}
});

function inspectionRows(t: TestConvexDb) {
	return t.run(async (ctx) => [
		...(await ctx.db.query("inspectionClicks").collect()),
		...(await ctx.db.query("inspectionSteps").collect()),
		...(await ctx.db.query("inspectionPayloads").collect()),
	]);
}

test("without TF_ADMIN the global wipes reject and write nothing", async () => {
	const t = createTestConvex();
	await submitText(t, [["Die", " ", "Banken", "."]]);

	await expect(t.action(api.dataReset.clearSharedData, {})).rejects.toThrow(
		"disabled",
	);
	await expect(t.action(api.dataReset.stripAnalyses, {})).rejects.toThrow(
		"disabled",
	);
	expect(
		await t.run(async (ctx) => ({
			scrolls: (await ctx.db.query("scrolls").collect()).length,
			segments: (await ctx.db.query("segments").collect()).length,
		})),
	).toEqual({ scrolls: 1, segments: 4 });
});

test("without TF_INSPECTION a selection or submission asking for inspection captures none", async () => {
	const t = createTestConvex();
	const { sentenceIds } = await submitText(t, [["Die", " ", "Banken", "."]]);
	const sentenceId = sentenceIds[0];
	if (!sentenceId) throw new Error("Expected a Sentence.");

	expect(
		await t.mutation(api.resolutionSessions.selectSegment, {
			requestId: "request-1",
			visitorId: "visitor-1",
			sentenceId,
			clickedSegmentIndex: 2,
			inspect: true,
		}),
	).toMatchObject({ kind: "Resolving" });
	const providers = unavailableProviders();
	try {
		await t
			.action(api.orchestration.submitText, {
				visitorId: "visitor-1",
				submissionKey: "inspected",
				sourceText: "Die Banken sind geschlossen.",
				inspectionVisitorId: "visitor-1",
			})
			.catch(() => undefined);
	} finally {
		providers.restore();
	}

	expect(await inspectionRows(t)).toEqual([]);
});

test("without TF_INSPECTION public resolutionInspection queries and mutations stay closed", async () => {
	const t = createTestConvex();
	const { stepId } = await t.run(async (ctx) => {
		await ctx.db.insert("inspectionClicks", {
			requestId: "request-1",
			visitorId: "visitor-1",
			selectedSegment: "Banken",
			sentence: "Die Banken.",
			startedAt: 100,
			selectionKind: "Resolving",
		});
		const stepId = await ctx.db.insert("inspectionSteps", {
			requestId: "request-1",
			id: "request-1:selection",
			name: "Select segment",
			kind: "Code",
			owner: "app/web",
			startedAt: 100,
			durationMs: 0,
			timing: "Unmeasured",
			status: "Success",
		});
		await ctx.db.insert("inspectionPayloads", {
			stepId,
			part: 0,
			text: '{"secret":true}',
		});
		return { stepId };
	});

	const paginationOpts = { numItems: 10, cursor: null };
	expect(
		await t.query(api.resolutionInspection.list, {
			visitorId: "visitor-1",
			paginationOpts,
		}),
	).toEqual({ page: [], isDone: true, continueCursor: "" });
	expect(
		await t.query(api.resolutionInspection.detail, {
			visitorId: "visitor-1",
			requestId: "request-1",
		}),
	).toBeNull();
	expect(
		await t.query(api.resolutionInspection.steps, {
			visitorId: "visitor-1",
			requestId: "request-1",
			paginationOpts,
		}),
	).toEqual({ page: [], isDone: true, continueCursor: "" });
	expect(
		await t.query(api.resolutionInspection.payload, {
			visitorId: "visitor-1",
			stepId,
			paginationOpts,
		}),
	).toEqual({ page: [], isDone: true, continueCursor: "" });
	await t.mutation(api.resolutionInspection.recordSelectionTiming, {
		visitorId: "visitor-1",
		requestId: "request-1",
		startedAt: 95,
		durationMs: 42,
	});
	const step = await t.run((ctx) => ctx.db.get(stepId));
	expect(step?.durationMs).toBe(0);
	expect(step?.timing).toBe("Unmeasured");
});

test("the flags query reports each flag", async () => {
	const t = createTestConvex({ requireAuth: true });
	expect(await t.query(api.deploymentFlags.get, {})).toEqual({
		admin: false,
		inspection: false,
		authRequired: true,
	});
	process.env.TF_ADMIN = "1";
	process.env.TF_INSPECTION = "1";
	process.env.TF_ALLOW_ANONYMOUS = "1";
	expect(await t.query(api.deploymentFlags.get, {})).toEqual({
		admin: true,
		inspection: true,
		authRequired: false,
	});
});
