import { describe, expect, test } from "bun:test";
import {
	ANCHOR_GAP_PX,
	idealPilePx,
	minComfortablePilePx,
	solveDeckAnchor,
	tailScaleForDepth,
	visualPileHeightPx,
} from "./deck-anchor";
import { deckColumnIn, deckSlots, returnBandIn } from "./geometry";
import { deckVarNames, paneAnchor, placementStyle } from "./placement";

describe("solveDeckAnchor", () => {
	test("places a mid-screen desktop click below the sentence with 0px scroll, inside the reading column, and scaled visual bottom <= safeBottom", () => {
		// Reproduces the user's screen recording: 1440×900 YouTube Scroll (prose left [164..768], video right [892..1276]).
		const resolved = solveDeckAnchor({
			paneWidth: 1440,
			paneHeight: 900,
			rem: 16,
			openScale: 1.05,
			count: 3,
			safeTop: 44,
			safeBottom: 884,
			column: { start: 164, end: 768 },
			anchorInlineCenter: 350,
			segment: { top: 322, bottom: 348 },
			unit: { top: 322, bottom: 376 },
			sentence: { top: 266, bottom: 376 },
			lineHeight: 27,
			scrollTop: 400,
			maxScrollTop: 2000,
		});

		expect(resolved.scrollDeltaPx).toBe(0);
		expect(resolved.side).toBe("below");
		expect(resolved.topPx).toBe(376 + ANCHOR_GAP_PX);
		// Open card's 1.05 downward overhang stays strictly above safeBottom (884).
		expect(
			resolved.topPx +
				visualPileHeightPx(resolved.pileHeightPx, 3, 16, 1.05),
		).toBeLessThanOrEqual(884);
		expect(resolved.topPx + resolved.visualHeightPx).toBeLessThanOrEqual(
			884,
		);
		// Strictly inside prose column [164..768] (well clear of YouTube dock at 892!)
		expect(resolved.inlineStartPx).toBeGreaterThanOrEqual(164);
		expect(resolved.inlineStartPx + 416).toBeLessThanOrEqual(768);
	});

	test("flips cleanly above the sentence near the bottom of the viewport with 0px scroll and zero scaled overlap", () => {
		const resolved = solveDeckAnchor({
			paneWidth: 1280,
			paneHeight: 820,
			rem: 16,
			openScale: 1.05,
			count: 3,
			safeTop: 44,
			safeBottom: 804,
			column: { start: 336, end: 944 },
			anchorInlineCenter: 640,
			segment: { top: 720, bottom: 746 },
			unit: { top: 720, bottom: 746 },
			sentence: { top: 690, bottom: 750 },
			lineHeight: 27,
			scrollTop: 500,
			maxScrollTop: 2000,
		});

		expect(resolved.scrollDeltaPx).toBe(0);
		expect(resolved.side).toBe("above");
		// Rendered visual bottom (including 1.05 downward open-card overhang) clears sentence top by ANCHOR_GAP_PX.
		expect(
			resolved.topPx +
				visualPileHeightPx(resolved.pileHeightPx, 3, 16, 1.05),
		).toBeLessThanOrEqual(690 - ANCHOR_GAP_PX);
		expect(resolved.topPx + resolved.visualHeightPx).toBe(
			690 - ANCHOR_GAP_PX,
		);
		expect(resolved.topPx).toBeGreaterThanOrEqual(44);
	});

	test("falls back to the clicked unit band on monster multi-line sentences with 0px scroll", () => {
		const resolved = solveDeckAnchor({
			paneWidth: 1280,
			paneHeight: 720,
			rem: 16,
			openScale: 1.05,
			count: 3,
			safeTop: 44,
			safeBottom: 704,
			column: { start: 336, end: 944 },
			anchorInlineCenter: 500,
			segment: { top: 200, bottom: 226 },
			unit: { top: 200, bottom: 226 },
			// 7-line sentence spanning 180..450 (leaves < 296px below sentence and < 296px above)
			sentence: { top: 180, bottom: 450 },
			lineHeight: 27,
			scrollTop: 300,
			maxScrollTop: 2000,
		});

		expect(resolved.scrollDeltaPx).toBe(0);
		expect(resolved.side).toBe("below");
		expect(resolved.topPx).toBeGreaterThan(226);
		expect(resolved.pileHeightPx).toBeGreaterThanOrEqual(
			minComfortablePilePx(3, 16),
		);
	});

	test("uses a minimal clamped scroll ONLY when neither side fits on a cramped viewport", () => {
		const resolved = solveDeckAnchor({
			paneWidth: 390,
			paneHeight: 540,
			rem: 16,
			openScale: 1.05,
			count: 4,
			safeTop: 44,
			safeBottom: 524,
			column: { start: 16, end: 374 },
			anchorInlineCenter: 195,
			segment: { top: 270, bottom: 296 },
			unit: { top: 270, bottom: 296 },
			sentence: { top: 270, bottom: 296 },
			lineHeight: 26,
			scrollTop: 400,
			maxScrollTop: 2000,
		});

		expect(resolved.scrollDeltaPx).not.toBe(0);
		// Shifted anchor stays strictly within [safeTop, safeBottom]
		const shiftedTop = 270 - resolved.scrollDeltaPx;
		expect(shiftedTop).toBeGreaterThanOrEqual(44);
		expect(resolved.topPx).toBeGreaterThanOrEqual(44);
		expect(resolved.topPx + resolved.visualHeightPx).toBeLessThanOrEqual(
			524,
		);
	});

	test("never scrolls when allowScroll is false (resize re-solve)", () => {
		const resolved = solveDeckAnchor({
			paneWidth: 390,
			paneHeight: 540,
			rem: 16,
			openScale: 1.05,
			count: 4,
			safeTop: 44,
			safeBottom: 524,
			column: { start: 16, end: 374 },
			anchorInlineCenter: 195,
			segment: { top: 270, bottom: 296 },
			unit: { top: 270, bottom: 296 },
			sentence: { top: 270, bottom: 296 },
			lineHeight: 26,
			scrollTop: 400,
			maxScrollTop: 2000,
			allowScroll: false,
		});

		expect(resolved.scrollDeltaPx).toBe(0);
		expect(resolved.topPx).toBeGreaterThanOrEqual(44);
		expect(resolved.topPx + resolved.visualHeightPx).toBeLessThanOrEqual(
			524,
		);
	});

	test("tailScaleForDepth steps gently down across 3+ stacked tails", () => {
		expect(tailScaleForDepth(0, 1)).toBe(1);
		expect(tailScaleForDepth(1, 1)).toBe(0.975);
		expect(tailScaleForDepth(2, 1)).toBe(0.95);
		expect(tailScaleForDepth(3, 1)).toBe(0.925);
		expect(tailScaleForDepth(5, 1)).toBe(0.925);
		expect(tailScaleForDepth(0, 1.05)).toBe(1.05);
	});

	test("single-Card Deck caps at Editorial Index ideal height rather than stretching to 30rem", () => {
		const resolved = solveDeckAnchor({
			paneWidth: 1440,
			paneHeight: 900,
			rem: 16,
			openScale: 1,
			count: 1,
			safeTop: 44,
			safeBottom: 884,
			column: { start: 336, end: 944 },
			anchorInlineCenter: 640,
			segment: { top: 120, bottom: 146 },
			unit: { top: 120, bottom: 146 },
			sentence: { top: 120, bottom: 146 },
			lineHeight: 27,
			scrollTop: 0,
			maxScrollTop: 2000,
		});
		expect(resolved.pileHeightPx).toBe(idealPilePx(1, 16));
		expect(resolved.pileHeightPx).toBe(256);
	});
});

describe("contextual CSS-var Deck placement", () => {
	test("emits pure Pane-anchored CSS custom properties with centered fallback and evaluates identically in JS", () => {
		const pane = { left: 0, top: 0, width: 1440, height: 900 };
		const deckId = "deck-42";
		const names = deckVarNames(deckId);
		const vars = {
			[names.inlineStart]: 200,
			[names.top]: 390,
			[names.pile]: 420,
		};

		const col = deckColumnIn(pane, 16, 1.05, { deckId, vars, count: 3 });
		expect(col.left).toBe(200);
		expect(col.top).toBe(390);
		expect(col.width).toBe(416);
		expect(col.height).toBe(420);

		const slots = deckSlots(
			[
				{ id: "c1", subject: "reading" },
				{ id: "c2", subject: "surface" },
				{ id: "c3", subject: "attestation" },
			],
			"c1",
			1.05,
			{ deckId, vars, count: 3 },
		);
		expect(slots.map((s) => s.depth)).toEqual([2, 1, 0]);
		const firstSlot = slots[0];
		if (!firstSlot) throw new Error("Expected first slot");
		const css = placementStyle(firstSlot.placement, paneAnchor("pane-1"));
		expect(css.insetInlineStart).toContain(names.inlineStart);
		expect(css.top).toContain(names.top);
		expect(css.height).toContain(names.pile);

		// Return band encompasses the left-aligned contextual Deck column cleanly.
		const band = returnBandIn(pane, 40, 16, 1.05, {
			deckId,
			vars,
			count: 3,
		});
		expect(band.left).toBeLessThanOrEqual(col.left);
		expect(band.left + band.width).toBeGreaterThanOrEqual(
			col.left + col.width,
		);
		expect(band.top).toBe(col.top);

		// Shrinking the Pane clamps height & top so even the 1.05-scaled open Card never clips past room.
		const shrunkPane = { left: 0, top: 0, width: 1440, height: 640 };
		const shrunk = deckColumnIn(shrunkPane, 16, 1.05, {
			deckId,
			vars,
			count: 3,
		});
		expect(
			shrunk.top + visualPileHeightPx(shrunk.height, 3, 16, 1.05),
		).toBeLessThanOrEqual(shrunkPane.height - 16 + 0.5);
	});

	test("resolving Deck on side 'above' locks front Reading Card top, height, and CSS strings across 1→4 ReconcileDeck growth with 0px gap", () => {
		const pane = { left: 0, top: 0, width: 1280, height: 820 };
		const deckId = "deck-above";
		const names = deckVarNames(deckId);
		const resolved = solveDeckAnchor({
			paneWidth: 1280,
			paneHeight: 820,
			rem: 16,
			openScale: 1,
			count: 1,
			expectedCount: 4,
			safeTop: 44,
			safeBottom: 804,
			column: { start: 336, end: 944 },
			anchorInlineCenter: 640,
			segment: { top: 720, bottom: 746 },
			unit: { top: 720, bottom: 746 },
			sentence: { top: 690, bottom: 750 },
			lineHeight: 27,
			scrollTop: 500,
			maxScrollTop: 2000,
		});

		expect(resolved.side).toBe("above");
		expect(resolved.reservedCount).toBe(4);
		expect(resolved.topPx + resolved.visualHeightPx).toBe(
			690 - ANCHOR_GAP_PX,
		);
		expect(resolved.columnTopPx).toBeGreaterThanOrEqual(44);

		const vars = {
			[names.inlineStart]: resolved.inlineStartPx,
			[names.top]: resolved.columnTopPx,
			[names.pile]: resolved.columnPileHeightPx,
		};
		const allCards = [
			{ id: "reading", subject: "reading" },
			{ id: "lemma", subject: "lemma" },
			{ id: "surface", subject: "surface" },
			{ id: "attestation", subject: "attestation" },
		];
		const anchor = paneAnchor("pane-1");

		const frontStyles: ReturnType<typeof placementStyle>[] = [];
		for (const count of [1, 2, 3, 4]) {
			const opts = {
				deckId,
				vars,
				count,
				reservedCount: resolved.reservedCount,
				side: resolved.side,
			};
			const slots = deckSlots(allCards.slice(0, count), null, 1, opts);
			const open = slots.find((slot) => slot.card.id === "reading");
			if (!open) throw new Error("Expected open reading slot");
			frontStyles.push(placementStyle(open.placement, anchor));
			const col = deckColumnIn(pane, 16, 1, opts);
			expect(col.top + col.height).toBe(690 - ANCHOR_GAP_PX);
			expect(col.top).toBeGreaterThanOrEqual(44);
		}
		// Bit-for-bit identical CSS strings on Reading across 1, 2, 3, and 4 cards.
		expect(frontStyles[1]).toEqual(frontStyles[0]);
		expect(frontStyles[2]).toEqual(frontStyles[0]);
		expect(frontStyles[3]).toEqual(frontStyles[0]);
	});

	test("resolving Deck on side 'below' keeps 0px initial gap, locks front Card height across 1→4 growth, and never overlaps sentence", () => {
		const deckId = "deck-below";
		const names = deckVarNames(deckId);
		const resolved = solveDeckAnchor({
			paneWidth: 1440,
			paneHeight: 900,
			rem: 16,
			openScale: 1,
			count: 1,
			expectedCount: 4,
			safeTop: 44,
			safeBottom: 884,
			column: { start: 164, end: 768 },
			anchorInlineCenter: 350,
			segment: { top: 322, bottom: 348 },
			unit: { top: 322, bottom: 376 },
			sentence: { top: 266, bottom: 376 },
			lineHeight: 27,
			scrollTop: 400,
			maxScrollTop: 2000,
		});

		expect(resolved.side).toBe("below");
		expect(resolved.reservedCount).toBe(4);
		expect(resolved.topPx).toBe(376 + ANCHOR_GAP_PX);
		expect(
			resolved.columnTopPx + resolved.columnPileHeightPx,
		).toBeLessThanOrEqual(884);

		const vars = {
			[names.inlineStart]: resolved.inlineStartPx,
			[names.top]: resolved.columnTopPx,
			[names.pile]: resolved.columnPileHeightPx,
		};
		const allCards = [
			{ id: "reading", subject: "reading" },
			{ id: "lemma", subject: "lemma" },
			{ id: "surface", subject: "surface" },
			{ id: "attestation", subject: "attestation" },
		];
		const anchor = paneAnchor("pane-1");
		const heights = [1, 2, 3, 4].map((count) => {
			const slots = deckSlots(allCards.slice(0, count), null, 1, {
				deckId,
				vars,
				count,
				reservedCount: resolved.reservedCount,
				side: resolved.side,
			});
			const open = slots.find((slot) => slot.card.id === "reading");
			if (!open) throw new Error("Expected open reading slot");
			return placementStyle(open.placement, anchor).height;
		});
		expect(heights[1]).toBe(heights[0]);
		expect(heights[2]).toBe(heights[0]);
		expect(heights[3]).toBe(heights[0]);

		// Tight viewport gracefully caps reservedCount so CSS clamping never pushes over the sentence.
		const tight = solveDeckAnchor({
			paneWidth: 1280,
			paneHeight: 540,
			rem: 16,
			openScale: 1,
			count: 1,
			expectedCount: 4,
			safeTop: 44,
			safeBottom: 524,
			column: { start: 336, end: 944 },
			anchorInlineCenter: 640,
			segment: { top: 244, bottom: 270 },
			unit: { top: 244, bottom: 270 },
			sentence: { top: 244, bottom: 270 },
			lineHeight: 26,
			scrollTop: 0,
			maxScrollTop: 0,
			allowScroll: false,
		});
		// below = 524 - 284 = 240px: fits hardMin(3)=224 but not hardMin(4)=272.
		expect(tight.side).toBe("below");
		expect(tight.reservedCount).toBe(3);
		expect(tight.columnTopPx).toBe(270 + ANCHOR_GAP_PX);
	});
});
