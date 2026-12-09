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
import type { ContrastView } from "../convex/contrastExplanations";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import { DEFAULT_DE_READING_LANGUAGE_LAYOUT } from "../shared/reading-block-layout";
import { renderNote } from "../src/notes";
import { ContrastSheetContent } from "../src/views/lenses/contrast-sheet-view";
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

describe("ADR 0059 Contrast Sheet UI & URLs (#1444)", () => {
	test("round-trips /contrast/<lang>/<ids> Cover URLs cleanly", () => {
		const path = "/lenses/contrast/de/r1%2Cr2";
		const parsed = targetOf(path);
		expect(parsed).not.toBeNull();
		const base = workspaceReducer(createWorkspace<WorkspaceSubject>(), {
			type: "StepUp",
			paneId: "pane-1",
			to: { kind: "MenuItem", item: LENSES },
		});
		const next = openAddress(base, path);
		const pane = findPane(next.layout, next.activePaneId);
		expect(pane ? addressOf(pane) : null).toBe(path);
	});

	test("renders LinkedGuide, Contrasted distinctions, highlighted minimal pairs, and Visitor quotes", () => {
		const followed: WorkspaceTarget[] = [];

		const guideView: ContrastView = {
			kind: "LinkedGuide",
			guideId: "de-contrast-stellen-stehen",
			guideTitle: "stellen vs. stehen",
			guideOneLiner: "Action vs. state for upright position.",
			readings: [
				{
					readingId: "r-stellen" as Id<"readings">,
					canonicalForm: "stellen",
					emojiDescription: "📍",
					kind: "VERB",
					gloss: "to put upright",
					pragmatics: {},
				},
			],
		};
		const guideRender = render(
			<ContrastSheetContent
				view={guideView}
				onFollow={(target) => followed.push(target)}
			/>,
		);
		fireEvent.click(
			within(guideRender.container).getByRole("button", {
				name: /Open full guide/,
			}),
		);
		expect(followed.at(-1)).toEqual({
			kind: "Guide",
			guideId: "de-contrast-stellen-stehen",
		});
		cleanup();

		const contrasted: ContrastView = {
			kind: "Contrasted",
			cached: true,
			language: "de",
			explanationLanguage: "en",
			headline: "kennen vs. wissen",
			summary: "Familiarity with entities vs. knowledge of facts.",
			valencyComparison: "kennen + Akk; wissen + dass/ob/w-clause.",
			items: [
				{
					readingId: "r-kennen" as Id<"readings">,
					canonicalForm: "kennen",
					emojiDescription: "🤝",
					kind: "VERB",
					gloss: "to be familiar with",
					pragmatics: { register: "Neutral" },
					coreDistinction: "Used for people, places, and books.",
					valencyNote: "Direct accusative object.",
					visitorQuotes: [
						{
							scrollId: "scroll-1" as Id<"scrolls">,
							sentenceText: "Ich kenne dieses Buch gut.",
							title: "Notizen",
							target: {
								kind: "Scroll",
								scrollId: "scroll-1" as Id<"scrolls">,
								title: "Notizen",
							},
						},
					],
				},
			],
			minimalPairs: [
				{
					readingId: "r-kennen" as Id<"readings">,
					canonicalForm: "kennen",
					sentence: "Ich kenne die Stadt.",
					translation: "I know the city.",
					highlight: "kenne",
				},
			],
		};

		const { container } = render(
			<ContrastSheetContent
				view={contrasted}
				onFollow={(target) => followed.push(target)}
			/>,
		);
		const view = within(container);
		expect(view.getByText("kennen vs. wissen")).toBeTruthy();
		expect(
			view.getByText("kennen + Akk; wissen + dass/ob/w-clause."),
		).toBeTruthy();
		const highlighted = container.querySelector("mark");
		expect(highlighted?.textContent).toBe("kenne");

		fireEvent.click(view.getByText("Ich kenne dieses Buch gut."));
		expect(followed.at(-1)).toEqual({
			kind: "Scroll",
			scrollId: "scroll-1",
			title: "Notizen",
		});
	});

	test("Reading Relations row Compare button opens a ContrastTarget", async () => {
		const followed: WorkspaceTarget[] = [];
		const queryClient = new QueryClient({
			defaultOptions: {
				queries: {
					retry: false,
					queryFn: async () => DEFAULT_DE_READING_LANGUAGE_LAYOUT,
				},
			},
		});
		const note = {
			kind: "Reading",
			target: {
				kind: "Reading",
				readingId: "r-stellen" as Id<"readings">,
			},
			reading: {
				unitKind: "Reading",
				ownerKind: "Reading",
				ownerKey: "rk-stellen",
				readingId: "r-stellen" as Id<"readings">,
				emojiDescription: "📍",
				lemma: {
					unitKind: "Lemma",
					ownerKind: "Lemma",
					ownerKey: "lk-stellen",
					lemmaId: "l-stellen" as Id<"lemmas">,
					language: "de",
					family: "Lexeme",
					kind: "VERB",
					canonicalForm: "stellen",
					coreFeatures: { hasSepPrefix: null },
				},
			},
			knowledgeState: { status: "Full", activity: "Idle" },
			personalAnnotation: "",
			knowledge: {},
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
						readingId: "r-stehen" as Id<"readings">,
					},
					targetReadingId: "r-stehen" as Id<"readings">,
					targetEmojiDescription: "🧍",
					targetGloss: "to stand",
					encounterCount: 2,
					isEncountered: true,
					tier: "tier1",
				},
			],
			relationsTruncated: false,
			grammaticalAlternatives: [],
			pendingRelations: [],
			structuralReferences: [],
			sourceContexts: { page: [], continueCursor: "", isDone: true },
		} as unknown as ReadingNote;

		const { container } = render(
			<QueryClientProvider client={queryClient}>
				{renderNote({
					noteData: note,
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
						follow: (target) => followed.push(target),
					},
				})}
			</QueryClientProvider>,
		);
		const view = within(container);
		const compareButton = await waitFor(() =>
			view.getByRole("button", { name: "Compare with stehen" }),
		);
		fireEvent.click(compareButton);
		expect(followed).toEqual([
			{
				kind: "Contrast",
				language: "de",
				readingIds: ["r-stellen", "r-stehen"],
			},
		]);
	});
});
