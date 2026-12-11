import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeFunctionReference, type TransactionLimits } from "convex/server";
import { convexTest, type TestConvexRoot } from "convex-test";
import { internal } from "../../convex/_generated/api";
import type { DataModel, Id } from "../../convex/_generated/dataModel";
import type { ActionCtx } from "../../convex/_generated/server";
import schema from "../../convex/schema";
import {
	type StoredSegment,
	type StoredUnit,
	unresolvedUnits,
} from "../../server/storedSegments";

/**
 * The single Convex database stand-in for tf-demo tests. It runs the real
 * registered functions by reference against `convex/schema.ts`, so argument
 * and return validators, document validation, and index names are exercised.
 * The model and the segmenter stay injected as mocks at their own seams.
 */
export type TestConvexDb = TestConvexRoot<DataModel>;

const convexRoot = fileURLToPath(new URL("../../convex", import.meta.url));

/** Bun has no `import.meta.glob`, so the module map is built from disk. */
const modules: Record<string, () => Promise<unknown>> = Object.fromEntries(
	readdirSync(convexRoot, { recursive: true, encoding: "utf8" })
		.filter((path) => path.endsWith(".ts"))
		.map((path) => [
			`../../convex/${path}`,
			() => import(`../../convex/${path}`),
		]),
);

/**
 * The built modules of a Convex component package, which the packages'
 * own `test` helpers would find through `import.meta.glob`.
 */
function componentModules(packageDirectory: string) {
	const root = join(packageDirectory, "dist", "component");
	return Object.fromEntries(
		readdirSync(root, { recursive: true, encoding: "utf8" })
			.filter((path) => path.endsWith(".js"))
			.map((path) => [join(root, path), () => import(join(root, path))]),
	);
}

const betterAuthDirectory = dirname(
	fileURLToPath(import.meta.resolve("@convex-dev/better-auth/package.json")),
);
const rateLimiterDirectory = dirname(
	fileURLToPath(import.meta.resolve("@convex-dev/rate-limiter/package.json")),
);
const batchWorkerDirectory = dirname(
	Bun.resolveSync(
		"@convex-dev/batch-worker/package.json",
		rateLimiterDirectory,
	),
);

/** Each component convex.config.ts mounts that the functions call, by its mount path. */
const components = await Promise.all(
	(
		[
			["betterAuth", betterAuthDirectory],
			["rateLimiter", rateLimiterDirectory],
			["rateLimiter/batchWorker", batchWorkerDirectory],
		] as const
	).map(async ([name, directory]) => ({
		name,
		schema: (await import(join(directory, "dist/component/schema.js")))
			.default,
		modules: componentModules(directory),
	})),
);

function registerComponents(t: TestConvexDb): TestConvexDb {
	for (const { name, schema, modules } of components)
		t.registerComponent(name, schema, modules);
	return t;
}

/**
 * With `transactionLimits`, every transaction is held to Convex's
 * per-transaction limits: `true` for the defaults, or the defaults with the
 * given limits tightened.
 *
 * Existing tests call public functions with anonymous `visitorId` fixtures;
 * pass `{ requireAuth: true }` to simulate a hosted deployment where
 * `TF_ALLOW_ANONYMOUS` is unset and every public call requires a JWT identity.
 */
export function createTestConvex(
	options: {
		readonly transactionLimits?: true | TransactionLimits;
		readonly requireAuth?: boolean;
	} = {},
): TestConvexDb {
	if (options.requireAuth) {
		delete process.env.TF_ALLOW_ANONYMOUS;
	} else if (process.env.TF_ALLOW_ANONYMOUS === undefined) {
		process.env.TF_ALLOW_ANONYMOUS = "1";
	}
	return registerComponents(
		(options.transactionLimits === undefined
			? convexTest(schema, modules)
			: convexTest({
					schema,
					modules,
					transactionLimits: options.transactionLimits,
				})) as unknown as TestConvexDb,
	);
}

/** The stand-in with some Convex modules replaced, keyed by their path under convex/. */
export function createTestConvexWith(
	replaced: Record<string, () => Promise<unknown>>,
	options: { readonly requireAuth?: boolean } = {},
): TestConvexDb {
	if (options.requireAuth) {
		delete process.env.TF_ALLOW_ANONYMOUS;
	} else if (process.env.TF_ALLOW_ANONYMOUS === undefined) {
		process.env.TF_ALLOW_ANONYMOUS = "1";
	}
	return registerComponents(
		convexTest(schema, {
			...modules,
			...Object.fromEntries(
				Object.entries(replaced).map(([path, load]) => [
					`../../convex/${path}`,
					load,
				]),
			),
		}) as unknown as TestConvexDb,
	);
}

/**
 * The stand-in with the Note Study test fixtures registered as the
 * `noteStudyFixtures` module, reachable through `noteStudyFixtures`.
 */
export function createSeededConvex(): TestConvexDb {
	return createTestConvexWith({
		"noteStudyFixtures.ts": () => import("../fixtures/note-study/seeder"),
	});
}

export const noteStudyFixtures = {
	load: makeFunctionReference<"mutation">("noteStudyFixtures:load"),
	consolidateExamples: makeFunctionReference<"mutation">(
		"noteStudyFixtures:consolidateExamples",
	),
	catalog: makeFunctionReference<"query">("noteStudyFixtures:catalog"),
};

/** Loading the ~3,500 seeded Note Study fixture rows takes a few seconds. */
export const SEEDED_FIXTURE_TIMEOUT_MS = 30_000;

/**
 * An action context whose hops run the real registered functions. It replaces
 * mocks that dispatched hops by function-name string, so a renamed or removed
 * hop fails the test instead of passing silently.
 */
export function actionContext(
	t: TestConvexDb,
): Pick<ActionCtx, "runQuery" | "runMutation" | "runAction"> {
	return {
		runQuery: t.query as ActionCtx["runQuery"],
		runMutation: t.mutation as ActionCtx["runMutation"],
		runAction: t.action as ActionCtx["runAction"],
	};
}

type SegmentSpec =
	| string
	| {
			readonly kind:
				| "ResolvableText"
				| "OpaqueText"
				| "Whitespace"
				| "Punctuation";
			readonly text: string;
			readonly surface?: string;
	  };

function segmentKind(text: string) {
	if (/^\s+$/.test(text)) return "Whitespace" as const;
	if (/^\p{P}+$/u.test(text)) return "Punctuation" as const;
	return "ResolvableText" as const;
}

const specKind = (spec: SegmentSpec) =>
	typeof spec === "string" ? segmentKind(spec) : spec.kind;

/**
 * Each ResolvableText Segment as its own unit intake left Unresolved: a
 * click on one settles at selection, with no run.
 */
export function unresolvedWords(
	sentence: readonly SegmentSpec[],
): StoredUnit[] {
	return unresolvedUnits(sentence.map((spec) => ({ kind: specKind(spec) })));
}

/**
 * Each ResolvableText Segment as its own unit on one Lexeme route: a stand-in
 * for the units intake routes, whose kind the fake resolutions ignore, so a
 * click on one runs a session.
 */
function routedWordUnits(
	segments: readonly Pick<StoredSegment, "kind">[],
): StoredUnit[] {
	return segments.flatMap((segment, index) =>
		segment.kind === "ResolvableText"
			? [
					{
						segments: [index],
						route: {
							language: "de" as const,
							family: "Lexeme" as const,
							kind: "NOUN" as const,
						},
					},
				]
			: [],
	);
}

/**
 * Stores one Visitor-submitted German Scroll through the production mutation.
 * Plain strings become Segments whose kind follows their characters, so
 * `["Ich", " ", "gehe", "."]` is four Segments. Without `units`, each
 * ResolvableText Segment is its own routed unit.
 */
export async function submitText(
	t: TestConvexDb,
	sentences: readonly (readonly SegmentSpec[])[],
	options: {
		readonly submissionKey?: string;
		/** Each Sentence's units, by position. */
		readonly units?: readonly (readonly StoredUnit[])[];
	} = {},
): Promise<{
	scrollId: Id<"scrolls">;
	sentenceIds: Id<"sentences">[];
	segmentIds: Id<"segments">[][];
}> {
	const stored = sentences.map((segments) =>
		segments.map((segment) =>
			typeof segment === "string"
				? { kind: segmentKind(segment), text: segment }
				: segment,
		),
	);
	const sourceText = stored
		.map((segments) => segments.map(({ text }) => text).join(""))
		.join(" ");
	const { scrollId, sentenceIds } = await t.mutation(
		internal.persistence.persistSubmittedScroll,
		{
			submissionKey: options.submissionKey ?? sourceText,
			sourceText,
			sentences: stored.map((segments, position) => ({
				segmentedSentenceId: `${options.submissionKey ?? sourceText}:${position}`,
				position,
				paragraph: 0,
				language: "de" as const,
				stitchedText: segments.map(({ text }) => text).join(""),
				segments: segments.map((segment) => ({ ...segment })),
				units: [
					...(options.units?.[position] ?? routedWordUnits(segments)),
				],
			})),
		},
	);
	const segmentIds = await t.run((ctx) =>
		Promise.all(
			sentenceIds.map(async (sentenceId) =>
				(
					await ctx.db
						.query("segments")
						.withIndex("by_sentence_id_and_index", (q) =>
							q.eq("sentenceId", sentenceId),
						)
						.collect()
				).map(({ _id }) => _id),
			),
		),
	);
	return { scrollId, sentenceIds, segmentIds };
}
