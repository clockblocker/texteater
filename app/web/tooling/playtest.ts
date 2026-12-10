/**
 * Agent-first & human-friendly Playtest CLI for `@texteater/web`.
 *
 * Usage:
 *   bun run playtest scrolls [--limit 40] [--json]
 *   bun run playtest inspect <scrollId | title-substring> [--sentences 40] [--json]
 *   bun run playtest strip <scrollId | title-substring>
 *   bun run playtest click <scrollId | title-substring> [options]
 *   bun run playtest click --text "Die Banken sind geöffnet." [options]
 *   bun run playtest click --text-file path/to/text.txt [options]
 *
 * Click options:
 *   --words "Türhüter,Eintritt,Mann@1"   Word texts to click (optional @sentencePos)
 *   --segments "0:4,1:6"                 Explicit sentencePos:segmentIndex targets
 *   --sample <N>                         Sample N words spread across the scroll (default 5)
 *   --max-live <N>                       Safety cap on cold/unattested clicks (default 8)
 *   --cold                               Strip this scroll's analysis before playtesting
 *   --pronoun                            Test Cmd/Ctrl+click pronoun explainer instead of word click
 *   --select "0:0..4"                    Test drag-selection translation on sentencePos:fromIdx..toIdx
 *   --url <url>                          App URL (default http://localhost:5173)
 *   --timeout <ms>                       Per-word settle timeout in ms (default 45000)
 *   --headed                             Show the Chromium browser window
 *   --screenshots                        Save a PNG screenshot per clicked word in --out
 *   --out <dir>                          Artifact output directory (default /tmp/tf-playtest)
 *   --visitor <id>                       Use a specific visitor ID instead of a throwaway UUID
 *   --keep-visitor                       Keep throwaway visitor data instead of cleaning it up
 *   --json                               Print JSON report to stdout
 */

import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Page } from "playwright";
import {
	openScrollInBrowser,
	probePronounExplainer,
	probeSelectionTranslation,
	probeWordClick,
	startPlaytestBrowser,
	submitTextInBrowser,
	type WordPlaytestResult,
} from "./playtest-browser";
import {
	clearPlaytestVisitor,
	findLatestRequestIdForSegment,
	findScrollByTitleOrKey,
	inspectScroll,
	listScrolls,
	type ScrollInspection,
	type SegmentSnapshot,
	type SentenceSnapshot,
	stripScrollAnalysis,
} from "./playtest-convex";

const DEFAULT_APP_URL = "http://localhost:5173";
const DEFAULT_OUT_DIR = "/tmp/tf-playtest";
const CARD_CHROME_LINES = new Set(["OPEN", "LIFT", "Margin note"]);

type TargetSegment = {
	readonly sentence: SentenceSnapshot;
	readonly segment: SegmentSnapshot;
};

type ParsedArgs = {
	readonly command: string | undefined;
	readonly positional: readonly string[];
	readonly values: ReadonlyMap<string, string>;
	readonly flags: ReadonlySet<string>;
};

const VALUE_FLAGS = new Set([
	"--limit",
	"--sentences",
	"--text",
	"--text-file",
	"--words",
	"--segments",
	"--sample",
	"--max-live",
	"--select",
	"--url",
	"--timeout",
	"--out",
	"--visitor",
]);

function parseArgs(argv: readonly string[]): ParsedArgs {
	const positional: string[] = [];
	const values = new Map<string, string>();
	const flags = new Set<string>();
	for (let i = 0; i < argv.length; i += 1) {
		const arg = argv[i];
		if (!arg) continue;
		if (VALUE_FLAGS.has(arg)) {
			const next = argv[i + 1];
			if (next === undefined) {
				throw new Error(`Missing value for ${arg}`);
			}
			values.set(arg, next);
			i += 1;
		} else if (arg.startsWith("--")) {
			flags.add(arg);
		} else {
			positional.push(arg);
		}
	}
	return {
		command: positional[0],
		positional: positional.slice(1),
		values,
		flags,
	};
}

function parseIntOpt(
	value: string | undefined,
	fallback: number,
	min = 1,
): number {
	if (value === undefined) return fallback;
	const parsed = Number(value);
	if (!Number.isSafeInteger(parsed) || parsed < min) {
		throw new Error(`Expected integer >= ${min}, got "${value}"`);
	}
	return parsed;
}

function usage(): never {
	console.error(`Usage:
  bun run playtest scrolls [--limit 40] [--json]
  bun run playtest inspect <scrollId | title-substring> [--sentences 40] [--json]
  bun run playtest strip <scrollId | title-substring>
  bun run playtest click <scrollId | title-substring | --text "..." | --text-file path> [options]

Click options:
  --words "Türhüter,Eintritt,Mann@1"   Word texts (optional @sentencePos)
  --segments "0:4,1:6"                 Explicit sentencePos:segmentIndex targets
  --sample <N>                         Sample N words across the scroll (default 5)
  --max-live <N>                       Safety cap on unattested/live clicks (default 8)
  --cold                               Strip this scroll's analysis before clicking
  --pronoun                            Cmd/Ctrl+click targets for pronoun explainer
  --select "0:0..4"                    Test selection translation on sentencePos:from..to
  --url <url>                          App URL (default ${DEFAULT_APP_URL})
  --timeout <ms>                       Per-word settle timeout (default 45000)
  --headed                             Watch Chromium live
  --screenshots                        Save one PNG per clicked word
  --out <dir>                          Report dir (default ${DEFAULT_OUT_DIR})
  --visitor <id>                       Explicit visitor ID (default throwaway UUID)
  --keep-visitor                       Skip cleanup of throwaway playtest visitor
  --json                               Emit JSON to stdout`);
	process.exit(1);
}

function splitSpecs(raw: string): string[] {
	return raw
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
}

function parseSegmentSpecs(
	inspection: ScrollInspection,
	segmentsRaw: string,
): TargetSegment[] {
	return splitSpecs(segmentsRaw).map((spec) => {
		const [posRaw, idxRaw] = spec.split(":");
		const pos = Number(posRaw);
		const idx = Number(idxRaw);
		const sentence = inspection.sentences.find((s) => s.position === pos);
		const segment = sentence?.segments.find(
			(seg) => seg.index === idx && seg.kind === "ResolvableText",
		);
		if (!sentence || !segment) {
			throw new Error(
				`Segment "${spec}" not found as ResolvableText in scroll ${inspection.scrollId}`,
			);
		}
		return { sentence, segment };
	});
}

function findWordTarget(
	inspection: ScrollInspection,
	spec: string,
): TargetSegment {
	const atIdx = spec.lastIndexOf("@");
	const word = atIdx > 0 ? spec.slice(0, atIdx) : spec;
	const posFilter = atIdx > 0 ? Number(spec.slice(atIdx + 1)) : null;
	for (const sentence of inspection.sentences) {
		if (posFilter !== null && sentence.position !== posFilter) continue;
		const segment = sentence.segments.find(
			(seg) => seg.kind === "ResolvableText" && seg.text === word,
		);
		if (segment) return { sentence, segment };
	}
	throw new Error(
		`Word "${spec}" not found in scroll "${inspection.title}" (${inspection.scrollId}). Run \`bun run playtest inspect ${inspection.scrollId}\` to see exact tokens.`,
	);
}

function sampleScrollTargets(
	inspection: ScrollInspection,
	sampleCount: number,
): TargetSegment[] {
	const all: TargetSegment[] = inspection.sentences.flatMap((sentence) =>
		sentence.segments
			.filter((segment) => segment.kind === "ResolvableText")
			.map((segment) => ({ sentence, segment })),
	);
	if (all.length === 0) {
		throw new Error(
			`Scroll "${inspection.title}" has no ResolvableText segments yet (if it is a book with unprocessed folios, open a folio first).`,
		);
	}
	const count = Math.min(sampleCount, all.length);
	const step = Math.max(1, Math.floor(all.length / count));
	const chosen: TargetSegment[] = [];
	const usedKeys = new Set<string>();
	const usedWords = new Set<string>();
	const pushIfNew = (item: TargetSegment, dedupeWord: boolean) => {
		const key = `${item.sentence.position}:${item.segment.index}`;
		const lowered = item.segment.text.toLowerCase();
		if (usedKeys.has(key)) return;
		if (dedupeWord && usedWords.has(lowered)) return;
		usedKeys.add(key);
		usedWords.add(lowered);
		chosen.push(item);
	};
	for (let i = 0; i < all.length && chosen.length < count; i += step) {
		const pick = all[i];
		if (pick) pushIfNew(pick, true);
	}
	for (const candidate of all) {
		if (chosen.length >= count) break;
		pushIfNew(candidate, false);
	}
	return chosen;
}

function dedupeTargets(items: readonly TargetSegment[]): TargetSegment[] {
	const seen = new Set<string>();
	const unique: TargetSegment[] = [];
	for (const item of items) {
		const key = `${item.sentence.position}:${item.segment.index}`;
		if (seen.has(key)) continue;
		seen.add(key);
		unique.push(item);
	}
	return unique;
}

function resolveTargets(
	inspection: ScrollInspection,
	options: {
		readonly wordsRaw?: string;
		readonly segmentsRaw?: string;
		readonly sampleCount: number;
	},
): TargetSegment[] {
	const explicit: TargetSegment[] = [
		...(options.segmentsRaw
			? parseSegmentSpecs(inspection, options.segmentsRaw)
			: []),
		...(options.wordsRaw
			? splitSpecs(options.wordsRaw).map((spec) =>
					findWordTarget(inspection, spec),
				)
			: []),
	];
	if (explicit.length > 0) return dedupeTargets(explicit);
	return sampleScrollTargets(inspection, options.sampleCount);
}

function summarizeCardLine(text: string): string {
	return text
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => line.length > 0 && !CARD_CHROME_LINES.has(line))
		.join(" | ");
}

function formatWordReport(result: WordPlaytestResult, index: number): string {
	const coldTag = result.wasAttestedBefore ? "warm" : "cold";
	const previewText =
		result.hoverPreview.segments.length > 0
			? `${result.hoverPreview.segments.join(" ")}${result.hoverPreview.discontinuous ? " (discontinuous)" : ""}`
			: "(none)";
	const lines = [
		`### ${index + 1}. "${result.word}" [${coldTag}] — sentence #${result.sentencePosition}, seg #${result.segmentIndex}`,
		`- Sentence: ${result.sentenceText}`,
		`- Hover group: ${previewText}`,
		`- Result: **${result.state}** (first card: ${result.timeToCardMs ?? "n/a"}ms, settled: ${result.elapsedMs}ms)`,
	];
	if (result.requestId) {
		lines.push(
			`- Trace: \`bun run resolution_inspector request ${result.requestId}\``,
		);
	}
	if (result.deck.length === 0) {
		lines.push("- Deck: (no cards dealt)");
	} else {
		lines.push(
			`- Deck (${result.deck.length}): ${result.deck.map((c) => c.kind).join(" -> ")}`,
		);
		for (const card of result.deck) {
			const header = card.heading
				? `${card.kind} (${card.heading})`
				: card.kind;
			lines.push(`  - **${header}**: ${summarizeCardLine(card.text)}`);
		}
	}
	if (result.screenshotPath) {
		lines.push(`- Screenshot: ${result.screenshotPath}`);
	}
	if (result.consoleErrors.length > 0 || result.pageErrors.length > 0) {
		lines.push(
			`- Errors: ${[...result.consoleErrors, ...result.pageErrors].join(" ; ")}`,
		);
	}
	return lines.join("\n");
}

async function handleScrolls(parsed: ParsedArgs): Promise<void> {
	const limit = parseIntOpt(parsed.values.get("--limit"), 40, 1);
	const scrolls = await listScrolls(limit);
	if (parsed.flags.has("--json")) {
		console.log(JSON.stringify(scrolls, null, 2));
		return;
	}
	if (scrolls.length === 0) {
		console.log("No scrolls found in local Convex.");
		return;
	}
	for (const s of scrolls) {
		const tag = s.isShelf ? "[shelf]" : "[user] ";
		const folioInfo = s.hasFolios
			? ` folios=${s.processedFolios}/${s.totalFolios}`
			: "";
		console.log(
			`${tag} ${s.scrollId}  (${s.language})  "${s.title}"  sentences=${s.sentenceCount}  attested=${s.attestedSegments}/${s.resolvableSegments}${folioInfo}`,
		);
	}
}

async function handleInspect(parsed: ParsedArgs): Promise<void> {
	const query = parsed.positional[0];
	if (!query) usage();
	const sentenceLimit = parseIntOpt(parsed.values.get("--sentences"), 40, 1);
	const match = await findScrollByTitleOrKey(query);
	const inspection = await inspectScroll(match.scrollId, sentenceLimit);
	if (parsed.flags.has("--json")) {
		console.log(JSON.stringify(inspection, null, 2));
		return;
	}
	console.log(
		`Scroll: "${inspection.title}" (${inspection.scrollId}, ${inspection.language}, ${inspection.sentences.length} sentences)`,
	);
	for (const s of inspection.sentences) {
		const words = s.segments
			.filter((seg) => seg.kind === "ResolvableText")
			.map((seg) => `${seg.index}:${seg.text}${seg.attested ? "*" : ""}`)
			.join("  ");
		console.log(`\n[${s.position}] ${s.stitchedText}`);
		console.log(`    ${words || "(no resolvable segments)"}`);
		const unitText = s.units
			.filter((u) => u.segments.length > 1)
			.map((u) => {
				const labels = u.segments
					.map(
						(idx) =>
							s.segments.find((seg) => seg.index === idx)?.text ??
							`#${idx}`,
					)
					.join(" + ");
				return `[${u.segments.join(",")}] ${labels}`;
			})
			.join("  |  ");
		if (unitText) console.log(`    multi-word units: ${unitText}`);
	}
	console.log("\n(* = already attested in local Convex)");
}

async function handleStrip(parsed: ParsedArgs): Promise<void> {
	const query = parsed.positional[0];
	if (!query) usage();
	const match = await findScrollByTitleOrKey(query);
	const result = await stripScrollAnalysis(match.scrollId);
	console.log(
		`Stripped scroll "${match.title}" (${match.scrollId}): removed=${result.removed}, deletedReadings=${result.deletedReadings}, deletedLemmas=${result.deletedLemmas}`,
	);
}

async function openTargetScroll(options: {
	readonly page: Page;
	readonly appUrl: string;
	readonly submittedText?: string;
	readonly scrollQuery?: string;
	readonly wantCold: boolean;
}): Promise<string> {
	if (options.submittedText) {
		const submitted = await submitTextInBrowser(
			options.page,
			options.appUrl,
			options.submittedText,
		);
		return submitted.scrollId;
	}
	const match = await findScrollByTitleOrKey(options.scrollQuery as string);
	if (options.wantCold) {
		await stripScrollAnalysis(match.scrollId);
	}
	await openScrollInBrowser(options.page, options.appUrl, match.scrollId);
	return match.scrollId;
}

async function runSelectionProbe(
	page: Page,
	inspection: ScrollInspection,
	selectSpec: string,
	timeoutMs: number,
): Promise<void> {
	const match = selectSpec.match(/^(\d+):(\d+)\.\.(\d+)$/);
	if (!match) {
		throw new Error(
			`Invalid --select "${selectSpec}". Expected "sentencePos:fromSegIdx..toSegIdx" (e.g. "0:0..4").`,
		);
	}
	const pos = Number(match[1]);
	const sentence = inspection.sentences.find((s) => s.position === pos);
	if (!sentence) {
		throw new Error(`Sentence #${pos} not found in ${inspection.scrollId}`);
	}
	const probe = await probeSelectionTranslation({
		page,
		sentence,
		fromSegmentIndex: Number(match[2]),
		toSegmentIndex: Number(match[3]),
		timeoutMs,
	});
	console.log(JSON.stringify(probe, null, 2));
}

async function runWordClicks(options: {
	readonly page: Page;
	readonly targets: readonly TargetSegment[];
	readonly maxLive: number;
	readonly timeoutMs: number;
	readonly wantScreenshots: boolean;
	readonly outDir: string;
	readonly runStamp: string;
}): Promise<{
	readonly results: readonly WordPlaytestResult[];
	readonly coldCount: number;
}> {
	const coldCount = options.targets.filter((t) => !t.segment.attested).length;
	if (coldCount > options.maxLive) {
		throw new Error(
			`Refusing to run ${coldCount} cold/live LLM clicks (cap is --max-live ${options.maxLive}). Pass a higher --max-live or fewer targets.`,
		);
	}
	const results: WordPlaytestResult[] = [];
	for (let i = 0; i < options.targets.length; i += 1) {
		const target = options.targets[i];
		if (!target) continue;
		const clickStartedAt = Date.now();
		const screenshotPath = options.wantScreenshots
			? join(
					options.outDir,
					`${options.runStamp}-${i + 1}-${target.segment.text.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`,
				)
			: null;
		const raw = await probeWordClick({
			page: options.page,
			sentence: target.sentence,
			segment: target.segment,
			timeoutMs: options.timeoutMs,
			screenshotPath,
		});
		const requestId =
			raw.requestId ??
			(await findLatestRequestIdForSegment(
				target.sentence.sentenceId,
				target.segment.text,
				clickStartedAt,
			).catch(() => null));
		results.push({ ...raw, requestId });
	}
	return { results, coldCount };
}

async function handleClick(parsed: ParsedArgs): Promise<void> {
	const appUrl = parsed.values.get("--url") ?? DEFAULT_APP_URL;
	const outDir = resolve(parsed.values.get("--out") ?? DEFAULT_OUT_DIR);
	const timeoutMs = parseIntOpt(parsed.values.get("--timeout"), 45_000, 1000);
	const sampleCount = parseIntOpt(parsed.values.get("--sample"), 5, 1);
	const maxLive = parseIntOpt(parsed.values.get("--max-live"), 8, 0);
	const wantCold = parsed.flags.has("--cold");
	const explicitVisitor = parsed.values.get("--visitor");
	const visitorId = explicitVisitor ?? `playtest:${randomUUID()}`;
	const shouldCleanupVisitor =
		!explicitVisitor && !parsed.flags.has("--keep-visitor");

	const textInline = parsed.values.get("--text");
	const textFile = parsed.values.get("--text-file");
	const submittedText =
		textInline ?? (textFile ? readFileSync(textFile, "utf8") : undefined);
	const scrollQuery = parsed.positional[0];
	if (!submittedText && !scrollQuery) usage();

	mkdirSync(outDir, { recursive: true });
	const runStamp = new Date().toISOString().replace(/[:.]/g, "-");
	const session = await startPlaytestBrowser({
		appUrl,
		visitorId,
		headed: parsed.flags.has("--headed"),
	});

	try {
		const scrollId = await openTargetScroll({
			page: session.page,
			appUrl,
			submittedText,
			scrollQuery,
			wantCold,
		});
		const inspection = await inspectScroll(scrollId, 100);
		const selectSpec = parsed.values.get("--select");
		if (selectSpec) {
			await runSelectionProbe(
				session.page,
				inspection,
				selectSpec,
				timeoutMs,
			);
			return;
		}
		const targets = resolveTargets(inspection, {
			wordsRaw: parsed.values.get("--words"),
			segmentsRaw: parsed.values.get("--segments"),
			sampleCount,
		});
		if (parsed.flags.has("--pronoun")) {
			const results = [];
			for (const target of targets) {
				results.push(
					await probePronounExplainer({
						page: session.page,
						sentence: target.sentence,
						segment: target.segment,
						timeoutMs,
					}),
				);
			}
			console.log(JSON.stringify(results, null, 2));
			return;
		}

		const { results, coldCount } = await runWordClicks({
			page: session.page,
			targets,
			maxLive,
			timeoutMs,
			wantScreenshots: parsed.flags.has("--screenshots"),
			outDir,
			runStamp,
		});
		const report = {
			timestamp: new Date().toISOString(),
			appUrl,
			visitorId,
			scrollId: inspection.scrollId,
			title: inspection.title,
			language: inspection.language,
			coldReset: wantCold,
			results,
		};
		const reportPath = join(outDir, `playtest-${runStamp}.json`);
		writeFileSync(reportPath, JSON.stringify(report, null, 2));

		if (parsed.flags.has("--json")) {
			console.log(JSON.stringify({ ...report, reportPath }, null, 2));
			return;
		}
		console.log(
			`# Playtest: "${inspection.title}" (${inspection.scrollId}, ${inspection.language})`,
		);
		console.log(
			`Targets: ${results.length} (${coldCount} cold, ${results.length - coldCount} warm) | Report: ${reportPath}\n`,
		);
		for (let i = 0; i < results.length; i += 1) {
			const r = results[i];
			if (r) console.log(`${formatWordReport(r, i)}\n`);
		}
	} finally {
		await session.close();
		if (shouldCleanupVisitor) {
			await clearPlaytestVisitor(visitorId).catch(() => {});
		}
	}
}

if (import.meta.main) {
	const parsed = parseArgs(process.argv.slice(2));
	if (parsed.flags.has("--help") || !parsed.command) usage();
	if (parsed.command === "scrolls") await handleScrolls(parsed);
	else if (parsed.command === "inspect") await handleInspect(parsed);
	else if (parsed.command === "strip") await handleStrip(parsed);
	else if (parsed.command === "click") await handleClick(parsed);
	else usage();
}
