import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { type FunctionReference, getFunctionName } from "convex/server";
import { api } from "../convex/_generated/api";
import type { ActionCtx } from "../convex/_generated/server";
import { folioProcessingPort } from "../convex/model/folios";
import { windowsOf } from "../server/folios";
import { foliosOf, runFolio, submitBook, VISITOR } from "./support/books";
import { createTestConvex } from "./support/convex";

beforeEach(() => {
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
});

test("disjoint storeSave mutations run in parallel and the last window finalizes without a trailing nextWindow call", async () => {
	const t = createTestConvex();
	const [, scrollId] = await submitBook(t);
	if (!scrollId) throw new Error("A chapter Scroll.");
	const folios = await foliosOf(t, scrollId);
	const folio = folios[0];
	if (!folio) throw new Error("A Folio.");
	const sentences = await t.run((ctx) =>
		ctx.db
			.query("sentences")
			.withIndex("by_scroll_id_and_position", (q) =>
				q
					.eq("scrollId", folio.scrollId)
					.gte("position", folio.start)
					.lt("position", folio.end),
			)
			.collect(),
	);
	const expectedWindows = windowsOf(sentences).length;
	await t.mutation(api.folios.request, {
		folioId: folio._id,
		visitorId: VISITOR,
	});
	let nextWindowCalls = 0;
	let saveInFlight = 0;
	let maxSavesInFlight = 0;
	const runMutation = async (
		reference: FunctionReference<"mutation">,
		args: Record<string, unknown>,
	) => {
		const name = getFunctionName(reference);
		const mutate = t.mutation as (
			reference: FunctionReference<"mutation">,
			args: Record<string, unknown>,
		) => Promise<unknown>;
		if (name === "folios:nextWindow") {
			nextWindowCalls++;
			return mutate(reference, args);
		}
		if (
			name === "folios:storeSave" &&
			Array.isArray(args.shares) &&
			args.shares.length > 0
		) {
			saveInFlight++;
			maxSavesInFlight = Math.max(maxSavesInFlight, saveInFlight);
			await Promise.resolve();
			try {
				return await mutate(reference, args);
			} finally {
				saveInFlight--;
			}
		}
		return mutate(reference, args);
	};
	const port = folioProcessingPort(
		{ runMutation } as unknown as ActionCtx,
		folio._id,
		1,
	);
	expect(await runFolio(t, folio._id, { port })).toEqual({
		kind: "Done",
	});
	// Exactly one nextWindow per window, with no extra trailing call to discover null.
	expect(nextWindowCalls).toBe(expectedWindows);
	expect(maxSavesInFlight).toBeGreaterThan(1);
	expect((await t.run((ctx) => ctx.db.get(folio._id)))?.state).toBe(
		"Processed",
	);
});
