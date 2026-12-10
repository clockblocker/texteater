import { describe, expect, test } from "bun:test";
import {
	workspaceSubjectFor,
	workspaceSubjectMountKey,
} from "@/workspace/workspace-subject";
import type { Id } from "../../convex/_generated/dataModel";
import {
	type ResolutionNote,
	resolutionDeckCards,
	segmentSelectionDeckCards,
} from "./resolution-deck";

const canonical = {
	readingId: "reading-1" as Id<"readings">,
	lemmaId: "lemma-1" as Id<"lemmas">,
	surfaceId: "surface-1" as Id<"surfaces">,
	surfaceLanguage: "de" as const,
	normalizedSurface: "frau",
	attestationId: "attestation-1" as Id<"attestations">,
	steps: { attestation: true, surface: true, lemma: true },
};

describe("resolutionDeckCards & segmentSelectionDeckCards (Decision A2)", () => {
	test("deals only 1 front ReadingStep card while resolving even with multi-segment unit", () => {
		const cards = segmentSelectionDeckCards(
			"req-1",
			{
				kind: "Resolving",
				requestId: "req-1",
				progress: "Starting",
				activity: "Scheduled",
				deduplicated: false,
				unitRoute: "Unresolved",
				unitSegments: [0, 2],
			},
			2,
		);
		expect(cards).toHaveLength(1);
		expect(cards[0]?.target).toEqual({
			kind: "ResolutionStep",
			requestId: "req-1",
			stepKind: "Reading",
		});
	});

	test("keeps 1 card through Active/judged/grammar and commits full canonical batch at Complete", () => {
		const activeJudged = {
			kind: "ResolutionNote",
			target: { kind: "Resolution", requestId: "req-1" },
			lifecycle: {
				state: "Active",
				progress: "GrammarAvailable",
				activity: "Running",
			},
			route: {
				scrollId: "scroll-1" as Id<"scrolls">,
				sentenceId: "sentence-1" as Id<"sentences">,
				stitchedText: "Die Frau.",
				clickedSegmentIndex: 2,
				selectedSegment: "Frau",
			},
			source: {
				segments: [
					{ kind: "ResolvableText", text: "Die" },
					{ kind: "Whitespace", text: " " },
					{ kind: "ResolvableText", text: "Frau" },
					{ kind: "Punctuation", text: "." },
				],
				memberSegmentIndices: [0, 2],
				scrollTitle: "Die Frau.",
			},
			unit: {
				segments: [0, 2],
				route: {
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
				},
			},
			grammar: {
				members: [
					{ attested: "Die", orthography: "Standard" },
					{ attested: "Frau", orthography: "Standard" },
				],
				valencyMembers: [],
				realizationCoverage: "Full",
				normalizedSurface: "Frau",
				spelling: { kind: "Canonical" },
				grundform: true,
				canonicalForm: "Frau",
				family: "Lexeme",
				kind: "NOUN",
				coreFeatures: { gender: "Fem" },
			},
			updatedAt: 1,
		} as unknown as ResolutionNote;

		const runningCards = resolutionDeckCards(activeJudged);
		expect(runningCards).toHaveLength(1);
		expect(runningCards[0]?.target).toEqual({
			kind: "ResolutionStep",
			requestId: "req-1",
			stepKind: "Reading",
		});

		const complete = {
			...activeJudged,
			lifecycle: {
				state: "Terminal",
				progress: "ReadingAvailable",
				outcome: "Complete",
				readingId: canonical.readingId,
				attestationId: canonical.attestationId,
				canonical,
			},
		} as unknown as ResolutionNote;

		const committedCards = resolutionDeckCards(complete);
		expect(committedCards.map((card) => card.target.kind)).toEqual([
			"Reading",
			"Lemma",
			"Surface",
			"Attestation",
		]);
		const firstRunning = runningCards[0];
		const firstCommitted = committedCards[0];
		if (!firstRunning || !firstCommitted) {
			throw new Error("Expected front cards");
		}
		expect(
			workspaceSubjectMountKey(
				workspaceSubjectFor(
					firstRunning.target,
					firstRunning.presentationContext,
				),
			),
		).toBe(
			workspaceSubjectMountKey(
				workspaceSubjectFor(
					firstCommitted.target,
					firstCommitted.presentationContext,
				),
			),
		);
	});
});
