/**
 * Agent-first & human-friendly Motion Workbench CLI for `@texteater/web`.
 *
 * Usage:
 *   bun run motion_workbench list
 *   bun run motion_workbench inspect <scene|all> [--theme dark|light] [--dir ltr|rtl] [--reduced-motion] [--both-motion] [--out <dir>] [--url <url>] [--json] [--no-fail]
 *   bun run motion_workbench probe <url> --selector <css> [--click <css>] [--watch <css1,css2>] [--anchor <css>] [--duration 1200] [--frames 8] [--out <dir>]
 *   bun run motion_workbench dev [scene]
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { type Browser, chromium } from "playwright";
import type { MotionSceneMeta } from "../src/devtools/motion-workbench/types";
import {
	analyzeMotionTrace,
	type MotionAuditResult,
	type MotionFrame,
} from "./motion-analyzer";
import { type KeyframeShot, renderFilmstripPng } from "./motion-filmstrip";
import {
	findFreePort,
	installTelemetrySampler,
	startViteServer,
} from "./motion-sampler";

const APP_DIR = resolve(import.meta.dirname, "..");
const DEFAULT_OUT_DIR = "/tmp/tf-motion-workbench";

type VariantOptions = {
	readonly theme: "dark" | "light";
	readonly dir: "ltr" | "rtl";
	readonly reducedMotion: boolean;
};

type SceneRunOutput = {
	readonly sceneId: string;
	readonly sceneTitle: string;
	readonly variant: VariantOptions;
	readonly filmstripPath: string;
	readonly reportPath: string;
	readonly audit: MotionAuditResult;
};

type CliOptions = {
	readonly command: string;
	readonly target: string | undefined;
	readonly theme: "dark" | "light";
	readonly dir: "ltr" | "rtl";
	readonly reducedMotion: boolean;
	readonly bothMotion: boolean;
	readonly outDir: string;
	readonly url: string | undefined;
	readonly json: boolean;
	readonly noFail: boolean;
	readonly selector: string | undefined;
	readonly click: string | undefined;
	readonly watch: readonly string[];
	readonly anchor: readonly string[];
	readonly durationMs: number;
	readonly frameCount: number;
};

function splitCsv(value: string): string[] {
	return value
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
}

function parsePositiveInt(
	value: string | undefined,
	fallback: number,
	min = 1,
	max = Number.POSITIVE_INFINITY,
): number {
	const parsed = Number(value);
	if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
		return fallback;
	}
	return Math.round(parsed);
}

function parseArgs(argv: readonly string[]): CliOptions {
	const positional: string[] = [];
	const values = new Map<string, string>();
	const flags = new Set<string>();
	const valueFlags = new Set([
		"--theme",
		"--dir",
		"--out",
		"--url",
		"--selector",
		"--click",
		"--watch",
		"--anchor",
		"--duration",
		"--frames",
	]);

	for (let i = 0; i < argv.length; i += 1) {
		const arg = argv[i];
		if (!arg) continue;
		if (valueFlags.has(arg)) {
			const next = argv[i + 1];
			if (next !== undefined) {
				values.set(arg, next);
				i += 1;
			}
		} else if (arg.startsWith("--")) {
			flags.add(arg);
		} else {
			positional.push(arg);
		}
	}

	const rawTheme = values.get("--theme");
	const rawDir = values.get("--dir");
	const rawOut = values.get("--out");
	const rawUrl = values.get("--url");

	return {
		command: positional[0] ?? "help",
		target: positional[1],
		theme: rawTheme === "light" ? "light" : "dark",
		dir: rawDir === "rtl" ? "rtl" : "ltr",
		reducedMotion: flags.has("--reduced-motion"),
		bothMotion: flags.has("--both-motion"),
		outDir: rawOut ? resolve(rawOut) : DEFAULT_OUT_DIR,
		url: rawUrl?.replace(/\/+$/, ""),
		json: flags.has("--json"),
		noFail: flags.has("--no-fail"),
		selector: values.get("--selector"),
		click: values.get("--click"),
		watch: splitCsv(values.get("--watch") ?? ""),
		anchor: splitCsv(values.get("--anchor") ?? ""),
		durationMs: parsePositiveInt(values.get("--duration"), 1200, 1),
		frameCount: parsePositiveInt(values.get("--frames"), 8, 2, 24),
	};
}

async function runSceneVariant(
	browser: Browser,
	baseUrl: string,
	scene: MotionSceneMeta,
	variant: VariantOptions,
	outDir: string,
): Promise<SceneRunOutput> {
	const context = await browser.newContext({
		viewport: scene.viewport,
		deviceScaleFactor: 2,
		colorScheme: variant.theme,
		reducedMotion: variant.reducedMotion ? "reduce" : "no-preference",
	});
	const page = await context.newPage();
	try {
		const url = `${baseUrl}/__motion/${scene.id}?chrome=bare&theme=${variant.theme}&dir=${variant.dir}`;
		await page.goto(url, { waitUntil: "networkidle" });
		await page.waitForFunction(() => Boolean(window.__MOTION_WORKBENCH__));
		await page.waitForSelector(scene.stageSelector);

		const allSelectors = [
			...new Set([
				...scene.watchSelectors,
				...(scene.anchorSelectors ?? []),
			]),
		];
		const firstStep = scene.steps[0];
		if (!firstStep) {
			throw new Error(`Scene "${scene.id}" has no steps.`);
		}

		await installTelemetrySampler(page, allSelectors, firstStep.id);

		const stageLocator = page.locator(scene.stageSelector);
		const shots: KeyframeShot[] = [];

		for (
			let stepIndex = 0;
			stepIndex < scene.steps.length;
			stepIndex += 1
		) {
			const step = scene.steps[stepIndex];
			if (!step) continue;
			const stepStartMs = await page.evaluate((nextStepId) => {
				const win = window as unknown as {
					__MW_SAMPLER__?: {
						setStep: (s: string) => void;
						getNow: () => number;
					};
				};
				win.__MW_SAMPLER__?.setStep(nextStepId);
				window.__MOTION_WORKBENCH__?.setStep(nextStepId);
				return win.__MW_SAMPLER__?.getNow() ?? 0;
			}, step.id);

			const sortedOffsets = [...step.captureMs].sort((a, b) => a - b);
			let elapsed = 0;
			for (const targetOffset of sortedOffsets) {
				const delta = Math.max(0, targetOffset - elapsed);
				if (delta > 0) await Bun.sleep(delta);
				const nowMs = await page.evaluate(() => {
					const win = window as unknown as {
						__MW_SAMPLER__?: { getNow: () => number };
					};
					return win.__MW_SAMPLER__?.getNow() ?? 0;
				});
				const png = await stageLocator.screenshot({ type: "png" });
				shots.push({
					index: shots.length,
					stepId: step.id,
					stepLabel: step.label,
					stepOffsetMs: Math.max(0, nowMs - stepStartMs),
					absoluteMs: nowMs,
					dataUrl: `data:image/png;base64,${png.toString("base64")}`,
				});
				elapsed = Math.max(elapsed, nowMs - stepStartMs);
			}
			const remaining = Math.max(0, step.settleMs - elapsed);
			if (remaining > 0) await Bun.sleep(remaining);
		}

		const frames = await page.evaluate(() => {
			const win = window as unknown as {
				__MW_SAMPLER__?: { stop: () => MotionFrame[] };
			};
			return win.__MW_SAMPLER__?.stop() ?? [];
		});

		const audit = analyzeMotionTrace(frames, {
			watchSelectors: scene.watchSelectors,
			anchorSelectors: scene.anchorSelectors,
			allowPopSelectors: scene.allowPopSelectors,
			ignoreJitterSelectors: scene.ignoreJitterSelectors,
			reducedMotion: variant.reducedMotion,
		});

		mkdirSync(outDir, { recursive: true });
		const motionTag = variant.reducedMotion ? "reduced" : "normal";
		const stem = `${scene.id}-${variant.theme}-${variant.dir}-${motionTag}`;
		const filmstripPath = resolve(outDir, `${stem}-filmstrip.png`);
		const reportPath = resolve(outDir, `${stem}-report.json`);

		const filmstrip = await renderFilmstripPng(browser, {
			title: `${scene.title} (${scene.id})`,
			subtitle: `${variant.theme} · ${variant.dir.toUpperCase()} · motion:${motionTag} · ${audit.frameCount} rAF samples over ${Math.round(audit.durationMs)}ms · anchor shift ${audit.maxAnchorShiftPx}px · sibling jitter ${audit.maxSiblingJitterPx}px`,
			theme: variant.theme,
			shots,
			audit,
		});
		writeFileSync(filmstripPath, filmstrip);
		writeFileSync(
			reportPath,
			JSON.stringify({ scene, variant, audit, frames }, null, 2),
		);

		return {
			sceneId: scene.id,
			sceneTitle: scene.title,
			variant,
			filmstripPath,
			reportPath,
			audit,
		};
	} finally {
		await context.close();
	}
}

async function fetchSceneMetas(
	browser: Browser,
	baseUrl: string,
): Promise<readonly MotionSceneMeta[]> {
	const page = await browser.newPage();
	try {
		await page.goto(`${baseUrl}/__motion?chrome=bare`, {
			waitUntil: "networkidle",
		});
		await page.waitForFunction(() => Boolean(window.__MOTION_WORKBENCH__));
		return await page.evaluate(
			() => window.__MOTION_WORKBENCH__?.scenes ?? [],
		);
	} finally {
		await page.close();
	}
}

async function runProbe(browser: Browser, options: CliOptions): Promise<void> {
	const targetUrl = options.target;
	if (!targetUrl || !options.selector) {
		throw new Error(
			"probe requires <url> and --selector <css> (optional: --click <css>, --watch <css1,css2>, --anchor <css>, --duration <ms>, --frames <n>).",
		);
	}
	const context = await browser.newContext({
		viewport: { width: 1280, height: 800 },
		deviceScaleFactor: 2,
		colorScheme: options.theme,
		reducedMotion: options.reducedMotion ? "reduce" : "no-preference",
	});
	const page = await context.newPage();
	try {
		await page.goto(targetUrl, { waitUntil: "networkidle" });
		await page.waitForSelector(options.selector);

		const watchSelectors =
			options.watch.length > 0
				? options.watch
				: await page.evaluate((rootSel) => {
						const root = document.querySelector(rootSel);
						if (!root) return [rootSel];
						const slots = new Set<string>([rootSel]);
						for (const node of root.querySelectorAll(
							"[data-slot]",
						)) {
							const slot = node.getAttribute("data-slot");
							if (slot) slots.add(`[data-slot="${slot}"]`);
						}
						return [...slots];
					}, options.selector);

		const allSelectors = [
			...new Set([...watchSelectors, ...options.anchor]),
		];
		await installTelemetrySampler(page, allSelectors, "probe");

		const targetLocator = page.locator(options.selector).first();
		const shots: KeyframeShot[] = [];
		const initialPng = await targetLocator.screenshot({ type: "png" });
		shots.push({
			index: 0,
			stepId: "probe",
			stepLabel: "Before",
			stepOffsetMs: 0,
			absoluteMs: 0,
			dataUrl: `data:image/png;base64,${initialPng.toString("base64")}`,
		});

		if (options.click) {
			await page.locator(options.click).first().click();
		}

		const interval = Math.max(
			30,
			Math.round(
				options.durationMs / Math.max(1, options.frameCount - 1),
			),
		);
		for (let i = 1; i < options.frameCount; i += 1) {
			await Bun.sleep(interval);
			const nowMs = await page.evaluate(() => {
				const win = window as unknown as {
					__MW_SAMPLER__?: { getNow: () => number };
				};
				return win.__MW_SAMPLER__?.getNow() ?? 0;
			});
			const png = await targetLocator.screenshot({ type: "png" });
			shots.push({
				index: i,
				stepId: "probe",
				stepLabel: options.click ? "After click" : "Observe",
				stepOffsetMs: nowMs,
				absoluteMs: nowMs,
				dataUrl: `data:image/png;base64,${png.toString("base64")}`,
			});
		}

		const frames = await page.evaluate(() => {
			const win = window as unknown as {
				__MW_SAMPLER__?: { stop: () => MotionFrame[] };
			};
			return win.__MW_SAMPLER__?.stop() ?? [];
		});

		const audit = analyzeMotionTrace(frames, {
			watchSelectors,
			anchorSelectors: options.anchor,
			reducedMotion: options.reducedMotion,
		});

		mkdirSync(options.outDir, { recursive: true });
		const filmstripPath = resolve(options.outDir, "probe-filmstrip.png");
		const reportPath = resolve(options.outDir, "probe-report.json");
		const filmstrip = await renderFilmstripPng(browser, {
			title: `Live Probe — ${options.selector}`,
			subtitle: `${targetUrl} · ${audit.frameCount} rAF samples · anchor shift ${audit.maxAnchorShiftPx}px · sibling jitter ${audit.maxSiblingJitterPx}px`,
			theme: options.theme,
			shots,
			audit,
		});
		writeFileSync(filmstripPath, filmstrip);
		writeFileSync(
			reportPath,
			JSON.stringify({ targetUrl, audit, frames }, null, 2),
		);

		printSummary([
			{
				sceneId: "probe",
				sceneTitle: `Probe (${options.selector})`,
				variant: {
					theme: options.theme,
					dir: options.dir,
					reducedMotion: options.reducedMotion,
				},
				filmstripPath,
				reportPath,
				audit,
			},
		]);
		if (!options.noFail && audit.errors > 0) process.exitCode = 1;
	} finally {
		await context.close();
	}
}

function printSummary(results: readonly SceneRunOutput[]): void {
	for (const run of results) {
		const motionLabel = run.variant.reducedMotion ? "reduced" : "normal";
		const status =
			run.audit.errors > 0
				? `FAIL (${run.audit.errors} errors, ${run.audit.warnings} warnings)`
				: run.audit.warnings > 0
					? `WARN (${run.audit.warnings} warnings)`
					: "PASS (0 glitches)";
		console.log(
			`\n[${status}] ${run.sceneId} (${run.variant.theme}, ${run.variant.dir}, motion:${motionLabel})`,
		);
		console.log(
			`  rAF frames: ${run.audit.frameCount} (${Math.round(run.audit.durationMs)}ms) · max anchor shift: ${run.audit.maxAnchorShiftPx}px · max sibling jitter: ${run.audit.maxSiblingJitterPx}px`,
		);
		console.log(`  filmstrip: ${run.filmstripPath}`);
		console.log(`  report:    ${run.reportPath}`);
		for (const glitch of run.audit.glitches) {
			const tag = glitch.severity === "error" ? "ERR " : "WARN";
			console.log(
				`  - [${tag}] ${glitch.kind} @ t=${Math.round(glitch.tMs)}ms (${glitch.step}) ${glitch.selector}: ${glitch.summary}`,
			);
		}
	}
}

function printHelp(): void {
	console.log(`Motion Workbench — agent-first animation filmstrip & 60fps glitch auditor

Commands:
  bun run motion_workbench list
      List registered DEV motion scenes.

  bun run motion_workbench inspect <scene|all> [options]
      Capture 60fps rAF telemetry + labeled filmstrip PNG and run automated
      glitch detectors (ghost-swap, abrupt-pop, layout-shift, sibling-jitter,
      orphan-ghost, non-composited-animation, flicker, reduced-motion-sweep).

      Options:
        --theme dark|light     Color theme (default: dark)
        --dir ltr|rtl          Reading direction (default: ltr)
        --reduced-motion       Emulate prefers-reduced-motion: reduce
        --both-motion          Run both normal and reduced-motion passes
        --out <dir>            Output folder (default: ${DEFAULT_OUT_DIR})
        --url <baseUrl>        Reuse an already-running app/web Vite server
        --json                 Print machine-readable JSON summary
        --no-fail              Exit 0 even when errors are detected

  bun run motion_workbench probe <url> --selector <css> [options]
      Ad-hoc motion audit against any running URL (app/web or app/playground).
      Options: --click <css>, --watch <css1,css2>, --anchor <css>, --duration <ms>, --frames <n>

  bun run motion_workbench dev [scene]
      Launch Vite and keep the interactive browser workbench running for
      slow-motion scrubbing (0.25x / 0.5x / 1x) and live Bounds inspection.
`);
}

function variantsFor(options: CliOptions): readonly VariantOptions[] {
	if (!options.bothMotion) {
		return [
			{
				theme: options.theme,
				dir: options.dir,
				reducedMotion: options.reducedMotion,
			},
		];
	}
	return [
		{ theme: options.theme, dir: options.dir, reducedMotion: false },
		{ theme: options.theme, dir: options.dir, reducedMotion: true },
	];
}

async function runInspectCommand(
	browser: Browser,
	baseUrl: string,
	scenes: readonly MotionSceneMeta[],
	options: CliOptions,
): Promise<void> {
	const target = options.target ?? "all";
	const selectedScenes =
		target === "all"
			? scenes
			: scenes.filter((scene) => scene.id === target);
	if (selectedScenes.length === 0) {
		throw new Error(
			`Unknown scene "${target}". Available: ${scenes.map((s) => s.id).join(", ")}`,
		);
	}

	const outputs: SceneRunOutput[] = [];
	for (const scene of selectedScenes) {
		for (const variant of variantsFor(options)) {
			outputs.push(
				await runSceneVariant(
					browser,
					baseUrl,
					scene,
					variant,
					options.outDir,
				),
			);
		}
	}

	if (options.json) {
		console.log(JSON.stringify(outputs, null, 2));
	} else {
		printSummary(outputs);
	}

	const totalErrors = outputs.reduce(
		(sum, item) => sum + item.audit.errors,
		0,
	);
	if (!options.noFail && totalErrors > 0) {
		process.exitCode = 1;
	}
}

async function main(): Promise<void> {
	const options = parseArgs(process.argv.slice(2));
	if (options.command === "help" || options.command === "--help") {
		printHelp();
		return;
	}

	if (options.command === "dev") {
		const port = Number(process.env.MOTION_WORKBENCH_PORT ?? 5195);
		const sceneSuffix = options.target ? `/${options.target}` : "";
		console.log(
			`Starting Motion Workbench on http://127.0.0.1:${port}/__motion${sceneSuffix} ...`,
		);
		const child = Bun.spawn(
			[
				"bun",
				"run",
				"vite",
				"--host",
				"127.0.0.1",
				"--port",
				String(port),
				"--strictPort",
			],
			{
				cwd: APP_DIR,
				stdin: "inherit",
				stdout: "inherit",
				stderr: "inherit",
			},
		);
		process.exit(await child.exited);
	}

	if (options.command === "probe") {
		const browser = await chromium.launch({ headless: true });
		try {
			await runProbe(browser, options);
		} finally {
			await browser.close();
		}
		return;
	}

	const ephemeralServer = options.url
		? null
		: await startViteServer(APP_DIR, await findFreePort());
	const baseUrl = options.url ?? ephemeralServer?.baseUrl ?? "";
	const browser = await chromium.launch({ headless: true });

	try {
		const scenes = await fetchSceneMetas(browser, baseUrl);
		if (options.command === "list") {
			for (const scene of scenes) {
				console.log(`${scene.id.padEnd(24)} ${scene.title}`);
				console.log(`  ${scene.description}`);
			}
			return;
		}
		if (options.command !== "inspect") {
			printHelp();
			process.exitCode = 1;
			return;
		}
		await runInspectCommand(browser, baseUrl, scenes, options);
	} finally {
		await browser.close();
		await ephemeralServer?.stop();
	}
}

await main();
