import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";

import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import {
	type renderNote,
	resolvingUnitTitle,
	unitTitleParts,
	unitTitleText,
} from "@/notes";
import { knownUnitRoute, type ResolutionNote } from "@/views/resolution-deck";
import { PlacedNote } from "@/workspace/note-part";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type {
	ResolvingReadingSeed,
	UnitRoute,
} from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { Id, TableNames } from "../../convex/_generated/dataModel";
import {
	coreGender,
	type GrammaticalGender,
} from "../../shared/grammatical-gender";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../../shared/knowledge-preferences";
import { SCROLL_TARGET_LANGUAGE } from "../../shared/supported-target-language";

type Presentation = "Card" | "Sheet";
type ReadingNoteData = Extract<
	Parameters<typeof renderNote>[0]["noteData"],
	{ readonly kind: "Reading" }
>;
type SourceContext = ReadingNoteData["sourceContexts"]["page"][number];

const FALLBACK_RESOLVING_ROUTE = {
	family: "Lexeme" as const,
	kind: "ADV" as const,
};

/**
 * What a running Resolution knows of its Reading: the Session's projection
 * once its first result arrives, and the clicked unit's route + client seed
 * before then.
 */
export type ResolvingReading = {
	readonly requestId: string;
	readonly note: ResolutionNote | null;
	readonly unitRoute?: UnitRoute;
	readonly initialSeed?: ResolvingReadingSeed;
};

/**
 * The Reading Note of a Resolution that is still running, shaped identically to
 * the stored Note it becomes. Even before a route or server Session arrives,
 * it renders the unified Reading Card structure (seeded clicked words, real
 * SourceQuote, and calm static placeholders for Translations/Definition).
 *
 * Beat 1 (Decision A3): headword, emoji, and grammatical gender (both in the
 * heading and on SourceQuote members) stay on the calm clicked-words display
 * until BOTH `grammar` and `note.reading.emojiDescription` have arrived, then
 * settle together in one calm 160ms opacity fade.
 */
export function resolvingReadingNoteData(
	resolving: ResolvingReading,
	options: { readonly animateArrivals?: boolean } = {},
): ReadingNoteData {
	const { requestId, note, initialSeed } = resolving;
	const grammar = note?.grammar;
	const unitRoute =
		(note ? knownUnitRoute(note) : undefined) ?? resolving.unitRoute;
	const route = grammar ?? unitRoute;
	const routeUnknown = route === undefined;
	const effectiveRoute = route ?? FALLBACK_RESOLVING_ROUTE;
	const language =
		unitRoute?.language ?? initialSeed?.language ?? SCROLL_TARGET_LANGUAGE;
	const animateArrivals = options.animateArrivals ?? true;
	const placeholder = <Table extends TableNames>(table: Table) =>
		`resolving:${requestId}:${table}` as Id<Table>;

	const emojiDescription = note?.reading?.emojiDescription ?? "";
	const beat1Settled = Boolean(grammar && emojiDescription);

	// The projection is per Kind, but spreading its fields loses that
	// correlation, so the assembled Reading is narrowed back to the Note's.
	const lemma = {
		unitKind: "Lemma" as const,
		ownerKind: "Lemma" as const,
		ownerKey: `resolving:${requestId}:Lemma`,
		lemmaId: placeholder("lemmas"),
		language,
		family: effectiveRoute.family,
		kind: effectiveRoute.kind,
		canonicalForm: beat1Settled ? (grammar?.canonicalForm ?? "") : "",
		coreFeatures: beat1Settled ? (grammar?.coreFeatures ?? {}) : {},
	};
	const settledGender = beat1Settled ? coreGender(lemma) : undefined;
	const reading = {
		unitKind: "Reading" as const,
		ownerKind: "Reading" as const,
		ownerKey: `resolving:${requestId}:Reading`,
		readingId: placeholder("readings"),
		lemma,
		emojiDescription: beat1Settled ? emojiDescription : "",
	} as ReadingNoteData["reading"];

	const sourcePage: SourceContext[] = note
		? [
				resolvingSourceContext(
					note,
					placeholder("attestations"),
					settledGender,
				),
			]
		: initialSeed
			? [seedSourceContext(initialSeed, placeholder("attestations"))]
			: [];
	const clickedWords = note
		? resolvingWords(note)
		: initialSeed
			? resolvingSeedWords(initialSeed)
			: null;

	return {
		kind: "Reading",
		target: { kind: "Reading", readingId: placeholder("readings") },
		reading,
		knowledgeState: { status: "Absent", activity: "Loading" },
		knowledge: {},
		personalAnnotation: "",
		knowledgeUpdatedAt: null,
		relations: [],
		relationsTruncated: false,
		grammaticalAlternatives: [],
		sourceLinks: [],
		pendingRelations: [],
		structuralReferences: [],
		definitionText: { state: "Pending" },
		sourceContexts: {
			page: sourcePage,
			continueCursor: "",
			isDone: true,
		},
		pending: {
			identity: true,
			emojiDescription: !beat1Settled,
			emojiArrived: beat1Settled && animateArrivals,
			...(beat1Settled
				? { headwordArrived: animateArrivals }
				: {
						headword: {
							words: clickedWords,
							resolving: true,
						},
					}),
			...(sourcePage.length === 0 ? { sourceContexts: true } : {}),
			...(routeUnknown ? { routeUnknown: true } : {}),
		},
	};
}

/**
 * The words a click selected, in order; a gap between members reads as an
 * ellipsis. Grammar's members once it chose them, else the stored unit's.
 */
export function resolvingWords(note: ResolutionNote): string {
	return unitTitleText(resolvingUnitTitle(note));
}

function resolvingSeedWords(seed: ResolvingReadingSeed): string {
	return unitTitleText(
		unitTitleParts(
			seed.segments,
			seed.memberSegmentIndices,
			seed.clickedSegmentIndex,
		),
	);
}

/**
 * The clicked sentence as the Reading's first Source Context, quoted from the
 * stored Segments and members the server projects for the Session. Once Beat 1
 * settles, member segments carry the settled grammatical gender so SourceQuote
 * matches the committed Note with zero blue -> purple recolor flash at commit.
 */
function resolvingSourceContext(
	note: ResolutionNote,
	attestationId: Id<"attestations">,
	settledGender?: GrammaticalGender,
): SourceContext {
	const { memberSegmentIndices } = note.source;
	const members = new Set(memberSegmentIndices);
	const segments = settledGender
		? note.source.segments.map((segment, index) =>
				members.has(index)
					? { ...segment, gender: settledGender }
					: segment,
			)
		: note.source.segments;
	return {
		attestationId,
		scrollId: note.route.scrollId,
		sentencePosition: 0,
		sentenceSnippet: note.route.stitchedText,
		segments,
		memberSegmentIndices,
		memberTexts: memberSegmentIndices.flatMap((index) => {
			const segment = segments[index];
			return segment ? [segment.text] : [];
		}),
		origin: { kind: "Scroll" },
		target: {
			kind: "Scroll",
			scrollId: note.route.scrollId,
			focusAttestationId: attestationId,
			title: note.source.scrollTitle,
		},
	};
}

function seedSourceContext(
	seed: ResolvingReadingSeed,
	attestationId: Id<"attestations">,
): SourceContext {
	const scrollId = (seed.scrollId ?? "") as Id<"scrolls">;
	return {
		attestationId,
		scrollId,
		sentencePosition: 0,
		sentenceSnippet: seed.segments.map((segment) => segment.text).join(""),
		segments: [...seed.segments],
		memberSegmentIndices: [...seed.memberSegmentIndices],
		memberTexts: seed.memberSegmentIndices.flatMap((index) => {
			const segment = seed.segments[index];
			return segment ? [segment.text] : [];
		}),
		origin: { kind: "Scroll" },
		target: {
			kind: "Scroll",
			scrollId,
			focusAttestationId: attestationId,
			title: seed.scrollTitle ?? "",
		},
	};
}

/**
 * Renders a running Resolution through the unified Reading Note renderer.
 */
export function ResolvingReadingNote({
	resolving,
	presentation,
	animateArrivals = true,
}: {
	resolving: ResolvingReading;
	presentation: Presentation;
	/** Off when this Note stands in for a stored one, so the emoji does not fade in twice. */
	animateArrivals?: boolean;
}) {
	const noteData = resolvingReadingNoteData(resolving, { animateArrivals });
	return (
		<RenderedResolvingReading
			noteData={noteData}
			presentation={presentation}
		/>
	);
}

function RenderedResolvingReading({
	noteData,
	presentation,
}: {
	noteData: ReadingNoteData;
	presentation: Presentation;
}) {
	const visitorId = useAnonymousVisitorId();
	const { follow } = useWorkspaceInteraction();
	const settingsQuery = useQuery(
		convexQuery(api.knowledgeSettings.get, { visitorId }),
	);
	return (
		<PlacedNote
			input={{
				noteData,
				capabilities: {
					presentation,
					knowledgeSettings:
						settingsQuery.data ?? DEFAULT_KNOWLEDGE_SETTINGS,
					sourceContexts: {
						items: noteData.sourceContexts.page,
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
					// Nothing here has an identity yet; the only real destination is
					// the source Scroll, reached without a focus on a placeholder occurrence.
					follow: (target) => {
						if (target.kind === "Scroll" && target.scrollId)
							follow({
								kind: "Scroll",
								scrollId: target.scrollId,
								...(target.title
									? { title: target.title }
									: {}),
							});
					},
				},
			}}
		/>
	);
}
