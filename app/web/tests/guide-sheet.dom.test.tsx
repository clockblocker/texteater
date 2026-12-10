import "./support/dom";
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { PresentationHostProvider } from "../src/presentation/presentation-content";
import {
	type GuideDetailData,
	GuideSheetContent,
} from "../src/views/guide-sheet-view";

afterEach(cleanup);

describe("Guide Sheet DOM rendering (#1418 + ADR 0060)", () => {
	test("GuideSheetContent renders beats, L1 contrast, related links, and Got it ✓ / Show cues again controls", () => {
		const followed: string[] = [];
		let dismissed = 0;
		let reopened = 0;

		const guide: GuideDetailData = {
			guideId: "de/es-gibt",
			language: "de",
			scope: "LexicalUsage",
			level: "A1",
			locale: "en",
			hasAnchors: true,
			title: "es gibt — 'there is / there are'",
			oneLiner: "Always singular es gibt + Accusative.",
			breadcrumb: [],
			siblings: [],
			children: [],
			encounters: [],
			personalAnnotation: "",
			beats: [
				{
					heading: "Fixed dummy subject",
					body: "The es does not refer to anything; gibt stays singular even with plurals.",
				},
			],
			examples: [
				{
					tokens: [
						{ text: "Es", role: "trigger" },
						{ text: "gibt", role: "trigger" },
						{ text: "Kaffee.", role: "effect" },
					],
					gloss: "There is coffee.",
				},
			],
			l1Contrast:
				"Unlike English 'there is/are', German never makes gibt plural.",
			relatedGuides: [
				{
					guideId: "de/subject-expletive-es",
					title: "Placeholder es",
					oneLiner: "Grammatical subject slot filler.",
					level: "A2",
				},
			],
			status: "Seen",
			seenCount: 1,
		};

		const view = render(
			<GuideSheetContent
				guide={guide}
				onFollowGuide={(id) => followed.push(id)}
				onDismiss={() => dismissed++}
				onReopen={() => reopened++}
			/>,
		);

		expect(view.getByText("Fixed dummy subject")).toBeTruthy();
		expect(view.getByText(/never makes gibt plural/)).toBeTruthy();

		fireEvent.click(view.getByText("Placeholder es"));
		expect(followed).toEqual(["de/subject-expletive-es"]);

		fireEvent.click(view.getByRole("button", { name: "Got it ✓" }));
		expect(dismissed).toBe(1);

		view.rerender(
			<GuideSheetContent
				guide={{ ...guide, status: "Dismissed" }}
				onFollowGuide={(id) => followed.push(id)}
				onDismiss={() => dismissed++}
				onReopen={() => reopened++}
			/>,
		);
		fireEvent.click(view.getByRole("button", { name: "Show cues again" }));
		expect(reopened).toBe(1);
	});

	test("Passive Feature & Category Hub sheets render breadcrumb, sibling bar, ReferenceTable, encounters, external links, personal notes, and omit Got it ✓ (ADR 0060)", () => {
		const followed: string[] = [];
		const filterChanges: (string | undefined)[] = [];

		const categoryHub: GuideDetailData = {
			guideId: "de/cat-case",
			language: "de",
			scope: "Grammar",
			locale: "en",
			hasAnchors: false,
			taxonomy: { role: "category", order: 1, nativeTerm: "Kasus" },
			title: "German Cases",
			oneLiner: "Case marks who does what to whom — mostly on articles.",
			beats: [],
			tables: [
				{
					caption: "Definite article diff matrix",
					columns: [
						{ label: "Masc", shortHeader: "M" },
						{ label: "Fem", shortHeader: "F" },
					],
					rows: [
						{
							label: "Accusative",
							targetGuideId: "de/case-acc",
							cells: [
								{
									target: {
										tokens: [
											{ text: "den", role: "effect" },
										],
									},
									emphasis: "changed",
								},
								{
									target: { tokens: [{ text: "die" }] },
									emphasis: "baseline",
								},
							],
						},
					],
					takeaway:
						"Only masculine singular shifts from Nominative to Accusative.",
				},
			],
			examples: [],
			relatedGuides: [],
			externalLinks: [
				{
					label: "Dartmouth: Cases Overview",
					url: "https://german.dartmouth.edu/grammar/cases",
					source: "Dartmouth",
					language: "en",
				},
			],
			breadcrumb: [],
			siblings: [],
			children: [
				{
					guideId: "de/case-acc",
					title: "Accusative",
					nativeTerm: "Akkusativ",
					shortCode: "Akk",
					oneLiner: "Direct object; only masculine singular changes.",
					level: "A1",
					isSecondary: false,
					encounterCount: 3,
					encounterFacet: "de:case:acc",
				},
				{
					guideId: "de/case-dat",
					title: "Dative",
					nativeTerm: "Dativ",
					shortCode: "Dat",
					oneLiner: "Recipient & location.",
					level: "A1",
					isSecondary: false,
					encounterCount: 2,
					encounterFacet: "de:case:dat",
				},
			],
			encounters: [],
			personalAnnotation:
				"Check the article before guessing the subject.",
			status: "New",
			seenCount: 0,
		};

		const hubView = render(
			<GuideSheetContent
				guide={categoryHub}
				onFollowGuide={(id) => followed.push(id)}
				onFacetFilterChange={(f) => filterChanges.push(f)}
			/>,
		);

		// Passive guide never shows proactive mastery controls or raw Grammar badge
		expect(
			hubView.container.querySelector(
				'[data-slot="guide-mastery-controls"]',
			),
		).toBeNull();
		expect(hubView.getByText("Kasus")).toBeTruthy();
		expect(hubView.getByText("Definite article diff matrix")).toBeTruthy();
		expect(hubView.getByText("Dartmouth: Cases Overview")).toBeTruthy();
		expect(hubView.getByText("Your notes & mental model")).toBeTruthy();

		// Clicking linked table row navigates to child guide
		fireEvent.click(hubView.getByRole("button", { name: "Accusative" }));
		expect(followed).toContain("de/case-acc");

		// Clicking encounter filter pill updates facet filter and exposes toggle semantics
		const filterBar = hubView.container.querySelector(
			'[data-slot="guide-encounter-filters"]',
		);
		expect(filterBar).not.toBeNull();
		expect(hubView.getByText("Seen in")).toBeTruthy();
		const datFilter = filterBar?.querySelectorAll("button")[2];
		expect(datFilter?.textContent).toContain("Dat");
		expect(datFilter?.getAttribute("data-chip-kind")).toBe("toggle");
		expect(datFilter?.getAttribute("aria-pressed")).toBe("false");
		if (datFilter) fireEvent.click(datFilter);
		expect(filterChanges).toEqual(["de:case:dat"]);
	});

	test("GuideSheetContent keeps Cover heading clean and swaps verbose multi-row sibling walls for a Prev/Next footer while keeping tight paradigm strips at top", () => {
		const followed: string[] = [];
		const daWoGuide: GuideDetailData = {
			guideId: "de/da-wo-compounds",
			language: "de",
			scope: "Grammar",
			level: "A2",
			locale: "en",
			hasAnchors: false,
			taxonomy: {
				role: "feature",
				parentId: "de/cat-pronouns-syntax",
				order: 3,
				nativeTerm: "Pronominaladverbien (da-/wo-)",
			},
			title: "da- & wo- Compounds (damit, darauf, worüber)",
			oneLiner: "Swap preposition + thing into da(r)- / wo(r)-.",
			beats: [],
			examples: [],
			relatedGuides: [],
			breadcrumb: [
				{
					guideId: "de/cat-pronouns-syntax",
					title: "Pronouns & Clause Structure",
					nativeTerm: "Pronomen & Satzbau",
				},
			],
			siblings: [
				{
					guideId: "de/personal-pronouns",
					title: "Personal Pronouns (ich / mich / mir)",
					isCurrent: false,
				},
				{
					guideId: "de/relative-pronouns",
					title: "Relative Pronouns (der / die / das — whose / which)",
					isCurrent: false,
				},
				{
					guideId: "de/da-wo-compounds",
					title: "da- & wo- Compounds (damit, darauf, worüber)",
					isCurrent: true,
				},
				{
					guideId: "de/subject-expletive-es",
					title: "Impersonal subject 'es'",
					isCurrent: false,
				},
				{
					guideId: "de/vorfeld-es",
					title: "Vorfeld-es (Position-1 placeholder)",
					isCurrent: false,
				},
				{
					guideId: "de/word-order",
					title: "Word Order (V2, Inversion & Verb-Final)",
					isCurrent: false,
				},
			],
			children: [],
			encounters: [],
			personalAnnotation: "",
			status: "New",
			seenCount: 0,
		};

		// Standalone heading stays strictly single-title (never stuffs nativeTerm or level Badge inside <header>)
		const standaloneView = render(
			<GuideSheetContent
				guide={daWoGuide}
				onFollowGuide={(id) => followed.push(id)}
			/>,
		);
		const header = standaloneView.container.querySelector("header");
		expect(header?.textContent).toBe(
			"da- & wo- Compounds (damit, darauf, worüber)",
		);
		expect(
			header?.querySelector('[data-slot="guide-native-term"]'),
		).toBeNull();
		cleanup();

		// Hosted Cover body omits duplicate header and renders a single eyebrow + Prev/Next footer instead of a 6-pill wall
		const bodyView = render(
			<PresentationHostProvider value={{ form: "cover", columnRem: 50 }}>
				<GuideSheetContent
					guide={daWoGuide}
					onFollowGuide={(id) => followed.push(id)}
				/>
			</PresentationHostProvider>,
		);
		expect(bodyView.container.querySelector("header")).toBeNull();
		expect(
			bodyView.getAllByText("Pronominaladverbien (da-/wo-)"),
		).toHaveLength(1);
		expect(
			bodyView.container.querySelector('[data-slot="guide-sibling-bar"]'),
		).toBeNull();
		const footer = bodyView.container.querySelector(
			'[data-slot="guide-sibling-footer"]',
		);
		expect(footer).not.toBeNull();
		expect(footer?.textContent).toContain("Relative Pronouns");
		expect(footer?.textContent).toContain("Impersonal subject 'es'");
		const breadcrumb = bodyView.container.querySelector(
			'[data-slot="guide-breadcrumb"]',
		);
		expect(breadcrumb?.textContent).toContain(
			"Pronouns & Clause Structure",
		);
		fireEvent.click(
			bodyView.getByRole("button", { name: "Relative Pronouns" }),
		);
		expect(followed).toEqual(["de/relative-pronouns"]);
		cleanup();

		// First sibling renders "All <localized parent title>" footer (never mixed "All Pronomen & Satzbau")
		const firstSiblingView = render(
			<PresentationHostProvider value={{ form: "cover", columnRem: 50 }}>
				<GuideSheetContent
					guide={{
						...daWoGuide,
						guideId: "de/personal-pronouns",
						siblings: daWoGuide.siblings.map((sibling, idx) => ({
							...sibling,
							isCurrent: idx === 0,
						})),
					}}
					onFollowGuide={(id) => followed.push(id)}
				/>
			</PresentationHostProvider>,
		);
		const firstFooter = firstSiblingView.container.querySelector(
			'[data-slot="guide-sibling-footer"]',
		);
		expect(firstFooter?.textContent).toContain(
			"All Pronouns & Clause Structure",
		);
		expect(firstFooter?.textContent).not.toContain(
			"All Pronomen & Satzbau",
		);
		cleanup();

		// Tight paradigm group with shortCodes renders the single-line segmented top strip and omits the footer
		const accGuide: GuideDetailData = {
			...daWoGuide,
			guideId: "de/case-acc",
			title: "Accusative (Akkusativ)",
			taxonomy: {
				role: "feature",
				parentId: "de/cat-case",
				order: 2,
				shortCode: "Akk",
				nativeTerm: "Akkusativ",
			},
			siblings: [
				{
					guideId: "de/case-nom",
					title: "Nominative",
					shortCode: "Nom",
					isCurrent: false,
				},
				{
					guideId: "de/case-acc",
					title: "Accusative",
					shortCode: "Akk",
					isCurrent: true,
				},
				{
					guideId: "de/case-dat",
					title: "Dative",
					shortCode: "Dat",
					isCurrent: false,
				},
				{
					guideId: "de/case-gen",
					title: "Genitive",
					shortCode: "Gen",
					isCurrent: false,
				},
			],
		};
		const paradigmView = render(
			<PresentationHostProvider value={{ form: "cover", columnRem: 50 }}>
				<GuideSheetContent
					guide={accGuide}
					onFollowGuide={(id) => followed.push(id)}
				/>
			</PresentationHostProvider>,
		);
		const siblingBar = paradigmView.container.querySelector(
			'[data-slot="guide-sibling-bar"]',
		);
		expect(siblingBar).not.toBeNull();
		const activeSibling = siblingBar?.querySelector(
			'[aria-current="page"]',
		);
		expect(activeSibling?.className).toContain("cursor-default");
		expect(activeSibling?.className).toContain("select-none");
		expect(
			paradigmView.container.querySelector(
				'[data-slot="guide-sibling-footer"]',
			),
		).toBeNull();
	});

	test("GuideSiblingBar and GuideSiblingFooter prev/next invoke onReplaceGuide while parent/breadcrumb/related links invoke onFollowGuide", () => {
		const followed: string[] = [];
		const replaced: string[] = [];

		const accGuide: GuideDetailData = {
			guideId: "de/case-acc",
			language: "de",
			scope: "Grammar",
			level: "A1",
			locale: "en",
			hasAnchors: false,
			taxonomy: {
				role: "feature",
				parentId: "de/cat-case",
				order: 2,
				shortCode: "Akk",
				nativeTerm: "Akkusativ",
			},
			title: "Accusative (Akkusativ)",
			oneLiner: "Direct object case.",
			beats: [],
			examples: [],
			relatedGuides: [
				{
					guideId: "de/wechselpraepositionen",
					title: "Two-way prepositions",
					oneLiner: "Wo vs Wohin.",
					level: "A2",
				},
			],
			breadcrumb: [
				{
					guideId: "de/cat-case",
					title: "Case (Kasus)",
					nativeTerm: "Kasus",
				},
			],
			siblings: [
				{
					guideId: "de/case-nom",
					title: "Nominative",
					shortCode: "Nom",
					isCurrent: false,
				},
				{
					guideId: "de/case-acc",
					title: "Accusative",
					shortCode: "Akk",
					isCurrent: true,
				},
				{
					guideId: "de/case-dat",
					title: "Dative",
					shortCode: "Dat",
					isCurrent: false,
				},
			],
			children: [],
			encounters: [],
			personalAnnotation: "",
			status: "New",
			seenCount: 0,
		};

		const barView = render(
			<PresentationHostProvider value={{ form: "cover", columnRem: 50 }}>
				<GuideSheetContent
					guide={accGuide}
					onFollowGuide={(id) => followed.push(id)}
					onReplaceGuide={(id) => replaced.push(id)}
				/>
			</PresentationHostProvider>,
		);
		fireEvent.click(barView.getByRole("button", { name: "Dat" }));
		expect(replaced).toEqual(["de/case-dat"]);
		expect(followed).toEqual([]);

		fireEvent.click(barView.getByRole("button", { name: "Case (Kasus)" }));
		fireEvent.click(barView.getByText("Two-way prepositions"));
		expect(followed).toEqual(["de/cat-case", "de/wechselpraepositionen"]);
		cleanup();

		/* Wide sibling group (>5 without shortCodes) uses GuideSiblingFooter: prev/next replace, "All <Parent>" pushes. */
		const wideSiblings = Array.from({ length: 6 }, (_, index) => ({
			guideId: `de/topic-${index}`,
			title: `Topic ${index}`,
			isCurrent: index === 0,
		}));
		const footerView = render(
			<PresentationHostProvider value={{ form: "cover", columnRem: 50 }}>
				<GuideSheetContent
					guide={{
						...accGuide,
						guideId: "de/topic-0",
						siblings: wideSiblings,
					}}
					onFollowGuide={(id) => followed.push(id)}
					onReplaceGuide={(id) => replaced.push(id)}
				/>
			</PresentationHostProvider>,
		);
		fireEvent.click(footerView.getByRole("button", { name: "Topic 1" }));
		expect(replaced).toEqual(["de/case-dat", "de/topic-1"]);
		fireEvent.click(
			footerView.getByRole("button", { name: "All Case (Kasus)" }),
		);
		expect(followed).toEqual([
			"de/cat-case",
			"de/wechselpraepositionen",
			"de/cat-case",
		]);
	});
});
