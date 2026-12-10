import "./support/dom";
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import type { ProjectedGuideCue } from "../shared/guide-types";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import {
	GuideExampleView,
	renderDefaultReadingGuide,
	renderDefaultSurfaceGuide,
	selectCardGuideDisplay,
} from "../src/notes";
import {
	type GuideDetailData,
	GuideSheetContent,
} from "../src/views/guide-sheet-view";
import { KnowledgeSettingsChecklist } from "../src/views/unit-reading-knowledge-settings";

afterEach(cleanup);

function makeCue(
	overrides: Partial<ProjectedGuideCue> & { readonly guideId: string },
): ProjectedGuideCue {
	return {
		language: "de",
		scope: "LexicalUsage",
		level: "A1",
		title: "es gibt",
		oneLiner:
			"es gibt = 'there is / there are' — always singular + Accusative.",
		locale: "en",
		surfaceOnFront: true,
		status: "New",
		...overrides,
	};
}

describe("Anti-Christmas-Tree Guide Card selection (#1418)", () => {
	test("unified precedence: active AuthoredGuide wins over usageTip and caps Card at 1 cue + overflow", () => {
		const g1 = makeCue({ guideId: "de/es-gibt", title: "es gibt" });
		const g2 = makeCue({
			guideId: "de/es-geht-um",
			title: "es geht um",
			oneLiner: "es geht um + Akk = 'it is about'.",
		});

		const plan = selectCardGuideDisplay({
			noteKind: "Reading",
			guides: [g1, g2],
			usageTip: {
				tip: "Placeholder subject",
				locale: "en",
				seeGuideId: "de/subject-expletive-es",
			},
			hasDeckTail: true,
		});
		expect(plan.kind).toBe("GuideCue");
		if (plan.kind === "GuideCue") {
			expect(plan.primary.guideId).toBe("de/es-gibt");
			expect(plan.overflow.map((g) => g.guideId)).toEqual([
				"de/es-geht-um",
			]);
		}
	});

	test("falls back to usageTip when no active Guide matches, and shows front-Card fallback when click-story dealt no Tail", () => {
		const tailOnly = makeCue({
			guideId: "de/fusion-preposition-article",
			surfaceOnFront: false,
			title: "am / im / zum",
			oneLiner: "Preposition + article contraction.",
		});

		// With a Deck Tail, non-front guides stay off the front Card, so usageTip shows.
		const withTail = selectCardGuideDisplay({
			noteKind: "Reading",
			guides: [tailOnly],
			usageTip: { tip: "Weakens commands", locale: "en" },
			hasDeckTail: true,
		});
		expect(withTail.kind).toBe("UsageTip");

		// Without a Deck Tail (click-story dealt Reading-only), non-front guides surface on front Card!
		const withoutTail = selectCardGuideDisplay({
			noteKind: "Reading",
			guides: [tailOnly],
			hasDeckTail: false,
		});
		expect(withoutTail.kind).toBe("GuideCue");
		if (withoutTail.kind === "GuideCue") {
			expect(withoutTail.primary.guideId).toBe(
				"de/fusion-preposition-article",
			);
		}
	});

	test("dismissed Guide collapses to muted info icon, while dismissed A1 Orthography hides completely on Card", () => {
		const dismissedGrammar = makeCue({
			guideId: "de/es-gibt",
			status: "Dismissed",
		});
		const iconPlan = selectCardGuideDisplay({
			noteKind: "Reading",
			guides: [dismissedGrammar],
			hasDeckTail: false,
		});
		expect(iconPlan.kind).toBe("DismissedIcon");

		const dismissedOrthoA1 = makeCue({
			guideId: "de/historical-spelling-ss-eszett",
			scope: "Orthography",
			level: "A1",
			status: "Dismissed",
		});
		const hiddenPlan = selectCardGuideDisplay({
			noteKind: "Surface",
			guides: [dismissedOrthoA1],
		});
		expect(hiddenPlan.kind).toBe("None");
	});
});

describe("Guide Block & Guide Sheet DOM rendering (#1418)", () => {
	test("Reading Card renders max-1 cue + expandable +N overflow and opens Guide Sheet on click", () => {
		const followed: unknown[] = [];
		const g1 = makeCue({ guideId: "de/es-gibt" });
		const g2 = makeCue({
			guideId: "de/sich-lassen",
			title: "sich lassen",
			oneLiner: "sich lassen + Inf = 'can be done'.",
		});

		const element = renderDefaultReadingGuide({
			noteData: {
				guides: [g1, g2],
				usageTip: {
					tip: "Should be suppressed by active Guide",
					locale: "en",
				},
			} as never,
			RouteKey: {
				language: "de",
				family: "Lexeme",
				kind: "VERB",
				noteKind: "Reading",
			},
			PresentationCapabilities: {
				presentation: "Card",
				knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
				sourceContexts: {
					items: [],
					hasMore: false,
					isLoading: false,
					error: null,
					loadMore: null,
				},
				personalAnnotation: {
					isSaving: false,
					error: null,
					save: null,
				},
				guides: { hasDeckTail: true },
				follow: (target) => followed.push(target),
			},
			Citation: (() => ({})) as never,
		});

		if (!element) throw new Error("Expected Reading Guide element");
		const view = render(element);
		expect(view.getByText(g1.oneLiner)).toBeTruthy();
		expect(view.queryByText(g2.oneLiner)).toBeNull();
		expect(
			view.queryByText("Should be suppressed by active Guide"),
		).toBeNull();

		// Expanding +1 reveals the overflow cue.
		fireEvent.click(view.getByText("+1"));
		expect(view.getByText(g2.oneLiner)).toBeTruthy();

		// Clicking the primary cue navigates to the Guide Sheet.
		fireEvent.click(view.getByText(g1.oneLiner));
		expect(followed).toEqual([{ kind: "Guide", guideId: "de/es-gibt" }]);
	});

	test("Surface Tail Card renders compact pill cue and dismissed icon re-opens Guide", () => {
		const followed: unknown[] = [];
		const active = makeCue({
			guideId: "de/fusion-preposition-article",
			title: "am / im / zum",
			oneLiner: "Preposition + article contraction.",
		});

		const pillEl = renderDefaultSurfaceGuide({
			noteData: { guides: [active] } as never,
			PresentationCapabilities: {
				presentation: "Card",
				follow: (target) => followed.push(target),
			},
			Citation: (() => ({})) as never,
		});
		if (!pillEl) throw new Error("Expected Surface Guide pill element");
		const pillView = render(pillEl);
		const cue = pillView.container.querySelector('[data-tail-pill="true"]');
		expect(cue).not.toBeNull();
		expect(pillView.getByText("am / im / zum")).toBeTruthy();
		cleanup();

		const dismissedEl = renderDefaultSurfaceGuide({
			noteData: {
				guides: [{ ...active, status: "Dismissed" }],
			} as never,
			PresentationCapabilities: {
				presentation: "Card",
				follow: (target) => followed.push(target),
			},
			Citation: (() => ({})) as never,
		});
		if (!dismissedEl)
			throw new Error("Expected dismissed Surface Guide element");
		const dismissedView = render(dismissedEl);
		const iconBtn = dismissedView.getByRole("button", {
			name: /Review dismissed guide/i,
		});
		fireEvent.click(iconBtn);
		expect(followed).toEqual([
			{ kind: "Guide", guideId: "de/fusion-preposition-article" },
		]);
	});

	test("GuideExampleView is script-safe across German sub-word, Japanese ruby, and Hebrew RTL spans", () => {
		// 1. German sub-word highlight + ungrammatical contrast
		const deView = render(
			<GuideExampleView
				language="de"
				example={{
					tokens: [
						{ text: "Es", role: "trigger" },
						{ text: "gibt", role: "trigger" },
						{ text: "einen", role: "effect" },
						{ text: "Fehler." },
					],
					literal: "it gives a mistake",
					gloss: "There is a mistake.",
					contrast: {
						tokens: [
							{ text: "Es" },
							{ text: "gibt" },
							{ text: "ein", role: "contrast" },
							{ text: "Fehler." },
						],
						gloss: "Wrong case (Nominative instead of Accusative).",
						ungrammatical: true,
					},
				}}
			/>,
		);
		expect(deView.container.querySelector('bdi[dir="ltr"]')).not.toBeNull();
		expect(deView.getByText(/lit\. “it gives a mistake”/)).toBeTruthy();
		expect(
			deView.container.querySelector('[data-ungrammatical="true"]'),
		).not.toBeNull();
		cleanup();

		// 2. Japanese <ruby> with readingMark
		const jaView = render(
			<GuideExampleView
				language="ja"
				example={{
					tokens: [
						{
							text: "食べている",
							segments: [
								{
									text: "食",
									reading: "た",
									readingMark: {
										start: 0,
										end: 1,
										role: "trigger",
									},
								},
								{ text: "べて", role: "trigger" },
								{ text: "いる", role: "effect" },
							],
						},
					],
					gloss: "is eating",
				}}
			/>,
		);
		expect(jaView.container.querySelector("ruby")).not.toBeNull();
		expect(jaView.container.querySelector("rt mark")).not.toBeNull();
		cleanup();

		// 3. Hebrew RTL: wrapped in <bdi dir="rtl">, never splits token spans, renders plainTarget
		const heView = render(
			<GuideExampleView
				language="he"
				example={{
					tokens: [
						{
							text: "כָּתַב",
							role: "trigger",
							// Even if segments were passed, RTL must NOT split them into child spans!
							segments: [
								{ text: "כָּ", role: "trigger" },
								{ text: "תַב", role: "effect" },
							],
							morphHint: {
								kind: "root",
								root: "כ-ת-ב",
								pattern: "Pa'al",
							},
						},
					],
					plainTarget: "כתב",
					gloss: "he wrote",
				}}
			/>,
		);
		const bdi = heView.container.querySelector('bdi[dir="rtl"]');
		expect(bdi).not.toBeNull();
		expect(
			heView.container.querySelectorAll("[data-guide-role]").length,
		).toBe(1);
		expect(heView.getByText("כתב")).toBeTruthy();
		expect(heView.getByText("כ-ת-ב · Pa'al")).toBeTruthy();
	});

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

		// Clicking encounter filter pill updates facet filter
		const filterBar = hubView.container.querySelector(
			'[data-slot="guide-encounter-filters"]',
		);
		expect(filterBar).not.toBeNull();
		const datFilter = filterBar?.querySelectorAll("button")[2];
		expect(datFilter?.textContent).toContain("Dat");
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

		// Heading part stays strictly single-title (never stuffs nativeTerm or level Badge inside Cover bar)
		const headingView = render(
			<GuideSheetContent
				guide={daWoGuide}
				part="heading"
				onFollowGuide={(id) => followed.push(id)}
			/>,
		);
		expect(
			headingView.getByText(
				"da- & wo- Compounds (damit, darauf, worüber)",
			),
		).toBeTruthy();
		expect(
			headingView.container.querySelector(
				'[data-slot="guide-native-term"]',
			),
		).toBeNull();
		cleanup();

		// Body renders a single non-duplicated eyebrow and Prev/Next footer instead of a 6-pill wall
		const bodyView = render(
			<GuideSheetContent
				guide={daWoGuide}
				part="body"
				onFollowGuide={(id) => followed.push(id)}
			/>,
		);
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
		fireEvent.click(
			bodyView.getByRole("button", { name: "Relative Pronouns" }),
		);
		expect(followed).toEqual(["de/relative-pronouns"]);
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
			<GuideSheetContent
				guide={accGuide}
				part="body"
				onFollowGuide={(id) => followed.push(id)}
			/>,
		);
		expect(
			paradigmView.container.querySelector(
				'[data-slot="guide-sibling-bar"]',
			),
		).not.toBeNull();
		expect(
			paradigmView.container.querySelector(
				'[data-slot="guide-sibling-footer"]',
			),
		).toBeNull();
	});

	test("KnowledgeSettingsChecklist exposes explanationLanguage selector updating settings", () => {
		const changes: unknown[] = [];
		const view = render(
			<KnowledgeSettingsChecklist
				settings={DEFAULT_KNOWLEDGE_SETTINGS}
				onChange={(next) => changes.push(next)}
			/>,
		);
		const ruBtn = view.getByRole("radio", { name: "Русский" });
		fireEvent.click(ruBtn);
		expect(changes).toEqual([
			{ ...DEFAULT_KNOWLEDGE_SETTINGS, explanationLanguage: "ru" },
		]);
	});
});
