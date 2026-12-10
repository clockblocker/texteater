import { describe, expect, test } from "bun:test";
import {
	type Box,
	cardHeightPx,
	deckColumnIn,
	deckPlacements,
	deckSlots,
	HEADER_REM,
	Z,
} from "./geometry";
import { type Placement, placementBox } from "./placement";

const REM = 16;
const OPEN_SCALE = 1.05;
const FRAME: Box = { left: 100, top: 50, width: 1200, height: 900 };
const boxIn = (placement: Placement) => placementBox(placement, FRAME, REM);

describe("deckSlots", () => {
	const cards = ["a", "b", "c", "d", "e"].map((id) => ({
		id,
		subject: id,
	}));
	const slotsOf = (frontId: string | null) =>
		deckSlots(cards, frontId, OPEN_SCALE);

	test("Cards are drawn last in rank first", () => {
		expect(slotsOf("c").map((slot) => slot.card.id)).toEqual([
			"e",
			"d",
			"c",
			"b",
			"a",
		]);
	});

	test("the front Card is open, those drawn before it fold above it and the rest below", () => {
		expect(slotsOf("c").map((slot) => slot.place)).toEqual([
			"above",
			"above",
			"open",
			"below",
			"below",
		]);
		expect(slotsOf("e").map((slot) => slot.place)).toEqual([
			"open",
			"below",
			"below",
			"below",
			"below",
		]);
	});

	test("a front id that names no Card opens the first in rank", () => {
		for (const frontId of [null, "gone"])
			expect(slotsOf(frontId).map((slot) => slot.place)).toEqual([
				"above",
				"above",
				"above",
				"above",
				"open",
			]);
	});

	test("slots sit one Heading row apart in the Deck's column, each as tall as the front Card", () => {
		const column = deckColumnIn(FRAME, REM, OPEN_SCALE);
		expect(slotsOf("c").map((slot) => boxIn(slot.placement))).toEqual(
			cards.map((_, index) => ({
				left: column.left,
				top: column.top + index * HEADER_REM * REM,
				width: column.width,
				height: cardHeightPx(5, REM, column.height),
			})),
		);
	});

	test("a Deck's places by count match deckSlots", () => {
		expect(deckPlacements(5, OPEN_SCALE)).toEqual(
			slotsOf("c").map((slot) => slot.placement),
		);
		expect(
			deckPlacements(2, OPEN_SCALE, 3).map((placement) =>
				boxIn(placement),
			),
		).toEqual(
			deckSlots(cards.slice(0, 2), null, OPEN_SCALE, 3).map((slot) =>
				boxIn(slot.placement),
			),
		);
		expect(deckPlacements(0, OPEN_SCALE)).toEqual([]);
	});

	test("z rises toward the open Card from both sides, and the open Card is over all", () => {
		const z = slotsOf("c").map((slot) => slot.z);
		expect(z).toEqual([
			Z.deck + 7,
			Z.deck + 8,
			Z.deck + 9,
			Z.deck + 8,
			Z.deck + 7,
		]);
		const front = slotsOf("d").map((slot) => slot.z);
		expect(front[1]).toBe(Math.max(...front));
	});

	describe.each([11, 25])("in a Deck of %i Cards", (count) => {
		const many = Array.from({ length: count }, (_, index) => ({
			id: `card-${index.toString()}`,
			subject: index.toString(),
		}));
		const frontIds = [null, ...many.map((card) => card.id)];

		test("every folded Card stays at or above Z.deck and below the open Card", () => {
			for (const frontId of frontIds) {
				const slots = deckSlots(many, frontId, OPEN_SCALE);
				const open = slots.find((slot) => slot.place === "open");
				for (const slot of slots) {
					expect(slot.z).toBeGreaterThanOrEqual(Z.deck);
					if (slot !== open)
						expect(slot.z).toBeLessThan(open?.z ?? 0);
				}
			}
		});

		test("of two folded Cards that overlap, the one nearer the open Card is over", () => {
			for (const frontId of frontIds) {
				const slots = deckSlots(many, frontId, OPEN_SCALE);
				const openAt = slots.findIndex((slot) => slot.place === "open");
				slots.forEach((a, i) => {
					slots.forEach((b, j) => {
						const [boxA, boxB] = [a, b].map((slot) =>
							boxIn(slot.placement),
						) as [Box, Box];
						const overlap =
							boxA.top < boxB.top + boxB.height &&
							boxB.top < boxA.top + boxA.height;
						if (
							i !== j &&
							overlap &&
							Math.abs(i - openAt) < Math.abs(j - openAt)
						)
							expect(a.z).toBeGreaterThan(b.z);
					});
				});
			}
		});
	});

	test("an empty Deck has no slots and a custom top starts at its own top", () => {
		expect(deckSlots([], null, OPEN_SCALE)).toEqual([]);
		const [first] = deckSlots(cards, null, OPEN_SCALE, 1);
		expect(first && boxIn(first.placement).top).toBe(50 + REM);
	});

	test("reservedCount locks Card height and anchors the open front Card on side 'above'", () => {
		const above1 = deckSlots(cards.slice(0, 1), null, 1, {
			reservedCount: 4,
			side: "above",
		});
		const above3 = deckSlots(cards.slice(0, 3), null, 1, {
			reservedCount: 4,
			side: "above",
		});
		const front1 = above1.find((slot) => slot.place === "open");
		const front3 = above3.find((slot) => slot.place === "open");
		if (!front1 || !front3) throw new Error("Expected open slots");
		expect(boxIn(front1.placement)).toEqual(boxIn(front3.placement));
		expect(boxIn(front1.placement).height).toBe(cardHeightPx(4, REM));
		const col1 = deckColumnIn(FRAME, REM, 1, {
			count: 1,
			reservedCount: 4,
			side: "above",
		});
		expect(col1.top).toBe(boxIn(front1.placement).top);
		expect(col1.height).toBe(cardHeightPx(4, REM));

		const below1 = deckSlots(cards.slice(0, 1), null, 1, {
			reservedCount: 4,
			side: "below",
		});
		const below3 = deckSlots(cards.slice(0, 3), null, 1, {
			reservedCount: 4,
			side: "below",
		});
		expect(below1[0] && boxIn(below1[0].placement).height).toBe(
			below3[2] && boxIn(below3[2].placement).height,
		);
		const over = deckSlots(cards, null, 1, {
			reservedCount: 2,
			side: "above",
		});
		expect(over[0] && boxIn(over[0].placement).top).toBe(
			deckColumnIn(FRAME, REM, 1).top,
		);
	});
});
