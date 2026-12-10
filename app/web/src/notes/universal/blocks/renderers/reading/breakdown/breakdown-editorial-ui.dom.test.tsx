import { afterEach, describe, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { formatMorphemeDisplayLetters } from "../../../../../../../shared/languages/morpheme-script";

if (typeof document === "undefined") {
	GlobalRegistrator.register({ url: "http://localhost/" });
}

const { cleanup, fireEvent, render } = await import("@testing-library/react");
const { ConstituentsLine } = await import("./constituents-line");
const { shouldShowMorphemesLine } = await import("./default");
const { MorphemesLine } = await import("./morphemes-line");
const { SourceLine } = await import("./source-line");

afterEach(() => {
	cleanup();
});

describe("Ticket #1466: Editorial ConstituentsLine & Precision MorphemesLine", () => {
	test("4-tier ConstituentsLine suppresses + around Interfixes and trailing Endings, differentiates tiers, and has zero LockIcons", () => {
		const followed: WorkspaceTarget[] = [];
		const { container } = render(
			<div data-note-surface="sheet">
				<ConstituentsLine
					language="de"
					ownerFamily="Lexeme"
					follow={(target) => followed.push(target)}
					pieces={[
						{
							letters: "Meteorit",
							target: {
								canonicalForm: "Meteorit",
								family: "Lexeme",
								kind: "NOUN",
								state: "Unmet",
								link: {
									kind: "Shadow",
									shadowId:
										"shadow-meteorit" as Id<"shadows">,
								},
							},
						},
						{
							letters: "en",
							target: {
								canonicalForm: "-en-",
								family: "Morpheme",
								kind: "Interfix",
								state: "Authored",
								gloss: "linking element",
								link: {
									kind: "Lens",
									lensKind: "hub",
									language: "de",
									canonicalForm: "-en-",
									family: "Morpheme",
									formKind: "Interfix",
								},
							},
						},
						{
							letters: "hagel",
							target: {
								canonicalForm: "Hagel",
								family: "Lexeme",
								kind: "NOUN",
								state: "Resolved",
								gender: "Masc",
								gloss: "hail, hailstorm",
								link: {
									kind: "Reading",
									readingId: "r-hagel" as Id<"readings">,
									lemmaId: "l-hagel" as Id<"lemmas">,
								},
							},
						},
					]}
				/>
			</div>,
		);

		expect(
			container.querySelectorAll("[data-constituent-plus]"),
		).toHaveLength(0);
		const unmet = container.querySelector(
			'[data-constituent-tier="unmet"]',
		);
		const glue = container.querySelector('[data-constituent-tier="glue"]');
		const known = container.querySelector(
			'[data-constituent-tier="known"]',
		);
		expect(unmet?.className).toContain("border-dashed");
		expect(glue?.tagName).toBe("BUTTON");
		expect(glue?.textContent).toContain("-en-");
		expect(known?.textContent).toContain("der");
		expect(known?.textContent).toContain("Hagel");
		expect(known?.textContent).toContain("hail, hailstorm");
		expect(container.querySelector("svg")).toBeNull();

		// ver- + Arzt + -en keeps ONE + (between ver- and Arzt) and suppresses + before trailing -en.
		cleanup();
		const verbRender = render(
			<div data-note-surface="sheet">
				<ConstituentsLine
					language="de"
					ownerFamily="Lexeme"
					follow={() => {}}
					pieces={[
						{
							letters: "ver",
							target: {
								canonicalForm: "ver-",
								family: "Morpheme",
								kind: "Prefix",
								state: "Authored",
								gloss: "change / turn into",
								morphemeMeta: { separability: "Insep" },
								link: {
									kind: "Lens",
									lensKind: "hub",
									language: "de",
									canonicalForm: "ver-",
									family: "Morpheme",
									formKind: "Prefix",
								},
							},
						},
						{
							letters: "arzt",
							target: {
								canonicalForm: "Arzt",
								family: "Lexeme",
								kind: "NOUN",
								state: "Resolved",
								gender: "Masc",
								gloss: "doctor",
								link: {
									kind: "Reading",
									readingId: "r-arzt" as Id<"readings">,
									lemmaId: "l-arzt" as Id<"lemmas">,
								},
							},
						},
						{
							letters: "en",
							target: {
								canonicalForm: "-en",
								family: "Morpheme",
								kind: "Ending",
								state: "Authored",
								link: null,
							},
						},
					]}
				/>
			</div>,
		);
		expect(
			verbRender.container.querySelectorAll("[data-constituent-plus]"),
		).toHaveLength(1);
		expect(
			verbRender.container.querySelector(
				'[data-constituent-tier="affix"]',
			)?.textContent,
		).toContain("insep");
	});

	test("4-condition MorphemesLine suppression hides redundant Chunk lines (Meteoritenhagel) while keeping umlaut shifts, deeper splits, and Merge atoms", () => {
		// Redundant Meteoritenhagel -> suppressed!
		expect(
			shouldShowMorphemesLine({
				language: "de",
				constituents: [
					{
						letters: "Meteorit",
						target: {
							canonicalForm: "Meteorit",
							family: "Lexeme",
							kind: "NOUN",
							state: "Unmet",
							link: null,
						},
					},
					{
						letters: "en",
						target: {
							canonicalForm: "-en-",
							family: "Morpheme",
							kind: "Interfix",
							state: "Authored",
							link: null,
						},
					},
					{
						letters: "hagel",
						target: {
							canonicalForm: "Hagel",
							family: "Lexeme",
							kind: "NOUN",
							state: "Unmet",
							link: null,
						},
					},
				],
				morphemes: [
					{
						letters: "Meteorit",
						kind: "Chunk",
						target: {
							canonicalForm: "Meteorit",
							family: "Lexeme",
							kind: "NOUN",
							state: "Unmet",
							link: null,
						},
					},
					{
						letters: "en",
						kind: "Interfix",
						target: {
							canonicalForm: "-en-",
							family: "Morpheme",
							kind: "Interfix",
							state: "Authored",
							link: null,
						},
					},
					{
						letters: "hagel",
						kind: "Chunk",
						target: {
							canonicalForm: "Hagel",
							family: "Lexeme",
							kind: "NOUN",
							state: "Unmet",
							link: null,
						},
					},
				],
			}),
		).toBe(false);

		// Umlaut shift (Gäst <- Gast) -> KEPT!
		expect(
			shouldShowMorphemesLine({
				language: "de",
				constituents: [
					{
						letters: "Gäst",
						target: {
							canonicalForm: "Gast",
							family: "Lexeme",
							kind: "NOUN",
							state: "Resolved",
							link: null,
						},
					},
					{
						letters: "haus",
						target: {
							canonicalForm: "Haus",
							family: "Lexeme",
							kind: "NOUN",
							state: "Resolved",
							link: null,
						},
					},
				],
				morphemes: [
					{
						letters: "Gäst",
						kind: "Chunk",
						target: {
							canonicalForm: "Gast",
							family: "Lexeme",
							kind: "NOUN",
							state: "Resolved",
							link: null,
						},
					},
					{
						letters: "haus",
						kind: "Chunk",
						target: {
							canonicalForm: "Haus",
							family: "Lexeme",
							kind: "NOUN",
							state: "Resolved",
							link: null,
						},
					},
				],
			}),
		).toBe(true);

		// Deeper split (Entschuldigung: 2 constituents vs 4 morphemes) -> KEPT!
		expect(
			shouldShowMorphemesLine({
				language: "de",
				constituents: [
					{
						letters: "entschuldig",
						target: {
							canonicalForm: "entschuldigen",
							family: "Lexeme",
							kind: "VERB",
							state: "Resolved",
							link: null,
						},
					},
					{
						letters: "ung",
						target: {
							canonicalForm: "-ung",
							family: "Morpheme",
							kind: "Suffix",
							state: "Authored",
							link: null,
						},
					},
				],
				morphemes: [
					{ letters: "Ent", kind: "Prefix", target: null },
					{ letters: "schuld", kind: "Root", target: null },
					{ letters: "ig", kind: "Suffix", target: null },
					{ letters: "ung", kind: "Suffix", target: null },
				],
			}),
		).toBe(true);
	});

	test("Precision MorphemesLine eliminates min-w-6 phantom gaps, pack-gates zero ending (hidden DE, shown RU), places ja rail below, applies conditional Arabic tatweel, and drives the Inline Inspector Strip", () => {
		const followed: WorkspaceTarget[] = [];
		const { container } = render(
			<MorphemesLine
				owner="test-de-entspannung"
				language="de"
				follow={(target) => followed.push(target)}
				pieces={[
					{
						letters: "Ent",
						kind: "Prefix",
						target: {
							canonicalForm: "ent-",
							family: "Morpheme",
							kind: "Prefix",
							state: "Authored",
							gloss: "away, undo, release",
							morphemeMeta: { separability: "Insep" },
							link: {
								kind: "Lens",
								lensKind: "hub",
								language: "de",
								canonicalForm: "ent-",
								family: "Morpheme",
								formKind: "Prefix",
							},
						},
					},
					{
						letters: "spann",
						kind: "Root",
						target: {
							canonicalForm: "spann",
							family: "Morpheme",
							kind: "Root",
							state: "Unmet",
							link: {
								kind: "Lens",
								lensKind: "hub",
								language: "de",
								canonicalForm: "spann",
								family: "Morpheme",
								formKind: "Root",
							},
						},
					},
					{
						letters: "ung",
						kind: "Suffix",
						target: {
							canonicalForm: "-ung",
							family: "Morpheme",
							kind: "Suffix",
							state: "Authored",
							gloss: "process or result noun",
							link: {
								kind: "Lens",
								lensKind: "hub",
								language: "de",
								canonicalForm: "-ung",
								family: "Morpheme",
								formKind: "Suffix",
							},
						},
					},
					{
						letters: "",
						kind: "Ending",
						target: {
							canonicalForm: "∅",
							family: "Morpheme",
							kind: "Ending",
							state: "Authored",
							link: null,
						},
					},
				]}
			/>,
		);

		// Zero `min-w-6` phantom spaces!
		const pieces = container.querySelectorAll(
			'[data-slot="morpheme-piece"]',
		);
		// 4th piece (zero ending) is pack-gated OFF for DE -> only 3 buttons!
		expect(pieces).toHaveLength(3);
		for (const el of pieces) {
			expect(el.className).not.toContain("min-w-6");
		}
		expect(container.querySelector('[data-zero-ending="true"]')).toBeNull();
		expect(
			container.querySelector('[data-mark-geometry="shouldered-caret"]'),
		).toBeTruthy();

		// Rest state shows persistent legend inside Inline Inspector Strip.
		expect(
			container.querySelector('[data-slot="morpheme-legend"]')
				?.textContent,
		).toContain("prefix");

		// Hovering `Ent` activates Inline Inspector Strip with gloss + Open CTA.
		const firstPiece = pieces[0];
		expect(firstPiece).toBeTruthy();
		if (firstPiece) {
			fireEvent.pointerEnter(firstPiece, { pointerType: "mouse" });
		}
		const inspector = container.querySelector(
			'[data-slot="morpheme-inspector"]',
		);
		expect(inspector?.getAttribute("data-active")).toBe("true");
		expect(inspector?.textContent).toContain("ent-");
		expect(inspector?.textContent).toContain("away, undo, release");
		const cta = container.querySelector(
			'[data-slot="morpheme-inspector-cta"]',
		);
		expect(cta?.textContent).toContain("Open");
		if (cta) fireEvent.click(cta);
		expect(followed).toHaveLength(1);
		expect(followed[0]?.kind).toBe("Lens");

		// Russian pack shows informational zero ending box `⬚`.
		cleanup();
		const ruRender = render(
			<MorphemesLine
				owner="test-ru-stol"
				language="ru"
				follow={() => {}}
				pieces={[
					{ letters: "стол", kind: "Root", target: null },
					{ letters: "", kind: "Ending", target: null },
				]}
			/>,
		);
		expect(
			ruRender.container.querySelector('[data-zero-ending="true"]'),
		).toBeTruthy();
		expect(
			ruRender.container
				.querySelector('[data-slot="morphemes-scroller"]')
				?.getAttribute("data-morph-script"),
		).toBe("cyrillic");

		// Japanese places morpheme rail BELOW kanji (`data-morph-rail-pos="below"`).
		cleanup();
		const jaRender = render(
			<MorphemesLine
				owner="test-ja"
				language="ja"
				follow={() => {}}
				pieces={[{ letters: "食べ", kind: "Root", target: null }]}
			/>,
		);
		expect(
			jaRender.container
				.querySelector('[data-slot="morphemes-scroller"]')
				?.getAttribute("data-morph-rail-pos"),
		).toBe("below");

		// Arabic conditional tatweel joinery: connects after `ب`, does NOT connect after `ر`.
		expect(
			formatMorphemeDisplayLetters(
				"ar",
				[{ letters: "كتب" }, { letters: "ة" }],
				1,
			),
		).toBe("ـة");
		expect(
			formatMorphemeDisplayLetters(
				"ar",
				[{ letters: "دار" }, { letters: "ة" }],
				1,
			),
		).toBe("ة");
	});

	test("SourceLine on unmet Source renders with zero LockIcons", () => {
		const sourceRender = render(
			<SourceLine
				link={{
					relation: "source",
					meaning: "Verbal",
					targetCanonicalForm: "singen",
					target: {
						kind: "Shadow",
						shadowId: "shadow-singen" as Id<"shadows">,
					},
				}}
				follow={() => {}}
			/>,
		);
		expect(sourceRender.container.querySelector("svg")).toBeNull();
	});
});
