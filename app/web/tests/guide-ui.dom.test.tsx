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
import { GuideReferenceTablesSection } from "../src/views/guide-sheet-sections";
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

	test("Closed-class UsageTip Card renders prose + live Whisper-Chrome utility strip with localized labels", () => {
		const followed: unknown[] = [];
		const element = renderDefaultReadingGuide({
			noteData: {
				guides: [],
				usageTip: {
					tip: "Replaces 'an' + a thing ('on/for it'), or points forward to a following 'dass' / 'zu' clause.",
					locale: "en",
					seeGuideId: "de/correlates",
					seeGuideTitle: "Clausal correlates",
					seeGuideSubtitle: "es / da- + dass / zu",
				},
			} as never,
			RouteKey: {
				language: "de",
				family: "Lexeme",
				kind: "ADV",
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
				guides: { hasDeckTail: false },
				follow: (target) => followed.push(target),
			},
			Citation: (() => ({})) as never,
		});

		if (!element) throw new Error("Expected UsageTip element");
		const view = render(element);
		const section = view.container.querySelector(
			'[data-block-kind="guide"][data-guide-kind="usage-tip"]',
		);
		expect(section).not.toBeNull();
		const strip = view.container.querySelector(
			'[data-slot="guide-usage-strip"]',
		);
		expect(strip).not.toBeNull();
		expect(strip?.getAttribute("data-deck-interactive")).toBe("true");
		expect(strip?.className).not.toContain("underline");
		expect(view.getByText("Clausal correlates")).toBeTruthy();
		expect(view.getByText("es / da- + dass / zu")).toBeTruthy();
		if (strip) fireEvent.click(strip);
		expect(followed).toEqual([{ kind: "Guide", guideId: "de/correlates" }]);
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

	test("GuideExampleView and GuideReferenceTablesSection render grammatical gender role classes and table tones", () => {
		const exampleView = render(
			<GuideExampleView
				language="de"
				example={{
					tokens: [
						{ text: "die", role: "feminine" },
						{
							text: "Meinung,",
							segments: [
								{ text: "Mein" },
								{ text: "ung", role: "feminine" },
								{ text: "," },
							],
						},
						{ text: "das", role: "neuter" },
						{
							text: "Mädchen,",
							segments: [
								{ text: "Mäd" },
								{ text: "chen", role: "neuter" },
								{ text: "," },
							],
						},
						{ text: "der", role: "masculine" },
						{
							text: "Frühling",
							segments: [
								{ text: "Früh" },
								{ text: "ling", role: "masculine" },
							],
						},
						{ text: "de", role: "common" },
					],
					gloss: "gendered examples",
				}}
			/>,
		);
		const femSpans = exampleView.container.querySelectorAll(
			'[data-guide-role="feminine"]',
		);
		expect(femSpans).toHaveLength(2);
		expect(femSpans[0]?.className).toContain("text-guide-fem-ink");
		expect(femSpans[0]?.className).toContain("bg-guide-fem-bg");
		const neutSpans = exampleView.container.querySelectorAll(
			'[data-guide-role="neuter"]',
		);
		expect(neutSpans).toHaveLength(2);
		expect(neutSpans[0]?.className).toContain("text-guide-neut-ink");
		const mascSpans = exampleView.container.querySelectorAll(
			'[data-guide-role="masculine"]',
		);
		expect(mascSpans).toHaveLength(2);
		expect(mascSpans[0]?.className).toContain("text-guide-masc-ink");
		const commSpans = exampleView.container.querySelectorAll(
			'[data-guide-role="common"]',
		);
		expect(commSpans).toHaveLength(1);
		expect(commSpans[0]?.className).toContain("text-guide-comm-ink");
		cleanup();

		const tableView = render(
			<GuideReferenceTablesSection
				language="de"
				onFollowGuide={() => {}}
				tables={[
					{
						id: "de-gender-signals",
						caption: "Gender signals",
						columns: [
							{ label: "M", tone: "masculine" },
							{ label: "F", tone: "feminine" },
							{ label: "N", tone: "neuter" },
						],
						rows: [
							{
								label: "der (Masc)",
								tone: "masculine",
								cells: [
									{
										target: {
											tokens: [
												{
													text: "-ling",
													role: "masculine",
												},
											],
										},
										emphasis: "masculine",
									},
									{
										target: {
											tokens: [
												{
													text: "-ung",
													role: "feminine",
												},
											],
										},
										emphasis: "feminine",
									},
									{
										target: {
											tokens: [
												{
													text: "-chen",
													role: "neuter",
												},
											],
										},
										emphasis: "neuter",
									},
								],
							},
						],
					},
				]}
			/>,
		);
		expect(
			tableView.container.querySelector(
				'th[data-column-tone="masculine"]',
			)?.className,
		).toContain("text-guide-masc-ink");
		expect(
			tableView.container.querySelector('th[data-column-tone="feminine"]')
				?.className,
		).toContain("text-guide-fem-ink");
		expect(
			tableView.container.querySelector('th[data-column-tone="neuter"]')
				?.className,
		).toContain("text-guide-neut-ink");
		expect(
			tableView.container.querySelector('th[data-row-tone="masculine"]')
				?.className,
		).toContain("text-guide-masc-ink");
		expect(
			tableView.container.querySelector('td[data-emphasis="masculine"]')
				?.className,
		).toContain("bg-guide-masc-bg");
		expect(
			tableView.container.querySelector('td[data-emphasis="feminine"]')
				?.className,
		).toContain("bg-guide-fem-bg");
		expect(
			tableView.container.querySelector('td[data-emphasis="neuter"]')
				?.className,
		).toContain("bg-guide-neut-bg");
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
