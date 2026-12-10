/// <reference lib="dom" />
import { expect, type Page, test } from "@playwright/test";
import {
	cards,
	covers,
	dealBanken,
	frame,
	openBanken,
	rootedGround,
	rootedPane,
	trail,
	word,
} from "./support/workspace";

/**
 * The main app on the Compass renderer (ADR 0003, 0008): one Rooted Pane whose
 * Ground line runs Menu › Library › Scroll, spelled in the URL as its Address
 * (ADR 0015), Decks dealt by a click, Covers pushed by Links, and Workspace
 * Persistence. `workspace-history.pw.ts` walks the browser's Back and Forward.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

test("the URL spells the Ground line: the Library is its first selection and Settings sits beside it", async ({
	page,
}) => {
	await page.goto("/library");
	await expect(page).toHaveURL("/library");
	await expect(trail(page)).toHaveText(/^Library$/i);
	await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
	/* the workspace never mounts a shell sidebar */
	await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCount(
		0,
	);

	await rootedPane(page)
		.getByRole("button", { name: "Back to Menu" })
		.click();
	await expect(trail(page)).toHaveText(/^Menu$/i);
	await expect(page).toHaveURL("/menu");
	const menu = rootedPane(page).locator("[data-ground-item]");
	await expect(menu).toHaveText(["Library", "Settings"]);

	await menu.filter({ hasText: "Settings" }).click();
	await expect(trail(page)).toHaveText(/^Settings$/i);
	await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
	await expect(page).toHaveURL("/settings");

	await rootedPane(page)
		.getByRole("button", { name: "Back to Menu" })
		.click();
	await menu.filter({ hasText: "Library" }).click();
	await expect(
		page.getByRole("button", { name: "Add a text" }),
	).toBeVisible();
});

const STORAGE_KEY = "textfresser.workspace.compass.v1";

/** Pull the open Card upward past commit to expand it into a Cover (ADR 0016). */
async function pullCardUpToExpand(page: Page) {
	const open = frame(page).locator('[data-form="card"][data-place="open"]');
	const box = await open.boundingBox();
	if (!box) throw new Error("Missing Card geometry");
	const startX = box.x + box.width / 2;
	const startY = box.y + box.height / 2;
	await page.mouse.move(startX, startY);
	await page.mouse.down();
	await page.mouse.move(startX, startY - 140, { steps: 10 });
	await page.mouse.up();
}

test("an upward pull opens a Cover, and a legacy saved split comes back as its Rooted Pane", async ({
	page,
}) => {
	await openBanken(page);
	const dealt = await dealBanken(page);

	await pullCardUpToExpand(page);
	await expect(frame(page).locator("[data-deck-pane]")).toHaveCount(1);
	await expect(covers(page)).toHaveCount(1);
	await covers(page)
		.getByRole("button", { name: "Collapse back to card" })
		.click();
	await expect(cards(page)).toHaveCount(dealt);

	/* a legacy v1 split saved before single-pane collapse: the Scroll's Reading
	   Card open as a Floating Pane's Ground, and that Pane Active */
	await page.evaluate((key) => {
		const saved = JSON.parse(localStorage.getItem(key) ?? "null");
		const deck = saved?.line?.at(-1)?.deck;
		const card = deck?.cards?.[0];
		if (!card) throw new Error("The Deck did not persist.");
		localStorage.setItem(
			key,
			JSON.stringify({
				layout: {
					kind: "Split",
					id: "split-900",
					direction: "horizontal",
					children: [
						{
							kind: "Pane",
							id: "pane-1",
							line: saved.line,
							covers: saved.covers ?? [],
						},
						{
							kind: "Pane",
							id: "pane-901",
							line: [
								{
									id: "sheet-902",
									kind: "Sheet",
									presentation: card,
									deck: null,
								},
							],
							covers: [],
						},
					],
				},
				activePaneId: "pane-901",
				nextId: 903,
			}),
		);
	}, STORAGE_KEY);
	await page.reload();
	await expect(frame(page).locator("[data-deck-pane]")).toHaveCount(1);
	await expect(rootedPane(page)).toHaveCount(1);
	await expect(cards(page)).toHaveCount(dealt);
	await expect(
		word(rootedGround(page).locator('[data-slot="text-reader"]'), "Banken"),
	).toHaveAttribute("aria-pressed", "true");
});

test("Go to source pushes the Scroll as a Cover at its Sentence; Back retraces the Covers and leaves the Ground", async ({
	page,
}) => {
	await openBanken(page);
	const dealt = await dealBanken(page);

	/* the keyboard's Open: the Reading Card covers its Pane */
	await frame(page)
		.locator('[data-form="card"][data-place="open"]')
		.getByRole("button", { name: /as a Cover$/ })
		.focus();
	await page.keyboard.press("Enter");
	await expect(covers(page)).toHaveCount(1);
	const reading = covers(page).first();

	/* Go to source from its Source Context: a second Cover, the Scroll,
	   with the occurrence lit. Source Contexts are the Visitor's own
	   Encounters, so a fresh Visitor's Reading quotes only this one. */
	const banken = reading.getByRole("button", {
		name: "Banken, open in the source Text",
	});
	await expect(banken).toHaveCount(1);
	await banken.click();
	await expect(covers(page)).toHaveCount(2);
	const source = covers(page).last();
	const sourceReader = source.locator('[data-slot="text-reader"]');
	await expect(sourceReader).toBeVisible();
	await expect(word(sourceReader, "Banken")).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await expect(trail(page)).toContainText("Die Banken sind geöffnet.");

	/* Back closes the Link's Cover, then collapses the Reading to its Card */
	await source.getByRole("button", { name: "Close cover" }).click();
	await expect(covers(page)).toHaveCount(1);
	await covers(page)
		.first()
		.getByRole("button", { name: "Collapse back to card" })
		.click();
	await expect(covers(page)).toHaveCount(0);
	await expect(cards(page)).toHaveCount(dealt);
	await expect(
		rootedGround(page).locator('[data-slot="text-reader"]'),
	).toBeVisible();

	/* Escape sweeps the Deck; the Ground's Back steps down to the Library */
	await page.keyboard.press("Escape");
	await expect(cards(page)).toHaveCount(0);
	await rootedPane(page)
		.getByRole("button", { name: "Back to Library" })
		.click();
	await expect(trail(page)).toHaveText(/^Library$/i);
});

test("the Scroll's Segments stay hoverable after a dismissive click sweeps the Deck", async ({
	page,
}) => {
	const reader = await openBanken(page);
	await dealBanken(page);
	const pane = await rootedPane(page).boundingBox();
	if (!pane) throw new Error("Missing Pane geometry");
	await page.mouse.click(pane.x + 24, pane.y + pane.height * 0.75, {
		delay: 100,
	});
	await expect(cards(page)).toHaveCount(0);
	await expect(word(reader, "Banken")).toHaveAttribute(
		"aria-pressed",
		"false",
	);
	for (const text of ["Banken", "geöffnet", "Morgen", "geschlossen"]) {
		const segment = word(reader, text);
		const box = await segment.boundingBox();
		if (!box) throw new Error(`Missing geometry for ${text}`);
		const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
		await page.mouse.move(point.x, point.y, { steps: 6 });
		await expect
			.poll(() =>
				page.evaluate(({ x, y }) => {
					const target = document.elementFromPoint(x, y);
					return target ? getComputedStyle(target).cursor : null;
				}, point),
			)
			.toBe("pointer");
		await expect(segment).toHaveCSS("text-decoration-line", "underline");
	}
});
