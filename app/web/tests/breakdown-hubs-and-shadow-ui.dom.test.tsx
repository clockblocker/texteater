import "./support/dom";
import { afterEach, describe, expect, test } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import { renderNote } from "../src/notes";
import { SourceLine } from "../src/notes/universal/blocks/renderers/reading/breakdown/source-line";
import {
	HubSpokeLensContent,
	type HubSpokeLensData,
} from "../src/views/lenses/hub-spoke-lens";
import type { WorkspaceTarget } from "../src/workspace/workspace-subject";

type ReadingNote = Extract<
	NonNullable<FunctionReturnType<typeof api.readingNotes.get>>,
	{ readonly kind: "Reading" }
>;
type ShadowNote = Extract<
	NonNullable<FunctionReturnType<typeof api.shadowNotes.get>>,
	{ readonly kind: "Shadow" }
>;

afterEach(() => {
	cleanup();
});

describe("Ticket #1466: Morpheme/Root Hubs, Unmet Word Sheet & Word Family UI", () => {
	test("Upgraded HubSpokeLens renders Dual-Prefix Separable/Inseparable filter, multi-sense cards, Tier B Explain root CTA, Base word, and collapsible +N deeper fold", () => {
		let explained = 0;
		const opened: WorkspaceTarget[] = [];

		// 1. Dual-Prefix Tier A Hub (`um-`)
		const dualHub: HubSpokeLensData = {
			language: "de",
			canonicalForm: "um-",
			family: "Morpheme",
			kind: "Prefix",
			explanationLanguage: "en",
			defaultHeadedness: "rightmost",
			morphemeHeader: {
				separability: "Dual",
				gloss: "around, over, change",
				coreFunction:
					"Separable = turn/rearrange; Inseparable = surround.",
				senses: [
					{
						label: "Separable",
						gloss: "over, around, rearrange",
						coreFunction: "Stressed separable particle.",
						examples: ["umstellen", "umziehen"],
					},
					{
						label: "Inseparable",
						gloss: "surround, encircle",
						coreFunction: "Unstressed inseparable prefix.",
						examples: ["umarmen", "umgehen"],
					},
				],
				allomorphs: ["umher-"],
				examples: ["umstellen", "umarmen"],
				seeGuideId: "de:separable-verbs",
				seeGuideTitle: "Separable & Inseparable Verbs",
				showFormations: true,
			},
			formations: [
				{
					group: "Prefixed",
					formations: [
						{
							readingId: "r-umstellen" as Id<"readings">,
							canonicalForm: "umstellen",
							emojiDescription: "🔄",
							reflexive: null,
							kind: "VERB",
							gloss: "to rearrange",
							separabilityGroup: "separable",
							encounterCount: 2,
							target: {
								kind: "Reading",
								readingId: "r-umstellen" as Id<"readings">,
							},
						},
						{
							readingId: "r-umarmen" as Id<"readings">,
							canonicalForm: "umarmen",
							emojiDescription: "🤗",
							reflexive: null,
							kind: "VERB",
							gloss: "to hug",
							separabilityGroup: "inseparable",
							encounterCount: 1,
							target: {
								kind: "Reading",
								readingId: "r-umarmen" as Id<"readings">,
							},
						},
					],
				},
			],
			asHeadCount: 0,
			asModifierCount: 0,
			totalCount: 2,
			encounteredCount: 2,
		};

		const dualRender = render(
			<HubSpokeLensContent
				lens={dualHub}
				onOpenTarget={(t) => opened.push(t)}
			/>,
		);
		const dualView = within(dualRender.container);
		expect(
			dualRender.container.querySelector('[data-slot="morpheme-senses"]'),
		).toBeTruthy();
		// Hub supplies formal structure only — no canned "Examples:" list.
		expect(dualRender.container.textContent).not.toContain("Examples:");
		expect(
			dualRender.container.querySelector(
				'[data-slot="morpheme-example-links"]',
			),
		).toBeNull();
		expect(
			dualRender.container.querySelector(
				'[data-slot="morpheme-allomorphs"]',
			)?.textContent,
		).toContain("umher-");
		expect(
			dualView.getByRole("button", { name: /umstellen/ }),
		).toBeTruthy();
		expect(dualView.getByRole("button", { name: /umarmen/ })).toBeTruthy();

		fireEvent.click(dualView.getByRole("button", { name: "Separable" }));
		expect(
			dualView.getByRole("button", { name: /umstellen/ }),
		).toBeTruthy();
		expect(dualView.queryByRole("button", { name: /umarmen/ })).toBeNull();

		fireEvent.click(dualView.getByRole("button", { name: "Inseparable" }));
		expect(
			dualView.queryByRole("button", { name: /umstellen/ }),
		).toBeNull();
		expect(dualView.getByRole("button", { name: /umarmen/ })).toBeTruthy();

		// 2. Tier B Root Hub (`spann`) with Explain root CTA, Base word, Hop 1 + collapsible +1 deeper fold
		cleanup();
		const rootHub: HubSpokeLensData = {
			language: "de",
			canonicalForm: "spann",
			family: "Morpheme",
			kind: "Root",
			explanationLanguage: "en",
			rootHeader: {
				rootShadowId: "shadow-spann" as Id<"shadows">,
				storedReadings: [],
				baseLexemes: [
					{
						readingId: "r-spannen" as Id<"readings">,
						canonicalForm: "spannen",
						emojiDescription: "🪢",
						kind: "VERB",
						gloss: "to stretch, tighten",
						encounterCount: 3,
						target: {
							kind: "Reading",
							readingId: "r-spannen" as Id<"readings">,
						},
					},
				],
				rootFamilyModel: "linear-stem",
				truncatedAtDepth: 3,
			},
			formations: [
				{
					group: "Prefixed",
					formations: [
						{
							readingId: "r-entspannen" as Id<"readings">,
							canonicalForm: "entspannen",
							emojiDescription: "😌",
							reflexive: null,
							kind: "VERB",
							gloss: "to relax",
							hopDepth: 1,
							viaCanonicalForm: "spannen",
							encounterCount: 2,
							target: {
								kind: "Reading",
								readingId: "r-entspannen" as Id<"readings">,
							},
						},
					],
				},
				{
					group: "Derivations",
					formations: [
						{
							readingId: "r-entspannung" as Id<"readings">,
							canonicalForm: "Entspannung",
							emojiDescription: "🧘",
							reflexive: null,
							kind: "NOUN",
							gender: "Fem",
							gloss: "relaxation",
							hopDepth: 2,
							viaCanonicalForm: "entspannen",
							encounterCount: 1,
							target: {
								kind: "Reading",
								readingId: "r-entspannung" as Id<"readings">,
							},
						},
					],
				},
			],
			asHeadCount: 0,
			asModifierCount: 0,
			totalCount: 2,
			encounteredCount: 2,
		};

		const rootRender = render(
			<HubSpokeLensContent
				lens={rootHub}
				onOpenTarget={(t) => opened.push(t)}
				onExplainRoot={() => {
					explained += 1;
				}}
			/>,
		);
		const rootView = within(rootRender.container);
		const explainBtn = rootRender.container.querySelector(
			'[data-slot="explain-root-cta"]',
		);
		expect(explainBtn?.textContent).toContain("Explain root");
		if (explainBtn) fireEvent.click(explainBtn);
		expect(explained).toBe(1);

		expect(rootView.getByText("Base word")).toBeTruthy();
		expect(rootView.getByText("spannen")).toBeTruthy();
		expect(rootView.getByText("entspannen")).toBeTruthy();

		const deeperToggle = rootRender.container.querySelector(
			'[data-slot="root-deeper-toggle"]',
		);
		expect(deeperToggle?.textContent).toContain("+1 deeper");
		expect(deeperToggle?.getAttribute("aria-expanded")).toBe("false");
		if (deeperToggle) fireEvent.click(deeperToggle);
		expect(deeperToggle?.getAttribute("aria-expanded")).toBe("true");
		expect(
			rootRender.container
				.querySelector('[data-slot="root-tree-fold"]')
				?.getAttribute("data-open"),
		).toBe("true");
		expect(
			rootRender.container.querySelector(
				'[data-slot="root-truncation-note"]',
			)?.textContent,
		).toContain("3 derivation steps");
	});

	test("Actionable Unmet Word & Homograph Disambiguation ShadowSheet has zero LockIcons and wires Look up & Look up another CTAs", () => {
		const lookupCalls: (boolean | undefined)[] = [];
		const followed: WorkspaceTarget[] = [];

		const unmetShadow = {
			kind: "Shadow",
			target: {
				kind: "Shadow",
				shadowId: "shadow-meteorit" as Id<"shadows">,
			},
			descriptor: {
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Meteorit",
			},
			inspection: { candidates: [] },
			formations: [
				{
					group: "Compounds",
					formations: [
						{
							readingId: "r-meteoritenhagel" as Id<"readings">,
							canonicalForm: "Meteoritenhagel",
							emojiDescription: "☄️",
							reflexive: null,
							kind: "NOUN",
							gender: "Masc",
							target: {
								kind: "Reading",
								readingId:
									"r-meteoritenhagel" as Id<"readings">,
							},
						},
					],
				},
			],
			references: { page: [], continueCursor: "", isDone: true },
		} as unknown as ShadowNote;

		const unmetRender = render(
			renderNote({
				noteData: unmetShadow,
				capabilities: {
					presentation: "Sheet",
					references: {
						items: [],
						hasMore: false,
						isLoading: false,
						error: null,
						loadMore: null,
					},
					cleanup: {
						activeLocator: null,
						actionError: null,
						outcome: null,
						resolve: null,
					},
					lookup: {
						pending: false,
						error: null,
						resolve: async (opts) => {
							lookupCalls.push(opts?.forceNewSense);
						},
					},
					follow: (target) => followed.push(target),
				},
			}),
		);
		expect(unmetRender.container.innerHTML).not.toContain("lucide-lock");
		expect(unmetRender.container.textContent).toContain(
			"Used in Meteoritenhagel",
		);
		const lookupBtn = unmetRender.container.querySelector(
			'[data-slot="shadow-lookup-cta"]',
		);
		expect(lookupBtn?.textContent).toContain("Look up Meteorit");
		if (lookupBtn) fireEvent.click(lookupBtn);
		expect(lookupCalls).toEqual([undefined]);

		// Homograph Disambiguation Sheet (`See` with `der See` + `die See`)
		cleanup();
		const homographShadow = {
			...unmetShadow,
			descriptor: {
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "See",
			},
			inspection: {
				candidates: [
					{
						lemmaId: "l-der-see" as Id<"lemmas">,
						canonicalForm: "See",
						family: "Lexeme",
						kind: "NOUN",
						coreFeatures: [{ name: "gender", value: "Masc" }],
						gender: "Masc",
						emojiDescription: "🏞️",
						gloss: "lake",
						readingCount: 1,
						directReadingId: "r-der-see" as Id<"readings">,
						target: {
							kind: "Lemma",
							lemmaId: "l-der-see" as Id<"lemmas">,
						},
					},
					{
						lemmaId: "l-die-see" as Id<"lemmas">,
						canonicalForm: "See",
						family: "Lexeme",
						kind: "NOUN",
						coreFeatures: [{ name: "gender", value: "Fem" }],
						gender: "Fem",
						emojiDescription: "🌊",
						gloss: "sea, ocean",
						readingCount: 1,
						directReadingId: "r-die-see" as Id<"readings">,
						target: {
							kind: "Lemma",
							lemmaId: "l-die-see" as Id<"lemmas">,
						},
					},
				],
			},
		} as unknown as ShadowNote;

		const homographRender = render(
			renderNote({
				noteData: homographShadow,
				capabilities: {
					presentation: "Sheet",
					references: {
						items: [],
						hasMore: false,
						isLoading: false,
						error: null,
						loadMore: null,
					},
					cleanup: {
						activeLocator: null,
						actionError: null,
						outcome: null,
						resolve: null,
					},
					lookup: {
						pending: false,
						error: null,
						resolve: async (opts) => {
							lookupCalls.push(opts?.forceNewSense);
						},
					},
					follow: (target) => followed.push(target),
				},
			}),
		);
		const cards = homographRender.container.querySelectorAll(
			'[data-slot="shadow-candidate-card"]',
		);
		expect(cards).toHaveLength(2);
		expect(cards[0]?.textContent).toContain("der");
		expect(cards[0]?.textContent).toContain("lake");
		expect(cards[1]?.textContent).toContain("die");
		expect(cards[1]?.textContent).toContain("sea, ocean");
		const secondCard = cards[1];
		if (secondCard) fireEvent.click(secondCard);
		expect(followed).toEqual([
			{ kind: "Reading", readingId: "r-die-see" as Id<"readings"> },
		]);

		const anotherBtn = homographRender.container.querySelector(
			'[data-slot="shadow-lookup-another-cta"]',
		);
		expect(anotherBtn?.textContent).toContain("Look up another");
		if (anotherBtn) fireEvent.click(anotherBtn);
		expect(lookupCalls).toEqual([undefined, true]);

		// SourceLine on unmet Source also has zero LockIcons.
		cleanup();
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

	test("Reading Note promotes Formations to sibling Word family section with positional compound labels and renders quiet compound sense escape hatch", () => {
		let escaped = 0;
		const readingNote = {
			kind: "Reading",
			target: { kind: "Reading", readingId: "r-haus" as Id<"readings"> },
			reading: {
				unitKind: "Reading",
				ownerKind: "Reading",
				ownerKey: "rk-haus",
				readingId: "r-haus" as Id<"readings">,
				emojiDescription: "🏠",
				lemma: {
					unitKind: "Lemma",
					ownerKind: "Lemma",
					ownerKey: "lk-haus",
					lemmaId: "l-haus" as Id<"lemmas">,
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "Haus",
					coreFeatures: { gender: "Neut" },
				},
			},
			knowledgeState: { status: "Full", activity: "Idle" },
			personalAnnotation: "",
			knowledge: {},
			knowledgeUpdatedAt: null,
			definitionText: { state: "Absent" },
			relations: [],
			relationsTruncated: false,
			grammaticalAlternatives: [],
			pendingRelations: [],
			structuralReferences: [],
			formations: [
				{
					group: "Compounds",
					formations: [
						{
							readingId: "r-gasthaus" as Id<"readings">,
							canonicalForm: "Gasthaus",
							emojiDescription: "🏨",
							reflexive: null,
							kind: "NOUN",
							gender: "Neut",
							headRole: "head",
							target: {
								kind: "Reading",
								readingId: "r-gasthaus" as Id<"readings">,
							},
						},
						{
							readingId: "r-haustuer" as Id<"readings">,
							canonicalForm: "Haustür",
							emojiDescription: "🚪",
							reflexive: null,
							kind: "NOUN",
							gender: "Fem",
							headRole: "modifier",
							target: {
								kind: "Reading",
								readingId: "r-haustuer" as Id<"readings">,
							},
						},
					],
				},
			],
			sourceContexts: { page: [], continueCursor: "", isDone: true },
		} as unknown as ReadingNote;

		const queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, queryFn: async () => null },
			},
		});
		const { container } = render(
			<QueryClientProvider client={queryClient}>
				{renderNote({
					noteData: readingNote,
					capabilities: {
						presentation: "Sheet",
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
						compoundSenseEscape: {
							pending: false,
							error: null,
							lookupAnother: async () => {
								escaped += 1;
							},
						},
						follow: () => {},
					},
				})}
			</QueryClientProvider>,
		);

		expect(container.textContent).toContain("Word family");
		expect(container.textContent).toContain("Compounds (…Haus)");
		expect(container.textContent).toContain("Compounds (Haus…)");
		const escapeBtn = within(container).getByRole("button", {
			name: /Wrong sense\? Look up another meaning/,
		});
		fireEvent.click(escapeBtn);
		expect(escaped).toBe(1);
	});
});
