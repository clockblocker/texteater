/**
 * Playwright browser driver for `bun run playtest`.
 *
 * Drives the running `@texteater/web` app against local Convex with an
 * isolated playtest visitor ID, captures hover-group previews, clicks words,
 * waits deterministically for `[data-reading-state]` settlement, reads all
 * dealt cards (including tucked tail cards), and supports pronoun-explainer
 * and drag-selection translation probes.
 */

import { type Browser, chromium, type Locator, type Page } from "playwright";
import type { SegmentSnapshot, SentenceSnapshot } from "./playtest-convex";

const VISITOR_STORAGE_KEY = "textfresser:visitor:v1";

type DealtCardReport = {
	readonly kind: string;
	readonly readingState: string | null;
	readonly knowledgeStatus: string | null;
	readonly knowledgeActivity: string | null;
	readonly requestId: string | null;
	readonly readingId: string | null;
	readonly heading: string | null;
	readonly text: string;
};

type HoverPreviewReport = {
	readonly indices: readonly number[];
	readonly segments: readonly string[];
	readonly discontinuous: boolean;
};

export type WordPlaytestResult = {
	readonly sentenceId: string;
	readonly sentencePosition: number;
	readonly sentenceText: string;
	readonly segmentIndex: number;
	readonly word: string;
	readonly wasAttestedBefore: boolean;
	readonly hoverPreview: HoverPreviewReport;
	readonly state:
		| "settled"
		| "knowledge-incomplete"
		| "knowledge-failed"
		| "failed"
		| "unresolved"
		| "timeout";
	readonly timeToCardMs: number | null;
	readonly elapsedMs: number;
	readonly requestId: string | null;
	readonly readingId: string | null;
	readonly deck: readonly DealtCardReport[];
	readonly screenshotPath: string | null;
	readonly consoleErrors: readonly string[];
	readonly pageErrors: readonly string[];
};

export type PronounProbeResult = {
	readonly sentenceId: string;
	readonly sentencePosition: number;
	readonly sentenceText: string;
	readonly segmentIndex: number;
	readonly word: string;
	readonly badgeState: string | null;
	readonly elapsedMs: number;
	readonly consoleErrors: readonly string[];
};

export type SelectionProbeResult = {
	readonly sentenceId: string;
	readonly sentencePosition: number;
	readonly selectedText: string;
	readonly status: string;
	readonly glossText: string | null;
	readonly elapsedMs: number;
	readonly consoleErrors: readonly string[];
};

export type PlaytestBrowserSession = {
	readonly browser: Browser;
	readonly page: Page;
	readonly visitorId: string;
	readonly close: () => Promise<void>;
};

async function launchChromium(headed: boolean): Promise<Browser> {
	try {
		return await chromium.launch({ headless: !headed });
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		if (
			message.includes("Executable doesn't exist") ||
			message.includes("browserType.launch")
		) {
			return chromium.launch({
				channel: "chrome",
				headless: !headed,
			});
		}
		throw err;
	}
}

export async function startPlaytestBrowser(options: {
	readonly appUrl: string;
	readonly visitorId: string;
	readonly headed: boolean;
}): Promise<PlaytestBrowserSession> {
	const browser = await launchChromium(options.headed);
	const context = await browser.newContext({
		viewport: { width: 1440, height: 900 },
	});
	await context.addInitScript(
		({ key, id }) => {
			window.localStorage.setItem(key, JSON.stringify({ id }));
		},
		{ key: VISITOR_STORAGE_KEY, id: options.visitorId },
	);
	const page = await context.newPage();
	return {
		browser,
		page,
		visitorId: options.visitorId,
		close: async () => {
			await context.close();
			await browser.close();
		},
	};
}

export async function openScrollInBrowser(
	page: Page,
	appUrl: string,
	scrollId: string,
	timeoutMs = 30_000,
): Promise<Locator> {
	const base = appUrl.replace(/\/+$/, "");
	await page.goto(`${base}/scroll/${encodeURIComponent(scrollId)}`, {
		waitUntil: "domcontentloaded",
		timeout: timeoutMs,
	});
	const reader = page.locator('[data-slot="text-reader"]').first();
	await reader.waitFor({ state: "visible", timeout: timeoutMs });
	await page
		.locator('[data-slot="reader-segment"]')
		.first()
		.waitFor({ state: "visible", timeout: timeoutMs });
	return reader;
}

export async function submitTextInBrowser(
	page: Page,
	appUrl: string,
	text: string,
	timeoutMs = 90_000,
): Promise<{ readonly scrollId: string; readonly reader: Locator }> {
	const base = appUrl.replace(/\/+$/, "");
	await page.goto(base, { waitUntil: "domcontentloaded", timeout: 30_000 });
	await page.getByRole("button", { name: "Add a text" }).click();
	const dialog = page.getByRole("dialog", { name: "Add a text" });
	await dialog.waitFor({ state: "visible", timeout: 10_000 });
	await dialog.getByLabel("German text or article link").fill(text);
	await dialog.getByRole("button", { name: "Analyze text" }).click();
	await dialog.waitFor({ state: "detached", timeout: timeoutMs });
	const reader = page.locator('[data-slot="text-reader"]').first();
	await reader.waitFor({ state: "visible", timeout: 30_000 });
	await page
		.locator('[data-slot="reader-segment"]')
		.first()
		.waitFor({ state: "visible", timeout: 30_000 });
	const match = page.url().match(/\/scroll\/([^/?#]+)/);
	if (!match?.[1]) {
		throw new Error(
			`Submitted text opened reader, but could not parse scrollId from URL: ${page.url()}`,
		);
	}
	return { scrollId: decodeURIComponent(match[1]), reader };
}

function segmentLocator(
	page: Page,
	sentenceId: string,
	segmentIndex: number,
): Locator {
	return page
		.locator(`[data-sentence="${sentenceId}"]`)
		.locator(`[data-slot="reader-segment"][data-segment="${segmentIndex}"]`)
		.first();
}

async function dismissOpenDeck(page: Page): Promise<void> {
	const openCards = page.locator('[data-form="card"]');
	if ((await openCards.count()) === 0) return;
	await page.keyboard.press("Escape");
	try {
		await openCards.first().waitFor({ state: "detached", timeout: 2_500 });
	} catch {
		// Fall back to clicking neutral space in the reader header area if Escape did not dismiss.
		await page.mouse.click(24, 24);
		await page.waitForTimeout(250);
	}
}

async function readHoverPreview(
	page: Page,
	sentenceId: string,
): Promise<HoverPreviewReport> {
	return page.evaluate((sid) => {
		const sentence = document.querySelector(`[data-sentence="${sid}"]`);
		if (!sentence) {
			return { indices: [], segments: [], discontinuous: false };
		}
		const previewed = Array.from(
			sentence.querySelectorAll<HTMLElement>(
				'[data-slot="reader-segment"][data-state$="-preview"]',
			),
		);
		const indices = previewed
			.map((el) => Number(el.getAttribute("data-segment")))
			.filter((n) => Number.isFinite(n))
			.sort((a, b) => a - b);
		const segments = previewed.map((el) => (el.textContent ?? "").trim());
		let discontinuous = false;
		if (indices.length > 1) {
			const allResolvable = Array.from(
				sentence.querySelectorAll<HTMLElement>(
					'[data-slot="reader-segment"]',
				),
			)
				.map((el) => Number(el.getAttribute("data-segment")))
				.filter((n) => Number.isFinite(n));
			const min = indices[0] ?? 0;
			const max = indices.at(-1) ?? 0;
			discontinuous = allResolvable.some(
				(idx) => idx > min && idx < max && !indices.includes(idx),
			);
		}
		return { indices, segments, discontinuous };
	}, sentenceId);
}

async function readDealtDeck(page: Page): Promise<DealtCardReport[]> {
	return page.evaluate(() => {
		const cards = Array.from(
			document.querySelectorAll<HTMLElement>('[data-form="card"]'),
		);
		return cards.map((card) => {
			const frame =
				card.querySelector<HTMLElement>("[data-note-kind]") ??
				card.querySelector<HTMLElement>("[data-reading-state]");
			const headingEl =
				card.querySelector<HTMLElement>("[data-reading-headword]") ??
				card.querySelector<HTMLElement>("[data-reading-title]") ??
				card.querySelector<HTMLElement>("[data-attestation-title]") ??
				card.querySelector<HTMLElement>("[data-heading]") ??
				card.querySelector<HTMLElement>("h1, h2, h3");
			let headingText: string | null = null;
			if (headingEl) {
				const clone = headingEl.cloneNode(true) as HTMLElement;
				for (const btn of clone.querySelectorAll("button")) {
					btn.remove();
				}
				headingText =
					clone.textContent?.replace(/\s+/g, " ").trim() ?? null;
			}
			const rawText = (card.innerText || card.textContent || "")
				.replace(/\n{3,}/g, "\n\n")
				.trim();
			return {
				kind: frame?.getAttribute("data-note-kind") ?? "Unknown",
				readingState: frame?.getAttribute("data-reading-state") ?? null,
				knowledgeStatus:
					frame?.getAttribute("data-knowledge-status") ?? null,
				knowledgeActivity:
					frame?.getAttribute("data-knowledge-activity") ?? null,
				requestId: frame?.getAttribute("data-request-id") ?? null,
				readingId: frame?.getAttribute("data-reading-id") ?? null,
				heading: headingText,
				text: rawText,
			};
		});
	});
}

function normalizeTerminalState(
	readingState: string | null,
): WordPlaytestResult["state"] | null {
	if (
		readingState === "settled" ||
		readingState === "knowledge-failed" ||
		readingState === "failed" ||
		readingState === "unresolved"
	) {
		return readingState;
	}
	return null;
}

export async function probeWordClick(options: {
	readonly page: Page;
	readonly sentence: SentenceSnapshot;
	readonly segment: SegmentSnapshot;
	readonly timeoutMs: number;
	readonly screenshotPath: string | null;
}): Promise<WordPlaytestResult> {
	const { page, sentence, segment, timeoutMs, screenshotPath } = options;
	const consoleErrors: string[] = [];
	const pageErrors: string[] = [];
	const onConsole = (msg: { type: () => string; text: () => string }) => {
		if (msg.type() === "error") consoleErrors.push(msg.text());
	};
	const onPageError = (err: Error) => {
		pageErrors.push(err.message);
	};
	page.on("console", onConsole);
	page.on("pageerror", onPageError);

	try {
		await dismissOpenDeck(page);
		const seg = segmentLocator(page, sentence.sentenceId, segment.index);
		await seg.scrollIntoViewIfNeeded({ timeout: 10_000 });
		await seg.hover({ timeout: 10_000 });
		await page.waitForTimeout(80);
		const hoverPreview = await readHoverPreview(page, sentence.sentenceId);

		const startedAt = Date.now();
		await seg.click({ timeout: 10_000 });

		let timeToCardMs: number | null = null;
		let finalState: WordPlaytestResult["state"] = "timeout";
		let incompleteSince: number | null = null;
		const deadline = startedAt + timeoutMs;

		while (Date.now() < deadline) {
			const deck = await readDealtDeck(page);
			if (deck.length > 0 && timeToCardMs === null) {
				timeToCardMs = Date.now() - startedAt;
			}
			const readingCard =
				deck.find((c) => c.kind === "Reading") ??
				deck.find((c) => c.readingState !== null);
			const terminal = normalizeTerminalState(
				readingCard?.readingState ?? null,
			);
			if (terminal) {
				finalState = terminal;
				break;
			}
			if (readingCard?.readingState === "knowledge-incomplete") {
				// Knowledge production may be disabled locally; allow a brief grace window for ensureKnowledge to flip to loading.
				if (incompleteSince === null) incompleteSince = Date.now();
				else if (Date.now() - incompleteSince > 2_500) {
					finalState = "knowledge-incomplete";
					break;
				}
			} else {
				incompleteSince = null;
			}
			await page.waitForTimeout(150);
		}

		// Brief settle beat for tail cards & arrival fades to finish mounting.
		await page.waitForTimeout(250);
		const deck = await readDealtDeck(page);
		const readingCard =
			deck.find((c) => c.kind === "Reading") ??
			deck.find((c) => c.readingState !== null);

		if (screenshotPath) {
			await page.screenshot({ path: screenshotPath, fullPage: false });
		}

		return {
			sentenceId: sentence.sentenceId,
			sentencePosition: sentence.position,
			sentenceText: sentence.stitchedText,
			segmentIndex: segment.index,
			word: segment.text,
			wasAttestedBefore: segment.attested,
			hoverPreview,
			state: finalState,
			timeToCardMs,
			elapsedMs: Date.now() - startedAt,
			requestId: readingCard?.requestId ?? null,
			readingId: readingCard?.readingId ?? null,
			deck,
			screenshotPath,
			consoleErrors,
			pageErrors,
		};
	} finally {
		page.off("console", onConsole);
		page.off("pageerror", onPageError);
	}
}

export async function probePronounExplainer(options: {
	readonly page: Page;
	readonly sentence: SentenceSnapshot;
	readonly segment: SegmentSnapshot;
	readonly timeoutMs: number;
}): Promise<PronounProbeResult> {
	const { page, sentence, segment, timeoutMs } = options;
	const consoleErrors: string[] = [];
	const onConsole = (msg: { type: () => string; text: () => string }) => {
		if (msg.type() === "error") consoleErrors.push(msg.text());
	};
	page.on("console", onConsole);
	const modifier = process.platform === "darwin" ? "Meta" : "Control";
	try {
		await dismissOpenDeck(page);
		const seg = segmentLocator(page, sentence.sentenceId, segment.index);
		await seg.scrollIntoViewIfNeeded({ timeout: 10_000 });
		const startedAt = Date.now();
		await page.keyboard.down(modifier);
		await seg.click({ timeout: 10_000 });
		await page.keyboard.up(modifier);

		let badgeState: string | null = null;
		const deadline = startedAt + timeoutMs;
		while (Date.now() < deadline) {
			badgeState = await page.evaluate(
				({ sid, idx }) => {
					const el = document.querySelector(
						`[data-sentence="${sid}"] [data-slot="reader-segment"][data-segment="${idx}"] [data-slot="explainer-badge"]`,
					);
					return el?.getAttribute("data-state") ?? null;
				},
				{ sid: sentence.sentenceId, idx: segment.index },
			);
			if (badgeState && badgeState !== "Pending") break;
			await page.waitForTimeout(150);
		}
		return {
			sentenceId: sentence.sentenceId,
			sentencePosition: sentence.position,
			sentenceText: sentence.stitchedText,
			segmentIndex: segment.index,
			word: segment.text,
			badgeState,
			elapsedMs: Date.now() - startedAt,
			consoleErrors,
		};
	} finally {
		await page.keyboard.up(modifier).catch(() => {});
		page.off("console", onConsole);
	}
}

export async function probeSelectionTranslation(options: {
	readonly page: Page;
	readonly sentence: SentenceSnapshot;
	readonly fromSegmentIndex: number;
	readonly toSegmentIndex: number;
	readonly timeoutMs: number;
}): Promise<SelectionProbeResult> {
	const { page, sentence, fromSegmentIndex, toSegmentIndex, timeoutMs } =
		options;
	const consoleErrors: string[] = [];
	const onConsole = (msg: { type: () => string; text: () => string }) => {
		if (msg.type() === "error") consoleErrors.push(msg.text());
	};
	page.on("console", onConsole);
	try {
		await dismissOpenDeck(page);
		const firstSeg = segmentLocator(
			page,
			sentence.sentenceId,
			fromSegmentIndex,
		);
		await firstSeg.scrollIntoViewIfNeeded({ timeout: 10_000 });
		const startedAt = Date.now();
		const selectedText = await page.evaluate(
			({ sid, fromIdx, toIdx }) => {
				const startEl = document.querySelector(
					`[data-sentence="${sid}"] [data-slot="reader-segment"][data-segment="${fromIdx}"]`,
				);
				const endEl = document.querySelector(
					`[data-sentence="${sid}"] [data-slot="reader-segment"][data-segment="${toIdx}"]`,
				);
				if (!startEl || !endEl) return "";
				const range = document.createRange();
				range.setStartBefore(startEl);
				range.setEndAfter(endEl);
				const sel = window.getSelection();
				sel?.removeAllRanges();
				sel?.addRange(range);
				document.dispatchEvent(new Event("selectionchange"));
				endEl.dispatchEvent(
					new PointerEvent("pointerup", { bubbles: true }),
				);
				return sel?.toString() ?? "";
			},
			{
				sid: sentence.sentenceId,
				fromIdx: fromSegmentIndex,
				toIdx: toSegmentIndex,
			},
		);

		const translateBtn = page
			.locator('[data-slot="selection-translate-button"]')
			.first();
		await translateBtn.waitFor({ state: "visible", timeout: 5_000 });
		await translateBtn.click();

		let status = "timeout";
		let glossText: string | null = null;
		const deadline = startedAt + timeoutMs;
		while (Date.now() < deadline) {
			const result = await page.evaluate(() => {
				const gloss = document.querySelector<HTMLElement>(
					'[data-slot="selection-gloss"]',
				);
				if (!gloss) return null;
				const copy = gloss.querySelector<HTMLElement>(
					'[data-slot="selection-gloss-copy"]',
				);
				return {
					status: gloss.getAttribute("data-state") ?? "unknown",
					text: (copy?.innerText ?? gloss.innerText ?? "").trim(),
				};
			});
			if (result && result.status !== "loading") {
				status = result.status;
				glossText = result.text;
				break;
			}
			await page.waitForTimeout(150);
		}
		return {
			sentenceId: sentence.sentenceId,
			sentencePosition: sentence.position,
			selectedText,
			status,
			glossText,
			elapsedMs: Date.now() - startedAt,
			consoleErrors,
		};
	} finally {
		page.off("console", onConsole);
	}
}
