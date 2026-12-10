import "./support/dom";
import { afterEach, describe, expect, test } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	waitFor,
	within,
} from "@testing-library/react";
import { createWorkspace, findPane, workspaceReducer } from "compass";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import { DEFAULT_DE_READING_LANGUAGE_LAYOUT } from "../shared/reading-block-layout";
import { renderNote } from "../src/notes";
import {
	CompactMatrixLensContent,
	type MatrixLensData,
} from "../src/views/lenses/compact-matrix-lens";
import {
	type ComparativeLensData,
	ComparativeTableLensContent,
} from "../src/views/lenses/comparative-table-lens";
import {
	type FacetedLensData,
	FacetedTableLensContent,
} from "../src/views/lenses/faceted-table-lens";
import {
	HubSpokeLensContent,
	type HubSpokeLensData,
} from "../src/views/lenses/hub-spoke-lens";
import {
	type LensCatalogData,
	LensesHomeContent,
} from "../src/views/lenses/lenses-home-view";
import { LENSES } from "../src/workspace/application-menu";
import {
	addressOf,
	openAddress,
	targetOf,
} from "../src/workspace/workspace-address";
import type {
	WorkspaceSubject,
	WorkspaceTarget,
} from "../src/workspace/workspace-subject";

type ReadingNote = Extract<
	NonNullable<FunctionReturnType<typeof api.readingNotes.get>>,
	{ readonly kind: "Reading" }
>;

afterEach(() => {
	cleanup();
});

function buildRichReadingNote(): ReadingNote {
	return {
		kind: "Reading",
		target: {
			kind: "Reading",
			readingId: "reading-stellen" as Id<"readings">,
		},
		reading: {
			unitKind: "Reading",
			ownerKind: "Reading",
			ownerKey: "rk-stellen",
			readingId: "reading-stellen" as Id<"readings">,
			emojiDescription: "📍",
			lemma: {
				unitKind: "Lemma",
				ownerKind: "Lemma",
				ownerKey: "lk-stellen",
				lemmaId: "lemma-stellen" as Id<"lemmas">,
				language: "de",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "stellen",
				coreFeatures: { hasSepPrefix: null },
			},
		},
		knowledgeState: { status: "Full", activity: "Idle" },
		personalAnnotation: "",
		knowledge: {
			translations: { en: [[{ kind: "Text", text: "to put upright" }]] },
			definition: "Etwas aufrecht an einen Platz bringen.",
			register: "Formal",
			attitude: "Jocular",
			variety: ["DE", "AT"],
			valency: [
				[
					{
						kind: "Preposition",
						preposition: {
							unitKind: "Lemma",
							language: "de",
							family: "Lexeme",
							kind: "ADP",
							canonicalForm: "auf",
							coreFeatures: {},
						},
						governedCase: "Acc",
					},
					{ kind: "Case", governedCase: "Dat" },
				],
			],
		},
		knowledgeUpdatedAt: 1,
		definitionText: { state: "Plain" },
		relations: [
			{
				relation: "causativeOf",
				targetCanonicalForm: "stehen",
				targetReflexive: null,
				provenance: "direct",
				target: {
					kind: "Reading",
					readingId: "reading-stehen" as Id<"readings">,
				},
				targetReadingId: "reading-stehen" as Id<"readings">,
				targetEmojiDescription: "🧍",
				targetGloss: "to stand",
				targetRegister: "Neutral",
				encounterCount: 3,
				isEncountered: true,
				tier: "tier1",
			},
			{
				relation: "synonym",
				targetCanonicalForm: "platzieren",
				targetReflexive: null,
				provenance: "direct",
				target: {
					kind: "Reading",
					readingId: "reading-platzieren" as Id<"readings">,
				},
				targetReadingId: "reading-platzieren" as Id<"readings">,
				targetEmojiDescription: "🎯",
				targetGloss: "to position",
				targetRegister: "Formal",
				targetAttitude: "Pejorative",
				targetVariety: ["AT", "CH"],
				encounterCount: 0,
				isEncountered: false,
				tier: "tier2",
			},
		],
		relationsTruncated: false,
		grammaticalAlternatives: [
			{
				feature: "case",
				readingKey: "rk-alt",
				canonicalForm: "dem",
			},
		],
		pendingRelations: [
			{
				locatorKey: "pending-tier1",
				relation: "causativeOf",
				targetCanonicalForm: "liegen",
				targetFamily: "Lexeme",
				targetKind: "VERB",
				displayFormHint: "liegen",
				senseGlossHint: "to lie flat",
				tier: "tier1",
				target: {
					kind: "Shadow",
					shadowId: "shadow-liegen" as Id<"shadows">,
				},
			},
			{
				locatorKey: "pending-tier2",
				relation: "antonym",
				targetCanonicalForm: "entfernen",
				targetFamily: "Lexeme",
				targetKind: "VERB",
				displayFormHint: "entfernen",
				senseGlossHint: "to remove",
				tier: "tier2",
				target: {
					kind: "Shadow",
					shadowId: "shadow-entfernen" as Id<"shadows">,
				},
			},
		],
		formations: [
			{
				group: "Compounds",
				formations: [
					{
						readingId: "reading-ausstellen" as Id<"readings">,
						canonicalForm: "ausstellen",
						emojiDescription: "🖼️",
						reflexive: null,
						kind: "VERB",
						gloss: "to exhibit",
						headRole: "head",
						encounterCount: 2,
						target: {
							kind: "Reading",
							readingId: "reading-ausstellen" as Id<"readings">,
						},
					},
					{
						readingId: "reading-stellplatz" as Id<"readings">,
						canonicalForm: "Stellplatz",
						emojiDescription: "🅿️",
						reflexive: null,
						kind: "NOUN",
						gender: "Masc",
						gloss: "parking space",
						headRole: "modifier",
						encounterCount: 1,
						target: {
							kind: "Reading",
							readingId: "reading-stellplatz" as Id<"readings">,
						},
					},
				],
			},
		],
		structuralReferences: [],
		sourceContexts: {
			page: [],
			continueCursor: "",
			isDone: true,
		},
	} as unknown as ReadingNote;
}

describe("ADR 0059 workspace Lens URLs", () => {
	test("round-trips /lenses and all four Lens Cover paths cleanly", () => {
		const paths = [
			"/lenses",
			"/lenses/lens/faceted/de/konnektoren",
			"/lenses/lens/faceted/de/government/de%3Aprep%3Aauf%2BAcc",
			"/lenses/lens/matrix/de/pronominaladverbien",
			"/lenses/lens/matrix/de/de-posture-motion",
			"/lenses/lens/comparative/de/causativeOf",
			"/lenses/lens/hub/de/ver-",
		];
		const base = workspaceReducer(createWorkspace<WorkspaceSubject>(), {
			type: "StepUp",
			paneId: "pane-1",
			to: { kind: "MenuItem", item: LENSES },
		});
		for (const path of paths) {
			const parsed = targetOf(path);
			expect(parsed).not.toBeNull();
			const next = openAddress(base, path);
			const pane = findPane(next.layout, next.activePaneId);
			expect(pane ? addressOf(pane) : null).toBe(path);
		}
	});
});

describe("ADR 0059 Reading Note rich Relations, Formations, and Valency pivots", () => {
	test("renders human relation groups, pragmatic pills, encounter badges, Tier-2 collapse, visible alternative feature, Reading formations, and Valency pivots", async () => {
		const followed: WorkspaceTarget[] = [];
		const note = buildRichReadingNote();
		const queryClient = new QueryClient({
			defaultOptions: {
				queries: {
					retry: false,
					queryFn: async () => DEFAULT_DE_READING_LANGUAGE_LAYOUT,
				},
			},
		});
		const { container } = render(
			<QueryClientProvider client={queryClient}>
				{renderNote({
					noteData: note,
					capabilities: {
						presentation: "Sheet",
						knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
						grammaticalAlternatives: {
							follow: async () => {},
							pending: false,
							error: null,
						},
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
						follow: (target) => followed.push(target),
					},
				})}
			</QueryClientProvider>,
		);
		const view = within(container);

		// Reading header renders non-neutral pragmatics on the Reading itself.
		await waitFor(() => expect(view.getByText("jocular")).toBeTruthy());
		expect(view.getByText("DE · AT")).toBeTruthy();

		// Human headings and enriched target metadata (omitting Neutral register on stehen).
		expect(view.getByText("Causative of")).toBeTruthy();
		expect(view.getByText("Synonyms")).toBeTruthy();
		expect(view.getByText("to stand")).toBeTruthy();
		expect(view.getByText("3×")).toBeTruthy();
		expect(view.getByText("to position")).toBeTruthy();
		expect(view.getByText("pejorative")).toBeTruthy();
		expect(view.getByText("AT · CH")).toBeTruthy();
		expect(view.queryByText("neutral")).toBeNull();

		// Tier-1 pending shadow is visible immediately; Tier-2 pending shadow is collapsed behind toggle.
		expect(view.getByText("liegen")).toBeTruthy();
		expect(view.getByText("to lie flat")).toBeTruthy();
		expect(view.queryByText("entfernen")).toBeNull();

		const toggle = view.getByRole("button", { name: /Show unmet gaps/ });
		fireEvent.click(toggle);
		expect(view.getByText("entfernen")).toBeTruthy();
		expect(view.getByText("to remove")).toBeTruthy();

		// Grammatical alternative feature caption is visible (no sr-only).
		const caseCaption = view.getByText("· case");
		expect(caseCaption.className).not.toContain("sr-only");

		// Reading-level Formations split As head / As modifier and open Hub-Spoke Lens.
		expect(view.getByText(/Compounds \(as head\)/)).toBeTruthy();
		expect(view.getByText(/Compounds \(as modifier\)/)).toBeTruthy();
		fireEvent.click(view.getByRole("button", { name: /Open family lens/ }));
		expect(followed.at(-1)).toEqual({
			kind: "Lens",
			lensKind: "hub",
			language: "de",
			canonicalForm: "stellen",
			family: "Lexeme",
			formKind: "VERB",
		});

		// Valency Government pivot chip opens Government Faceted Lens filtered to auf + Acc.
		fireEvent.click(view.getByRole("button", { name: /auf \+ Acc/ }));
		expect(followed.at(-1)).toEqual({
			kind: "Lens",
			lensKind: "faceted",
			language: "de",
			lensId: "government",
			facetKey: "de:prep:auf+Acc",
		});
	});
});

describe("ADR 0059 Polymorphic Lens Sheets", () => {
	test("LensesHomeContent dispatches catalog cards, government facets, and morpheme hubs", () => {
		const opened: WorkspaceTarget[] = [];
		const catalog: LensCatalogData = {
			language: "de",
			explanationLanguage: "en",
			closedClass: [
				{
					id: "konnektoren",
					lensKind: "faceted",
					title: "Konnektoren",
					subtitle: "Connectors by relation and clause order.",
					encounteredCount: 4,
					totalCount: 58,
					badge: "Table",
				},
			],
			openMatrices: [
				{
					id: "de-posture-motion",
					lensKind: "matrix",
					title: "stellen · stehen · legen · liegen · sitzen",
					subtitle: "Posture verb prefix grid.",
					encounteredCount: 2,
					totalCount: 25,
					badge: "Matrix",
				},
			],
			governmentFacets: [
				{
					facetKey: "de:prep:auf+Acc",
					facetKind: "PrepositionCase",
					label: "auf + Acc",
					readingCount: 6,
					sampleForms: ["warten", "achten"],
				},
			],
			morphemeHubs: [
				{
					morphemeKey: "de:ver-",
					canonicalForm: "ver-",
					kind: "Prefix",
					separability: "Insep",
					gloss: "change, completion, or going astray",
					examples: ["verstehen", "vergessen"],
				},
			],
			comparativeAxes: [
				{
					id: "causativeOf",
					lensKind: "comparative",
					title: "Causative ↔ Base",
					subtitle: "Transitive vs intransitive verb pairs.",
					encounteredCount: 1,
					totalCount: 3,
					param: "causativeOf",
				},
			],
		};
		const { container } = render(
			<LensesHomeContent
				catalog={catalog}
				language="de"
				onLanguageChange={() => {}}
				onOpenLens={(target) => opened.push(target)}
			/>,
		);
		const view = within(container);
		fireEvent.click(view.getByText("Konnektoren"));
		fireEvent.click(view.getByText("auf + Acc"));
		fireEvent.click(view.getByText("ver-"));
		expect(opened).toEqual([
			{
				kind: "Lens",
				lensKind: "faceted",
				language: "de",
				lensId: "konnektoren",
			},
			{
				kind: "Lens",
				lensKind: "faceted",
				language: "de",
				lensId: "government",
				facetKey: "de:prep:auf+Acc",
			},
			{
				kind: "Lens",
				lensKind: "hub",
				language: "de",
				canonicalForm: "ver-",
				family: "Morpheme",
				formKind: "Prefix",
			},
		]);
	});

	test("FacetedTableLensContent filters by facet chips and search query", () => {
		const lens: FacetedLensData = {
			lensId: "konnektoren",
			title: "Konnektoren",
			subtitle: "German connectors.",
			explanationLanguage: "en",
			columns: [
				{
					key: "discourseRelation",
					label: "Relation",
					values: ["Causal", "Concessive"],
				},
				{
					key: "clauseOrder",
					label: "Word order",
					values: ["VerbFinal", "V2Inversion"],
				},
			],
			rows: [
				{
					rowKey: "weil",
					readingKey: "rk-weil",
					canonicalForm: "weil",
					displayForm: "weil",
					kind: "SCONJ",
					gloss: "because",
					facets: {
						discourseRelation: ["Causal"],
						clauseOrder: ["VerbFinal"],
					},
					pragmatics: { register: "Neutral" },
					encounterCount: 4,
					isEncountered: true,
					isAuthored: true,
				},
				{
					rowKey: "trotzdem",
					readingKey: "rk-trotzdem",
					canonicalForm: "trotzdem",
					displayForm: "trotzdem",
					kind: "ADV",
					gloss: "nevertheless",
					facets: {
						discourseRelation: ["Concessive"],
						clauseOrder: ["V2Inversion"],
					},
					pragmatics: { register: "Neutral" },
					encounterCount: 0,
					isEncountered: false,
					isAuthored: true,
				},
			],
			encounteredCount: 1,
			totalCount: 2,
		};
		const { container } = render(
			<FacetedTableLensContent
				lens={lens}
				showUnmetGaps
				onToggleUnmetGaps={() => {}}
				onOpenRow={() => {}}
				onFollowGuide={() => {}}
			/>,
		);
		const view = within(container);
		expect(view.getByText("weil")).toBeTruthy();
		expect(view.getByText("trotzdem")).toBeTruthy();

		fireEvent.click(view.getByRole("button", { name: "Concessive" }));
		expect(view.queryByText("weil")).toBeNull();
		expect(view.getByText("trotzdem")).toBeTruthy();
	});

	test("CompactMatrixLensContent renders Sep/Insep badges, sense counts, and dimmed gaps", () => {
		const lens: MatrixLensData = {
			lensId: "de-posture-motion",
			title: "Posture & Placement Verbs",
			subtitle: "Prefix × base verb matrix.",
			explanationLanguage: "en",
			columnHeaders: [{ key: "stellen", label: "stellen" }],
			rows: [
				{
					rowKey: "um-",
					label: "um-",
					sublabel: "around / change",
					cells: [
						{
							columnKey: "stellen",
							chips: [
								{
									chipKey: "umstellen-sep",
									displayForm: "um|stellen",
									canonicalForm: "umstellen",
									gloss: "to rearrange",
									separability: "Sep",
									senseCount: 2,
									encounterCount: 1,
									isEncountered: true,
									isAuthored: false,
									pragmatics: {},
								},
								{
									chipKey: "umstellen-insep",
									displayForm: "umstellen",
									canonicalForm: "umstellen",
									gloss: "to surround",
									separability: "Insep",
									senseCount: 1,
									encounterCount: 0,
									isEncountered: false,
									isAuthored: false,
									pragmatics: {},
								},
							],
						},
					],
				},
			],
			encounteredCount: 1,
			totalCount: 2,
		};
		const { container } = render(
			<CompactMatrixLensContent
				lens={lens}
				showUnmetGaps
				onToggleUnmetGaps={() => {}}
				onOpenChip={() => {}}
			/>,
		);
		const view = within(container);
		expect(view.getByText("Sep")).toBeTruthy();
		expect(view.getByText("Insep")).toBeTruthy();
		expect(view.getByText("+1")).toBeTruthy();
	});

	test("ComparativeTableLensContent and HubSpokeLensContent render pairs, Compare action, and role filter", () => {
		const compared: [string, string][] = [];
		const comparative: ComparativeLensData = {
			axis: "causativeOf",
			title: "Causative ↔ Base",
			subtitle: "Valence pairs.",
			leftHeader: "Causative",
			rightHeader: "Base",
			pairs: [
				{
					pairKey: "stellen:stehen",
					left: {
						readingId: "r-stellen" as Id<"readings">,
						canonicalForm: "stellen",
						kind: "VERB",
						gloss: "to place upright",
						pragmatics: {},
						encounterCount: 2,
						isEncountered: true,
					},
					right: {
						readingId: "r-stehen" as Id<"readings">,
						canonicalForm: "stehen",
						kind: "VERB",
						gloss: "to stand",
						pragmatics: {},
						encounterCount: 3,
						isEncountered: true,
					},
					bothEncountered: true,
				},
			],
			encounteredCount: 1,
			totalCount: 1,
		};
		const compRender = render(
			<ComparativeTableLensContent
				lens={comparative}
				showUnmetGaps
				onToggleUnmetGaps={() => {}}
				onSelectAxis={() => {}}
				onOpenEndpoint={() => {}}
				onComparePair={(l, r) => compared.push([l, r])}
			/>,
		);
		fireEvent.click(
			within(compRender.container).getByRole("button", {
				name: /Compare/,
			}),
		);
		expect(compared).toEqual([["r-stellen", "r-stehen"]]);

		const hub: HubSpokeLensData = {
			language: "de",
			canonicalForm: "ver-",
			family: "Morpheme",
			kind: "Prefix",
			explanationLanguage: "en",
			morphemeHeader: {
				separability: "Insep",
				gloss: "change, completion, or going astray",
				coreFunction: "Marks completion, change of state, or error.",
				examples: ["verstehen", "verlaufen"],
			},
			formations: [
				{
					group: "Prefixed",
					formations: [
						{
							readingId: "r-verstehen" as Id<"readings">,
							canonicalForm: "verstehen",
							emojiDescription: "💡",
							reflexive: null,
							kind: "VERB",
							gloss: "to understand",
							headRole: "modifier",
							encounterCount: 5,
							target: {
								kind: "Reading",
								readingId: "r-verstehen" as Id<"readings">,
							},
						},
					],
				},
			],
			asHeadCount: 0,
			asModifierCount: 1,
			totalCount: 1,
			encounteredCount: 1,
		};
		const hubRender = render(
			<HubSpokeLensContent lens={hub} onOpenTarget={() => {}} />,
		);
		const hubView = within(hubRender.container);
		expect(
			hubView.getByText("change, completion, or going astray"),
		).toBeTruthy();
		expect(hubView.getByRole("button", { name: /verstehen/ })).toBeTruthy();
		fireEvent.click(hubView.getByRole("button", { name: "As head" }));
		expect(hubView.queryByRole("button", { name: /verstehen/ })).toBeNull();
	});
});
