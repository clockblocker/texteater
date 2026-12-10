/**
 * Targeted offline `Correct` backfill for already-stored non-neutral Readings
 * (ADR 0047): judges missing pragmatics (`register`, `attitude`, `variety`) and
 * regenerates register-matched translations for every non-neutral Reading,
 * committing replacements through `backfillTranslations:applyCorrection`.
 *
 * Usage:
 *   bun --env-file=../../.env.local tooling/backfill-register-translations.ts [--dry-run] [--prod] [--deployment <name>] [--limit <n>]
 */
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { DumgenLive, JevTransport, LunaTransport, operations } from "dumgen";
import { translationText } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";

const appDirectory = resolve(import.meta.dirname, "..");
const convexExecutable = resolve(
	import.meta.dirname,
	"../../../node_modules/.bin/convex",
);

const { values } = parseArgs({
	args: Bun.argv.slice(2),
	options: {
		"dry-run": { type: "boolean", default: false },
		prod: { type: "boolean", default: false },
		deployment: { type: "string" },
		limit: { type: "string" },
		concurrency: { type: "string", default: "6" },
	},
	strict: true,
});

const dryRun = values["dry-run"];
const maxReadings = values.limit
	? Number(values.limit)
	: Number.POSITIVE_INFINITY;
const concurrency = Math.max(1, Number(values.concurrency) || 6);

const deploymentArgs = values.prod
	? ["--prod"]
	: values.deployment
		? ["--deployment", values.deployment]
		: [];

async function convexRun<T>(
	fn: string,
	args: Record<string, unknown>,
): Promise<T> {
	const child = Bun.spawn(
		[
			convexExecutable,
			"run",
			fn,
			JSON.stringify(args),
			...deploymentArgs,
			"--typecheck",
			"disable",
			"--codegen",
			"disable",
		],
		{
			cwd: appDirectory,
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
		throw new Error(`convex run ${fn} failed (${exitCode}): ${stderr}`);
	}
	return JSON.parse(stdout) as T;
}

const openAiKey = process.env.OPENAI_API_KEY;
const typeSafeKey = process.env.TYPESAFE_API_KEY;
if (!openAiKey || !typeSafeKey) {
	throw new Error("OPENAI_API_KEY and TYPESAFE_API_KEY are required.");
}

const liveLayer = DumgenLive({
	jev: JevTransport.typeSafe({ apiKey: typeSafeKey }),
	luna: LunaTransport.openAI({ apiKey: openAiKey, promptCaching: false }),
	jevRequestBudget: 2000,
	lunaRequestBudget: 2000,
});

type Candidate = {
	readonly readingId: string;
	readonly readingKey: string;
	readonly reading: {
		readonly lemma: {
			readonly language: "de" | "nl";
			readonly canonicalForm: string;
			readonly kind: string;
		};
		readonly emojiDescription?: string;
	};
	readonly encounter: {
		readonly sentence: {
			readonly segments: readonly { kind: string; text: string }[];
		};
		readonly target: { readonly memberSegmentIndices: readonly number[] };
	};
	readonly attestation: unknown;
	readonly translations: Readonly<
		Partial<
			Record<Dumrel.TranslationLanguage, readonly Dumrel.Translation[]>
		>
	>;
	readonly languages: readonly Dumrel.TranslationLanguage[];
	readonly definition?: string;
	readonly register?: string;
	readonly attitude?: string;
	readonly variety?: readonly string[];
};

type PageResult = {
	readonly candidates: readonly Candidate[];
	readonly isDone: boolean;
	readonly continueCursor: string;
};

const formatTranslations = (
	map: Readonly<
		Partial<
			Record<Dumrel.TranslationLanguage, readonly Dumrel.Translation[]>
		>
	>,
) =>
	Object.entries(map)
		.map(
			([lang, list]) =>
				`${lang}: ${(list ?? []).map(translationText).join(", ")}`,
		)
		.join(" | ");

let cursor: string | null = null;
let scanned = 0;
let pragmaticsBackfilled = 0;
let translationsCorrected = 0;
let skippedNeutral = 0;
let errors = 0;

const sameTranslationList = (
	left: readonly Dumrel.Translation[] | undefined,
	right: readonly Dumrel.Translation[],
): boolean =>
	left !== undefined &&
	left.length === right.length &&
	left.every(
		(item, index) =>
			translationText(item) === translationText(right[index] ?? []),
	);

type CandidateSentence = {
	readonly segments: readonly { kind: string; text: string }[];
	readonly target: readonly number[];
};

async function judgePragmatics(
	candidate: Candidate,
	language: "de" | "nl",
	sentence: CandidateSentence,
) {
	if (candidate.register !== undefined) {
		return {
			register: candidate.register,
			attitude: candidate.attitude,
			changes: [] as unknown[],
		};
	}
	const result = await Effect.runPromise(
		operations.knowledge
			.produce({
				language,
				reading: candidate.reading as never,
				attestation: candidate.attestation as never,
				sentence: sentence as never,
				origin: "TopUp",
				request: { register: null, attitude: null, variety: null },
			})
			.pipe(Effect.provide(liveLayer)),
	);
	let register: string | undefined;
	let attitude = candidate.attitude;
	const changes: unknown[] = [];
	for (const change of result.changes) {
		if (change.kind !== "Contribute") continue;
		if (change.aspect === "register") {
			register = change.value;
			changes.push(change);
		} else if (change.aspect === "attitude") {
			attitude = change.value;
			changes.push(change);
		} else if (
			change.aspect === "variety" &&
			candidate.variety === undefined
		) {
			changes.push(change);
		}
	}
	return { register, attitude, changes };
}

async function regenerateTranslations(
	candidate: Candidate,
	language: "de" | "nl",
	sentence: CandidateSentence,
) {
	const translationMask = Object.fromEntries(
		candidate.languages.map((lang) => [lang, null]),
	) as Record<Dumrel.TranslationLanguage, null>;
	const result = await Effect.runPromise(
		operations.knowledge
			.produce({
				language,
				reading: candidate.reading as never,
				attestation: candidate.attestation as never,
				sentence: sentence as never,
				origin: "TopUp",
				request: { translations: translationMask },
			})
			.pipe(Effect.provide(liveLayer)),
	);
	const after: Partial<
		Record<Dumrel.TranslationLanguage, readonly Dumrel.Translation[]>
	> = {};
	const changes: unknown[] = [];
	for (const change of result.changes) {
		if (change.kind !== "Contribute" || change.aspect !== "translations") {
			continue;
		}
		after[change.language] = change.value;
		if (
			!sameTranslationList(
				candidate.translations[change.language],
				change.value,
			)
		) {
			changes.push({
				kind: "Correct",
				aspect: "translations",
				language: change.language,
				value: change.value,
			});
		}
	}
	return { after, changes };
}

async function processCandidate(candidate: Candidate): Promise<void> {
	const language = candidate.reading.lemma.language;
	if (language !== "de" && language !== "nl") return;
	if (candidate.reading.lemma.kind === "PROPN") {
		skippedNeutral += 1;
		return;
	}

	const sentence: CandidateSentence = {
		segments: candidate.encounter.sentence.segments.map(
			({ kind, text }) => ({ kind, text }),
		),
		target: [...candidate.encounter.target.memberSegmentIndices],
	};

	const pragmatics = await judgePragmatics(candidate, language, sentence);
	const isMarked =
		(pragmatics.register !== undefined &&
			pragmatics.register !== "Neutral") ||
		pragmatics.attitude !== undefined;

	const regenerated = isMarked
		? await regenerateTranslations(candidate, language, sentence)
		: { after: {}, changes: [] as unknown[] };
	if (!isMarked) skippedNeutral += 1;

	const changesToCommit = [...pragmatics.changes, ...regenerated.changes];
	if (changesToCommit.length === 0) return;

	const label = `${candidate.reading.lemma.canonicalForm} ${candidate.reading.emojiDescription ?? ""} [${pragmatics.register ?? "?"}${pragmatics.attitude ? `/${pragmatics.attitude}` : ""}]`;
	if (regenerated.changes.length > 0) {
		console.log(
			`[CORRECT${dryRun ? " DRY-RUN" : ""}] ${label}\n  before: ${formatTranslations(candidate.translations)}\n  after:  ${formatTranslations(regenerated.after)}`,
		);
	} else {
		console.log(`[PRAGMATICS${dryRun ? " DRY-RUN" : ""}] ${label}`);
	}

	if (!dryRun) {
		const outcome = await convexRun<{ status: string; message?: string }>(
			"backfillTranslations:applyCorrection",
			{
				readingId: candidate.readingId,
				reading: candidate.reading,
				changes: changesToCommit,
			},
		);
		if (outcome.status !== "Committed") {
			errors += 1;
			console.error(
				`  REJECTED ${label}: ${outcome.message ?? "unknown reason"}`,
			);
			return;
		}
	}
	if (pragmatics.changes.length > 0) pragmaticsBackfilled += 1;
	if (regenerated.changes.length > 0) translationsCorrected += 1;
}

while (scanned < maxReadings) {
	const remaining = Number.isFinite(maxReadings)
		? Math.min(50, maxReadings - scanned)
		: 50;
	const page: PageResult = await convexRun<PageResult>(
		"backfillTranslations:listCandidates",
		{ cursor, limit: remaining },
	);
	const queue = [...page.candidates];
	const workers = Array.from(
		{ length: Math.min(concurrency, queue.length) },
		async () => {
			while (queue.length > 0) {
				const item = queue.shift();
				if (!item) break;
				scanned += 1;
				try {
					await processCandidate(item);
				} catch (error) {
					errors += 1;
					console.error(
						`ERROR ${item.reading.lemma.canonicalForm}:`,
						error instanceof Error ? error.message : error,
					);
				}
			}
		},
	);
	await Promise.all(workers);
	if (page.isDone) break;
	cursor = page.continueCursor;
}

console.log(
	`\nDone${dryRun ? " (dry-run)" : ""}: scanned=${scanned}, pragmaticsBackfilled=${pragmaticsBackfilled}, translationsCorrected=${translationsCorrected}, neutral=${skippedNeutral}, errors=${errors}`,
);
if (errors > 0) process.exit(1);
