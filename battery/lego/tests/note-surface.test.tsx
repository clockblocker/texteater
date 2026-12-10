import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import {
	Ipa,
	NoteFrame,
	NoteSection,
	NoteSurfaceOnly,
	NoteTitle,
	NoteTitleLink,
	NoteTitleRow,
	NoteTranslationList,
	NoteTranslationRow,
} from "../src";

const STYLES_CSS = [
	readFileSync(resolve(import.meta.dir, "../src/styles.css"), "utf8"),
	readFileSync(resolve(import.meta.dir, "../src/themes.css"), "utf8"),
	readFileSync(resolve(import.meta.dir, "../src/guide-themes.css"), "utf8"),
	readFileSync(resolve(import.meta.dir, "../src/note-surface.css"), "utf8"),
	readFileSync(
		resolve(import.meta.dir, "../src/note-breakdown-rail.css"),
		"utf8",
	),
	readFileSync(resolve(import.meta.dir, "../src/note-title.css"), "utf8"),
].join("\n");

/** Converts an OKLCH color (`L` in 0..1, `C` >= 0, `H` in degrees) to sRGB relative luminance. */
function oklchLuminance(l: number, c: number, hDeg: number): number {
	const hRad = (hDeg * Math.PI) / 180;
	const a = c * Math.cos(hRad);
	const b = c * Math.sin(hRad);

	const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
	const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
	const s_ = l - 0.0894841775 * a - 1.291485548 * b;

	const lc = l_ ** 3;
	const mc = m_ ** 3;
	const sc = s_ ** 3;

	const r = Math.max(
		0,
		Math.min(1, +4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc),
	);
	const g = Math.max(
		0,
		Math.min(1, -1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc),
	);
	const bl = Math.max(
		0,
		Math.min(1, -0.0041960863 * lc - 0.7034186147 * mc + 1.707614701 * sc),
	);

	return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}

function wcagContrast(
	fg: readonly [number, number, number],
	bg: readonly [number, number, number],
): number {
	const l1 = oklchLuminance(fg[0], fg[1], fg[2]);
	const l2 = oklchLuminance(bg[0], bg[1], bg[2]);
	const lighter = Math.max(l1, l2);
	const darker = Math.min(l1, l2);
	return (lighter + 0.05) / (darker + 0.05);
}

function extractBlock(css: string, selector: string): string {
	const needle = `${selector} {`;
	const blocks: string[] = [];
	let cursor = 0;
	while (cursor < css.length) {
		const start = css.indexOf(needle, cursor);
		if (start === -1) break;
		let depth = 0;
		let closed = false;
		for (let index = start; index < css.length; index += 1) {
			const ch = css[index];
			if (ch === "{") depth += 1;
			else if (ch === "}") {
				depth -= 1;
				if (depth === 0) {
					blocks.push(css.slice(start, index + 1));
					cursor = index + 1;
					closed = true;
					break;
				}
			}
		}
		if (!closed) throw new Error(`Unclosed CSS block for ${selector}`);
	}
	if (blocks.length === 0)
		throw new Error(`Missing CSS block for ${selector}`);
	return blocks.join("\n");
}

function parseOklchToken(
	block: string,
	name: string,
): readonly [number, number, number] {
	const match = block.match(
		new RegExp(
			`${name}:\\s*oklch\\(([0-9.]+)%\\s+([0-9.]+)\\s+([0-9.]+)\\)`,
		),
	);
	if (!match) throw new Error(`Missing OKLCH token ${name}`);
	return [Number(match[1]) / 100, Number(match[2]), Number(match[3])];
}

describe("discrete NoteSurface contract", () => {
	test("NoteSurfaceOnly and NoteSection visibility='sheet' render strictly for their matching surface", () => {
		const renderSample = (form: "card" | "sheet") =>
			renderToStaticMarkup(
				<NoteFrame form={form} frameLabel="Discrete Surface">
					<NoteSurfaceOnly surface="card">
						<span data-probe="card-only">Card Whisper</span>
					</NoteSurfaceOnly>
					<NoteSurfaceOnly surface="sheet">
						<span data-probe="sheet-only">Sheet Action</span>
					</NoteSurfaceOnly>
					<NoteSection label="Always">
						<span>Shared</span>
					</NoteSection>
					<NoteSection label="Sheet only" visibility="sheet">
						<span>Extra Detail</span>
					</NoteSection>
				</NoteFrame>,
			);

		const cardMarkup = renderSample("card");
		expect(cardMarkup).toContain('data-note-surface="card"');
		expect(cardMarkup).toContain('data-density="compact"');
		expect(cardMarkup).toContain("Card Whisper");
		expect(cardMarkup).not.toContain("Sheet Action");
		expect(cardMarkup).not.toContain("Extra Detail");
		expect(cardMarkup).not.toContain("--note-morph");
		expect(cardMarkup).not.toContain("data-morphing");

		const sheetMarkup = renderSample("sheet");
		expect(sheetMarkup).toContain('data-note-surface="sheet"');
		expect(sheetMarkup).toContain('data-density="comfortable"');
		expect(sheetMarkup).not.toContain("Card Whisper");
		expect(sheetMarkup).toContain("Sheet Action");
		expect(sheetMarkup).toContain("Extra Detail");
		expect(sheetMarkup).not.toContain("--note-morph");
	});

	test("note-surface.css contains zero continuous --note-morph or calc-size interpolation", () => {
		expect(STYLES_CSS).not.toContain("--note-morph");
		expect(STYLES_CSS).not.toContain("calc-size");
		expect(STYLES_CSS).not.toContain("data-morphing");
		expect(STYLES_CSS).not.toContain("data-section-chrome");
		expect(STYLES_CSS).not.toContain("note-morph-reveal");
		expect(STYLES_CSS).toContain('[data-note-surface="card"]');
		expect(STYLES_CSS).toContain('[data-note-surface="sheet"]');
	});
});

describe("Tailwind v4 cascade-layer hygiene and tokens", () => {
	test("keeps surface-controlled properties free of conflicting static utility classes", () => {
		const markup = renderToStaticMarkup(
			<NoteFrame form="sheet" frameLabel="Cascade Check">
				<NoteTitleRow>
					<NoteTitle>
						<NoteTitleLink>Marktplatz</NoteTitleLink>
					</NoteTitle>
					<Ipa transcription="ˈmaʁktˌplats" />
				</NoteTitleRow>
				<NoteSection label="Translations">
					<NoteTranslationList>
						<NoteTranslationRow language="en">
							market square
						</NoteTranslationRow>
					</NoteTranslationList>
				</NoteSection>
			</NoteFrame>,
		);

		// NoteTitle binds CSS variables instead of static font-size/weight/tracking utilities.
		expect(markup).toContain(
			"text-[length:var(--note-title-size,1.125rem)]",
		);
		expect(markup).toContain("font-[var(--note-title-weight,580)]");
		expect(markup).toContain("leading-[var(--note-title-leading,1.25)]");
		expect(markup).toContain(
			"tracking-[var(--note-title-tracking,-0.02em)]",
		);
		expect(markup).not.toContain("text-base");
		expect(markup).not.toContain("font-[570]");
		expect(markup).not.toContain("tracking-[-0.025em]");
		expect(markup).not.toContain("text-balance");

		// NoteTitleRow omits `flex-wrap` utility so `[data-title-bar]` `flex-wrap: nowrap` wins.
		const rowMatch = markup.match(
			/data-slot="note-title-row" class="([^"]+)"/,
		);
		expect(rowMatch?.[1]).not.toContain("flex-wrap");

		// NoteTitleLink omits `p-0` and `focus-visible:ring-2` so `[data-title-bar]` padding and inset ring win.
		const linkMatch = markup.match(
			/data-slot="note-title-link"[^>]*class="([^"]+)"/,
		);
		expect(linkMatch?.[1]).not.toContain("p-0");
		expect(linkMatch?.[1]).not.toContain("focus-visible:ring-2");

		// NoteSectionLabel omits static `text-[...]` utility so CSS layer owns sizing.
		const labelMatch = markup.match(
			/data-slot="note-section-label" class="([^"]+)"/,
		);
		expect(labelMatch?.[1]).not.toContain("text-[0.6875rem]");
		expect(labelMatch?.[1]).not.toContain("text-xs");

		// NoteTranslationRow <dd> omits `text-pretty` utility so Card single-line truncation wins.
		expect(markup).toContain('<dd lang="en" dir="ltr">market square</dd>');
		const rtlRow = renderToStaticMarkup(
			<NoteTranslationList>
				<NoteTranslationRow language="he">כיכר השוק</NoteTranslationRow>
			</NoteTranslationList>,
		);
		expect(rtlRow).toContain('<dd lang="he" dir="rtl">כיכר השוק</dd>');
	});

	test("defines scoped title-bar rules, elevation shadows, calm resolving breath, and mobile baseline in styles.css", () => {
		expect(STYLES_CSS).toContain(
			'[data-title-bar] [data-slot="note-title-link"]:first-child',
		);
		expect(STYLES_CSS).toContain("text-wrap: nowrap;");
		expect(STYLES_CSS).toContain("--paper-elevated:");
		expect(STYLES_CSS).toContain("--shadow-card-rest:");
		expect(STYLES_CSS).toContain("--shadow-card-lift:");
		expect(STYLES_CSS).toContain("--shadow-card-tail:");
		expect(STYLES_CSS).toContain("--shadow-cover:");
		expect(STYLES_CSS).toContain("--skeleton:");
		expect(STYLES_CSS).toContain("--font-ipa:");
		expect(STYLES_CSS).toContain(
			"--animate-word-resolving: word-resolving 1.2s ease-in-out 180ms infinite;",
		);
		expect(STYLES_CSS).not.toContain("100deg in oklab");
		expect(STYLES_CSS).not.toContain("--word-selected-bg");
		expect(STYLES_CSS).not.toContain("--quote-member-mix");
		expect(STYLES_CSS).not.toMatch(
			/\[data-slot="quote-surface"\]:hover\s*\{/,
		);
		expect(STYLES_CSS).toContain("font-optical-sizing: auto;");
		expect(STYLES_CSS).toContain("text-decoration-thickness: from-font;");
		expect(STYLES_CSS).toContain(
			"-webkit-tap-highlight-color: transparent;",
		);
		expect(STYLES_CSS).toContain("-webkit-text-size-adjust: 100%;");
		expect(STYLES_CSS).toContain("overscroll-behavior: none;");
		expect(STYLES_CSS).toContain("env(safe-area-inset-bottom, 0px)");
		expect(STYLES_CSS).toContain("clamp(1.125rem, 4.5cqi, 2.5rem)");
		expect(STYLES_CSS).toContain("--note-resting-link:");
		expect(STYLES_CSS).toContain("-webkit-line-clamp: 2;");
		expect(STYLES_CSS).toContain("-webkit-line-clamp: 3;");
		expect(STYLES_CSS).toContain("--guide-masc-bg:");
		expect(STYLES_CSS).toContain("--guide-fem-bg:");
		expect(STYLES_CSS).toContain("--guide-neut-bg:");
		expect(STYLES_CSS).toContain("--guide-comm-bg:");
		expect(STYLES_CSS).toContain("--color-guide-masc-ink:");
		expect(STYLES_CSS).toContain("--color-guide-fem-ink:");
		expect(STYLES_CSS).toContain("--color-guide-neut-ink:");
		expect(STYLES_CSS).toContain("--color-guide-comm-ink:");
		expect(STYLES_CSS).not.toContain("max-height: 1lh;");
		expect(STYLES_CSS).toContain('content: "·" / "";');
		expect(STYLES_CSS).toContain("--container-note: 43rem;");
		// Raw scrollbar `:hover` is gated to fine-pointer hover devices.
		expect(STYLES_CSS).toContain(
			"@media (hover: hover) and (pointer: fine)",
		);
		expect(STYLES_CSS).not.toMatch(/^\t\*:hover \{/m);
		// Primary accent is split from `--link`.
		expect(STYLES_CSS).not.toContain("--primary: var(--link);");
	});

	test("meets WCAG AA contrast across dark (:root) and .light token palettes", () => {
		const dark = extractBlock(STYLES_CSS, ":root");
		const light = extractBlock(STYLES_CSS, ".light");

		for (const [label, block] of [
			["dark", dark],
			["light", light],
		] as const) {
			const paper = parseOklchToken(block, "--paper");
			const paperElevated = parseOklchToken(block, "--paper-elevated");
			const ink = parseOklchToken(block, "--ink");
			const inkSoft = parseOklchToken(block, "--ink-soft");
			const inkMuted = parseOklchToken(block, "--ink-muted");
			const inkPlaceholder = parseOklchToken(block, "--ink-placeholder");
			const link = parseOklchToken(block, "--blue-500");
			const feminine = parseOklchToken(block, "--rose-500");
			const masculine = parseOklchToken(block, "--violet-500");
			const neuter = parseOklchToken(block, "--green-500");
			const primary = parseOklchToken(block, "--primary");
			const primaryFg = parseOklchToken(block, "--primary-foreground");

			// Body, muted labels, placeholders, and links must pass WCAG AA (>= 4.5:1) on `--paper`.
			expect(
				wcagContrast(ink, paper),
				`${label} ink/paper`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(inkSoft, paper),
				`${label} ink-soft/paper`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(inkMuted, paper),
				`${label} ink-muted/paper`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(inkPlaceholder, paper),
				`${label} placeholder/paper`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(link, paper),
				`${label} link/paper`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(feminine, paper),
				`${label} feminine/paper`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(masculine, paper),
				`${label} masculine/paper`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(neuter, paper),
				`${label} neuter/paper`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(primary, primaryFg),
				`${label} primary/fg`,
			).toBeGreaterThanOrEqual(4.5);
			// Elevated Cards also keep body, muted labels, and links above AA.
			expect(
				wcagContrast(ink, paperElevated),
				`${label} ink/elevated`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(inkMuted, paperElevated),
				`${label} ink-muted/elevated`,
			).toBeGreaterThanOrEqual(4.5);
			expect(
				wcagContrast(link, paperElevated),
				`${label} link/elevated`,
			).toBeGreaterThanOrEqual(4.5);
		}
	});
});
