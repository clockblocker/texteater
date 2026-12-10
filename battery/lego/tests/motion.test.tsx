import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import {
	Button,
	Checkbox,
	IconSwap,
	NoteLoadMore,
	ReaderSegment,
	Switch,
} from "../src";

const readSrc = (relativePath: string) =>
	readFileSync(resolve(import.meta.dir, "../src", relativePath), "utf8");

const STYLES_CSS = readSrc("styles.css");
const THEMES_CSS = readSrc("themes.css");

describe("lego motion tokens and reduced-motion hygiene", () => {
	test("defines unified easing curves and removes unused --ease-out-expo and background-attachment: fixed", () => {
		expect(STYLES_CSS).toContain(
			"--ease-out: cubic-bezier(0.23, 1, 0.32, 1);",
		);
		expect(STYLES_CSS).toContain(
			"--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);",
		);
		expect(STYLES_CSS).toContain(
			"--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);",
		);
		expect(STYLES_CSS).toContain(
			"--ease-calm: cubic-bezier(0.23, 1, 0.32, 1);",
		);
		expect(STYLES_CSS).not.toContain("--ease-out-expo");
		expect(THEMES_CSS).not.toContain("--ease-out-expo");
		expect(STYLES_CSS).not.toContain("background-attachment: fixed");
		expect(STYLES_CSS).not.toContain("--word-selected-bg");
		expect(THEMES_CSS).not.toContain("--word-selected-bg");
		expect(STYLES_CSS).not.toContain("word-sheen");
		expect(STYLES_CSS).toContain("@utility word-resolving");
		expect(STYLES_CSS).toContain("opacity: 0.55;");
		expect(STYLES_CSS).toContain("@custom-variant hover-fine");
	});

	test('scopes reduced-motion rules to :root:not([data-motion-preference="ignore"]) without resetting dialog translate', () => {
		expect(STYLES_CSS).toContain("@media (prefers-reduced-motion: reduce)");
		expect(STYLES_CSS).toContain(
			':root:not([data-motion-preference="ignore"])',
		);
		expect(STYLES_CSS).toContain(
			'[data-slot="dialog-content"]:not([data-instant])',
		);
		expect(STYLES_CSS).toContain(
			'[data-slot="tooltip-content"]:not([data-instant])',
		);
		expect(STYLES_CSS).toContain('[data-slot="load-more-spinner"]');
		expect(STYLES_CSS).toContain("animation: var(--animate-pulse);");
		// Never zero all transitions globally in lego.
		expect(STYLES_CSS).not.toContain("transition-duration: 0s;");
	});
});

describe("lego atoms and molecules motion contract", () => {
	test("Popover, Menu, Dialog, and Tooltip use interruptible Base UI transitions without silent-snap bugs", () => {
		for (const file of ["atoms/popover.tsx", "atoms/menu.tsx"]) {
			const src = readSrc(file);
			expect(src).toContain("transition-[translate,scale,opacity]");
			expect(src).not.toContain("transition-[transform,opacity]");
			expect(src).toContain("duration-150 ease-out");
			expect(src).toContain(
				"data-[side=bottom]:data-starting-style:-translate-y-1",
			);
			expect(src).toContain(
				"data-[side=top]:data-starting-style:translate-y-1",
			);
			expect(src).toContain(
				"data-[side=left]:data-starting-style:translate-x-1",
			);
			expect(src).toContain(
				"data-[side=right]:data-starting-style:-translate-x-1",
			);
		}

		const dialogSrc = readSrc("atoms/dialog.tsx");
		expect(dialogSrc).not.toContain("animate-in");
		expect(dialogSrc).not.toContain("animate-out");
		expect(dialogSrc).toContain(
			"transition-[scale,opacity] duration-200 ease-out",
		);
		expect(dialogSrc).toContain("transition-opacity duration-200 ease-out");
		expect(dialogSrc).toContain("instant?: boolean");
		expect(dialogSrc).toContain("transition-none duration-0");

		const tooltipSrc = readSrc("atoms/tooltip.tsx");
		expect(tooltipSrc).toContain("delay = 350");
		expect(tooltipSrc).toContain("closeDelay = 0");
		expect(tooltipSrc).not.toContain("delayed-open");
		expect(tooltipSrc).not.toContain("animate-in");
		expect(tooltipSrc).toContain("transition-[translate,scale,opacity]");
		expect(tooltipSrc).toContain(
			"data-instant:transition-none data-instant:duration-0",
		);
	});

	test("Button, Switch, Checkbox, IconSwap, ReaderSegment, and NoteLoadMore emit expected motion classes", () => {
		const buttonMarkup = renderToStaticMarkup(<Button>Save</Button>);
		expect(buttonMarkup).toContain("hover-fine:hover:bg-primary/80");
		expect(buttonMarkup).toContain("scale-[0.97]");
		expect(buttonMarkup).toContain("box-shadow,scale]");

		const switchMarkup = renderToStaticMarkup(<Switch />);
		expect(switchMarkup).toContain("duration-150 ease-out");
		expect(switchMarkup).toContain(
			"transition-[translate,background-color] duration-150 ease-out",
		);

		const checkboxMarkup = renderToStaticMarkup(
			<Checkbox checked={false} />,
		);
		expect(checkboxMarkup).toContain("scale-[0.95]");
		expect(checkboxMarkup).toContain('data-slot="checkbox-indicator"');
		expect(checkboxMarkup).toContain("data-unchecked:scale-[0.82]");

		const swapMarkup = renderToStaticMarkup(
			<IconSwap
				active={false}
				idle={<span>A</span>}
				busy={<span>B</span>}
			/>,
		);
		expect(swapMarkup).toContain(
			"transition-[opacity,scale,filter] duration-180 ease-out",
		);
		expect(swapMarkup).toContain("scale-75 opacity-0 blur-[2px]");

		const segmentMarkup = renderToStaticMarkup(
			<ReaderSegment interaction="selected">Markt</ReaderSegment>,
		);
		expect(segmentMarkup).toContain("text-decoration-color,opacity,scale]");
		expect(segmentMarkup).not.toContain("background-color");
		expect(segmentMarkup).not.toContain("text-decoration-color,transform]");
		expect(segmentMarkup).not.toContain("bg-surface");

		const resolvingSegmentMarkup = renderToStaticMarkup(
			<ReaderSegment tone="resolving" interaction="selected">
				Markt
			</ReaderSegment>,
		);
		expect(resolvingSegmentMarkup).toContain("word-resolving");
		expect(resolvingSegmentMarkup).toContain("motion-reduce:animate-none");
		expect(resolvingSegmentMarkup).toContain("text-word-unknown");
		expect(resolvingSegmentMarkup).toContain("underline");
		expect(resolvingSegmentMarkup).toContain("decoration-current");
		expect(resolvingSegmentMarkup).not.toContain("word-sheen");
		expect(resolvingSegmentMarkup).not.toContain("bg-ink");
		expect(resolvingSegmentMarkup).not.toContain("bg-clip-text");
		expect(resolvingSegmentMarkup).not.toContain("text-transparent");

		const pendingKnownMarkup = renderToStaticMarkup(
			<ReaderSegment
				tone="known"
				gender="Fem"
				interaction="selected"
				pending
			>
				Frau
			</ReaderSegment>,
		);
		expect(pendingKnownMarkup).toContain("word-resolving");
		expect(pendingKnownMarkup).toContain("[--link:var(--gender-feminine)]");

		const hoverSegmentMarkup = renderToStaticMarkup(
			<ReaderSegment interaction="hover">Markt</ReaderSegment>,
		);
		expect(hoverSegmentMarkup).toContain(
			"[@media(hover:hover)_and_(pointer:fine)]:hover:underline",
		);

		const loadMoreMarkup = renderToStaticMarkup(
			<NoteLoadMore
				label="More"
				isLoading
				onLoadMore={() => {}}
				sheetOnly={false}
			/>,
		);
		expect(loadMoreMarkup).toContain(
			"[@media(hover:hover)_and_(pointer:fine)]:hover:bg-ink/[0.04]",
		);
		expect(loadMoreMarkup).toContain('data-slot="load-more-spinner"');
		expect(loadMoreMarkup).not.toContain("der ");
	});
});
