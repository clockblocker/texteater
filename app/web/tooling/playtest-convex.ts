/**
 * Read-only Convex inspection + targeted playtest isolation helpers for
 * `bun run playtest`. Mirrors `resolution-inspector.ts` by invoking the
 * local `convex` CLI against the active local deployment.
 */

import { resolve } from "node:path";

const appDirectory = resolve(import.meta.dirname, "..");
const convexExecutable = resolve(
	import.meta.dirname,
	"../../../node_modules/.bin/convex",
);

export type ScrollSummary = {
	readonly scrollId: string;
	readonly title: string;
	readonly language: string;
	readonly submissionKey: string;
	readonly sentenceCount: number;
	readonly resolvableSegments: number;
	readonly attestedSegments: number;
	readonly isShelf: boolean;
	readonly hasFolios: boolean;
	readonly processedFolios: number;
	readonly totalFolios: number;
};

export type SegmentSnapshot = {
	readonly segmentId: string;
	readonly index: number;
	readonly kind: string;
	readonly text: string;
	readonly attested: boolean;
	readonly attestationId: string | null;
	readonly resolutionState: string | null;
};

export type SentenceSnapshot = {
	readonly sentenceId: string;
	readonly position: number;
	readonly paragraph: number;
	readonly heading: string | null;
	readonly language: string | null;
	readonly stitchedText: string;
	readonly segmentationFailed: boolean;
	readonly units: readonly {
		readonly segments: readonly number[];
		readonly route: unknown;
	}[];
	readonly segments: readonly SegmentSnapshot[];
};

export type ScrollInspection = {
	readonly scrollId: string;
	readonly title: string;
	readonly language: string;
	readonly submissionKey: string;
	readonly sentences: readonly SentenceSnapshot[];
};

export type StripResult = {
	readonly removed: number;
	readonly deletedReadings: number;
	readonly deletedLemmas: number;
};

const literal = (value: string | number) => JSON.stringify(value);

async function runConvexInlineQuery<T>(source: string): Promise<T> {
	const child = Bun.spawn(
		[
			convexExecutable,
			"run",
			"--inline-query",
			`return JSON.stringify(await (async () => { ${source} })());`,
			"--typecheck",
			"disable",
			"--codegen",
			"disable",
		],
		{
			cwd: appDirectory,
			env: { ...process.env, CONVEX_AGENT_MODE: "anonymous" },
			stdin: "ignore",
			stdout: "pipe",
			stderr: "pipe",
		},
	);
	const [exitCode, stdout, stderr] = await Promise.all([
		child.exited,
		new Response(child.stdout).text(),
		new Response(child.stderr).text(),
	]);
	if (exitCode !== 0) {
		throw new Error(
			`convex inline query failed (exit ${exitCode}):\n${stderr.trim() || stdout.trim()}`,
		);
	}
	return JSON.parse(JSON.parse(stdout) as string) as T;
}

async function runConvexFunction<T>(
	fnName: string,
	args: Record<string, unknown>,
): Promise<T> {
	const child = Bun.spawn(
		[
			convexExecutable,
			"run",
			fnName,
			JSON.stringify(args),
			"--typecheck",
			"disable",
			"--codegen",
			"disable",
		],
		{
			cwd: appDirectory,
			env: { ...process.env, CONVEX_AGENT_MODE: "anonymous" },
			stdin: "ignore",
			stdout: "pipe",
			stderr: "pipe",
		},
	);
	const [exitCode, stdout, stderr] = await Promise.all([
		child.exited,
		new Response(child.stdout).text(),
		new Response(child.stderr).text(),
	]);
	if (exitCode !== 0) {
		throw new Error(
			`convex run ${fnName} failed (exit ${exitCode}):\n${stderr.trim() || stdout.trim()}`,
		);
	}
	return JSON.parse(stdout) as T;
}

export function listScrolls(limit = 40): Promise<ScrollSummary[]> {
	const source = `
		const scrolls = (await ctx.db.query("scrolls").order("desc").take(200))
			.filter((scroll) => !scroll.origin)
			.slice(0, ${literal(limit)});
		const summaries = [];
		for (const scroll of scrolls) {
			const sentences = await ctx.db
				.query("sentences")
				.withIndex("by_scroll_id_and_position", (q) => q.eq("scrollId", scroll._id))
				.collect();
			const folios = await ctx.db
				.query("folios")
				.withIndex("by_scroll_id_and_start", (q) => q.eq("scrollId", scroll._id))
				.collect();
			let resolvableSegments = 0;
			let attestedSegments = 0;
			for (const sentence of sentences.slice(0, 60)) {
				const segs = await ctx.db
					.query("segments")
					.withIndex("by_sentence_id_and_index", (q) => q.eq("sentenceId", sentence._id))
					.collect();
				for (const seg of segs) {
					if (seg.kind !== "ResolvableText") continue;
					resolvableSegments += 1;
					if (seg.attestationMembership) attestedSegments += 1;
				}
			}
			const firstHeading = sentences.find((s) => s.heading?.trim())?.heading?.trim();
			const fallbackTitle = sentences[0]?.stitchedText?.slice(0, 64) ?? scroll.sourceText.slice(0, 64);
			summaries.push({
				scrollId: scroll._id,
				title: scroll.title ?? firstHeading ?? fallbackTitle,
				language: scroll.language ?? "de",
				submissionKey: scroll.submissionKey,
				sentenceCount: sentences.length,
				resolvableSegments,
				attestedSegments,
				isShelf: scroll.submissionKey.startsWith("shelf:"),
				hasFolios: folios.length > 0,
				processedFolios: folios.filter((f) => f.state === "Processed" || f.state === "Complete").length,
				totalFolios: folios.length,
			});
		}
		return summaries;
	`;
	return runConvexInlineQuery<ScrollSummary[]>(source);
}

export function inspectScroll(
	scrollId: string,
	sentenceLimit = 40,
): Promise<ScrollInspection> {
	const source = `
		const scrollId = ctx.db.normalizeId("scrolls", ${literal(scrollId)});
		if (!scrollId) throw new Error("Invalid scrollId: " + ${literal(scrollId)});
		const scroll = await ctx.db.get(scrollId);
		if (!scroll) throw new Error("Scroll not found: " + ${literal(scrollId)});
		const sentences = (await ctx.db
			.query("sentences")
			.withIndex("by_scroll_id_and_position", (q) => q.eq("scrollId", scroll._id))
			.collect())
			.sort((a, b) => a.position - b.position)
			.slice(0, ${literal(sentenceLimit)});
		const detailed = [];
		for (const sentence of sentences) {
			const segments = (await ctx.db
				.query("segments")
				.withIndex("by_sentence_id_and_index", (q) => q.eq("sentenceId", sentence._id))
				.collect())
				.sort((a, b) => a.index - b.index)
				.map((seg) => ({
					segmentId: seg._id,
					index: seg.index,
					kind: seg.kind,
					text: seg.text,
					attested: Boolean(seg.attestationMembership),
					attestationId: seg.attestationMembership?.attestationId ?? null,
					resolutionState: seg.resolutionState?.status ?? null,
				}));
			detailed.push({
				sentenceId: sentence._id,
				position: sentence.position,
				paragraph: sentence.paragraph,
				heading: sentence.heading ?? null,
				language: sentence.language ?? null,
				stitchedText: sentence.stitchedText,
				segmentationFailed: Boolean(sentence.segmentationFailed),
				units: (sentence.units ?? []).map((u) => ({
					segments: u.segments,
					route: u.route,
				})),
				segments,
			});
		}
		const firstHeading = detailed.find((s) => s.heading?.trim())?.heading?.trim();
		return {
			scrollId: scroll._id,
			title: scroll.title ?? firstHeading ?? detailed[0]?.stitchedText?.slice(0, 64) ?? scroll.sourceText.slice(0, 64),
			language: scroll.language ?? "de",
			submissionKey: scroll.submissionKey,
			sentences: detailed,
		};
	`;
	return runConvexInlineQuery<ScrollInspection>(source);
}

export async function findScrollByTitleOrKey(
	queryText: string,
): Promise<ScrollSummary> {
	const scrolls = await listScrolls(100);
	const needle = queryText.toLowerCase();
	const exact = scrolls.find(
		(s) =>
			s.scrollId === queryText ||
			s.submissionKey.toLowerCase() === needle ||
			s.title.toLowerCase() === needle,
	);
	if (exact) return exact;
	const partial = scrolls.filter(
		(s) =>
			s.title.toLowerCase().includes(needle) ||
			s.submissionKey.toLowerCase().includes(needle),
	);
	if (partial.length === 1 && partial[0]) return partial[0];
	if (partial.length > 1) {
		const options = partial
			.map((s) => `  - ${s.scrollId}  ${s.title} (${s.submissionKey})`)
			.join("\n");
		throw new Error(
			`Multiple scrolls match "${queryText}":\n${options}\nPass an exact scrollId.`,
		);
	}
	throw new Error(
		`No scroll found matching "${queryText}". Run \`bun run playtest scrolls\` to list available scrolls.`,
	);
}

export function stripScrollAnalysis(scrollId: string): Promise<StripResult> {
	return runConvexFunction<StripResult>("dataReset:stripScrollAnalysis", {
		scrollId,
	});
}

export function clearPlaytestVisitor(
	visitorId: string,
): Promise<{ readonly deleted: number }> {
	return runConvexFunction<{ readonly deleted: number }>(
		"dataReset:clearVisitorData",
		{ visitorId },
	);
}

export function findLatestRequestIdForSegment(
	sentenceId: string,
	segmentText: string,
	sinceMs: number,
): Promise<string | null> {
	const source = `
		const recent = await ctx.db.query("inspectionClicks").order("desc").take(25);
		const match = recent.find((row) =>
			row.startedAt >= ${literal(sinceMs - 2_000)} &&
			(row.sentenceId === ${literal(sentenceId)} || row.selectedSegment === ${literal(segmentText)})
		);
		return match?.requestId ?? null;
	`;
	return runConvexInlineQuery<string | null>(source);
}
