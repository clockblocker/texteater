import { convexQuery } from "@convex-dev/react-query";
import { useAtomSet } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import { useAction, useConvex, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { type ReactNode, useCallback, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { routeNoteQueryArgs } from "@/lib/note-queries";
import { visitorErrorMessage } from "@/lib/visitor-error";
import {
	NoteSkeletonFor,
	type PronounExplainTarget,
	renderNote,
	renderNoteParts,
} from "@/notes";
import { NoteHeadingSkeleton, PlainTitle } from "@/presentation/heading";
import {
	PresentationLayout,
	usePresentationHost,
} from "@/presentation/presentation-content";
import { NotFoundBody } from "@/views/not-found-view";
import { usePaginatedNoteLoading } from "@/views/paginated-note-loading";
import {
	createExplainPronounRequest,
	explainPronounRequestAtom,
} from "@/views/pronoun-explainer-atoms";
import {
	useGroundPlace,
	useWorkspaceInteraction,
} from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { RouteNoteTarget } from "../../shared/navigation";

type RouteNote = NonNullable<FunctionReturnType<typeof api.routeNotes.get>>;
type PaginatedRouteNote = Extract<RouteNote, { kind: "Lemma" }>;
type PaginatedSurfaceNote = Extract<RouteNote, { kind: "Surface" }>;

export function RouteNoteView({
	target,
	presentation = "Sheet",
	activeAnalysisKey,
	clickedSegmentIndex,
	activeReadingId,
}: {
	target: RouteNoteTarget;
	presentation?: "Card" | "Sheet";
	activeAnalysisKey?: Id<"surfaces">;
	/** The Segment the click that dealt an Attestation landed on. */
	clickedSegmentIndex?: number;
	/** The Reading the Deck that dealt a Lemma or a Surface leads to. */
	activeReadingId?: Id<"readings">;
}) {
	const hosted = usePresentationHost() !== null;
	const { follow } = useWorkspaceInteraction();
	const requestPronounExplain = useAtomSet(explainPronounRequestAtom);
	const explainPronoun = useCallback(
		(explainTarget: PronounExplainTarget) => {
			requestPronounExplain(createExplainPronounRequest(explainTarget));
		},
		[requestPronounExplain],
	);
	const visitorId = useAnonymousVisitorId();
	const dismissGuide = useMutation(api.guides.dismiss);
	const reopenGuide = useMutation(api.guides.reopen);
	const guides = {
		dismiss: (guideId: string) => void dismissGuide({ guideId, visitorId }),
		reopen: (guideId: string) => void reopenGuide({ guideId, visitorId }),
	};
	const noteQuery = useQuery(
		convexQuery(api.routeNotes.get, {
			...routeNoteQueryArgs(target, activeAnalysisKey, activeReadingId),
			visitorId,
		}),
	);
	const data = noteQuery.data;
	let heading: ReactNode = null;
	let body: ReactNode;

	if (noteQuery.isPending) {
		heading = hosted ? <NoteHeadingSkeleton /> : null;
		body = (
			<NoteSkeletonFor
				kind={target.kind}
				presentation={presentation}
				part={hosted ? "Body" : "Note"}
			/>
		);
	} else if (!data || data.kind !== target.kind) {
		heading = hosted ? (
			<PlainTitle>{`${target.kind} Note not found`}</PlainTitle>
		) : null;
		body = (
			<NotFoundBody
				title={`${target.kind} Note not found`}
				description="This Note does not exist, was removed, or its target kind does not match the stored record."
			/>
		);
	} else if (data.kind === "Surface") {
		heading = hosted
			? renderNoteParts({
					noteData: data,
					capabilities: {
						...routeNoteCapabilities(follow, presentation),
						activeAnalysisKey,
						guides,
					},
				}).heading
			: null;
		body = (
			<PaginatedSurfaceNote
				initialNote={data}
				presentation={presentation}
				hosted={hosted}
				activeAnalysisKey={activeAnalysisKey}
				guides={guides}
			/>
		);
	} else if (data.kind === "Attestation") {
		const attestationCapabilities = {
			...routeNoteCapabilities(follow, presentation),
			guides,
			...(presentation === "Card" ? { explainPronoun } : {}),
			...(clickedSegmentIndex === undefined
				? {}
				: { clickedSegmentIndex }),
		};
		if (hosted) {
			const parts = renderNoteParts({
				noteData: data,
				capabilities: attestationCapabilities,
			});
			heading = parts.heading;
			body = parts.body;
		} else {
			body = renderNote({
				noteData: data,
				capabilities: attestationCapabilities,
			});
		}
	} else {
		heading = hosted
			? renderNoteParts({
					noteData: data,
					capabilities: {
						...routeNoteCapabilities(follow, presentation),
						guides,
						...(activeReadingId === undefined
							? {}
							: { activeReadingId }),
					},
				}).heading
			: null;
		body = (
			<PaginatedRouteNote
				initialNote={data}
				presentation={presentation}
				hosted={hosted}
				activeReadingId={activeReadingId}
				guides={guides}
			/>
		);
	}

	return <PresentationLayout heading={heading}>{body}</PresentationLayout>;
}

function PaginatedSurfaceNote({
	initialNote,
	presentation,
	hosted,
	activeAnalysisKey,
	guides,
}: {
	initialNote: PaginatedSurfaceNote;
	presentation: "Card" | "Sheet";
	hosted: boolean;
	activeAnalysisKey?: Id<"surfaces">;
	guides: {
		readonly dismiss: (guideId: string) => void;
		readonly reopen: (guideId: string) => void;
	};
}) {
	const { follow } = useWorkspaceInteraction();
	const convex = useConvex();
	const loadSurfacePage = useCallback(
		async (cursor: string) => {
			const next = await convex.query(api.routeNotes.get, {
				target: {
					kind: "Surface",
					language: initialNote.target.language,
					normalizedSurface: initialNote.target.normalizedSurface,
					contextCursor: cursor,
				},
			});
			return next?.kind === "Surface"
				? {
						analyses: next.analyses,
						continueCursor: next.continueCursor,
						isDone: next.isDone,
					}
				: null;
		},
		[
			convex,
			initialNote.target.language,
			initialNote.target.normalizedSurface,
		],
	);
	const { note, pagination } = usePaginatedNoteLoading(
		initialNote,
		loadSurfacePage,
	);
	const capabilities = {
		presentation,
		activeAnalysisKey,
		pagination,
		guides,
		follow,
	};
	const input = { noteData: note, capabilities };
	return hosted ? renderNoteParts(input).body : renderNote(input);
}

function PaginatedRouteNote({
	initialNote,
	presentation,
	hosted,
	activeReadingId,
	guides,
}: {
	initialNote: PaginatedRouteNote;
	presentation: "Card" | "Sheet";
	hosted: boolean;
	activeReadingId?: Id<"readings">;
	guides: {
		readonly dismiss: (guideId: string) => void;
		readonly reopen: (guideId: string) => void;
	};
}) {
	const { follow } = useWorkspaceInteraction();
	const place = useGroundPlace();
	const visitorId = useAnonymousVisitorId();
	const convex = useConvex();
	const resolveShadowOnDemand = useAction(
		api.shadowPromotionActions.resolveShadowOnDemand,
	);
	const [escapePending, setEscapePending] = useState(false);
	const [escapeError, setEscapeError] = useState<string | null>(null);
	const parentTarget =
		place.line && place.line.length >= 2 ? place.line.at(-2) : undefined;
	const parentCompoundReadingId =
		presentation === "Sheet" && parentTarget?.kind === "Reading"
			? (parentTarget.readingId as Id<"readings">)
			: undefined;

	async function lookupAnotherCompoundSense() {
		if (!parentCompoundReadingId || escapePending) return;
		setEscapePending(true);
		setEscapeError(null);
		try {
			const result = await resolveShadowOnDemand({
				lemmaId: initialNote.target.lemmaId,
				contextReadingId: parentCompoundReadingId,
				forceNewSense: true,
				visitorId,
			});
			if (result.status === "Resolved") {
				const next: WorkspaceTarget = {
					kind: "Reading",
					readingId: result.readingId,
				};
				if (place.line && place.line.length > 0) {
					place.walk(place.line.length - 1, [next]);
				} else {
					follow(next);
				}
				return;
			}
			if (
				result.status === "Redirect" &&
				result.target.kind === "Reading"
			) {
				const next: WorkspaceTarget = {
					kind: "Reading",
					readingId: result.target.readingId,
				};
				if (place.line && place.line.length > 0) {
					place.walk(place.line.length - 1, [next]);
				} else {
					follow(next);
				}
				return;
			}
			if (result.status !== "Redirect") {
				setEscapeError(result.message);
			}
		} catch (cause) {
			setEscapeError(visitorErrorMessage(cause));
		} finally {
			setEscapePending(false);
		}
	}

	const loadRoutePage = useCallback(
		async (cursor: string) => {
			const next = await convex.query(api.routeNotes.get, {
				target: {
					kind: "Lemma",
					lemmaId: initialNote.target.lemmaId,
					contextCursor: cursor,
				},
			});
			return next?.kind === "Lemma" ? next.connections : null;
		},
		[convex, initialNote.target.lemmaId],
	);
	const { note, pagination } = usePaginatedNoteLoading(
		initialNote,
		loadRoutePage,
	);

	const input = {
		noteData: note,
		capabilities: {
			...routeNoteCapabilities(follow, presentation, pagination),
			guides,
			...(parentCompoundReadingId
				? {
						compoundSenseEscape: {
							pending: escapePending,
							error: escapeError,
							lookupAnother: lookupAnotherCompoundSense,
						},
					}
				: {}),
			...(activeReadingId === undefined ? {} : { activeReadingId }),
		},
	};
	return hosted ? renderNoteParts(input).body : renderNote(input);
}

function routeNoteCapabilities(
	follow: (
		target: import("@/workspace/workspace-subject").WorkspaceTarget,
	) => void,
	presentation: "Card" | "Sheet",
	pagination: {
		hasMore: boolean;
		isLoading: boolean;
		error: string | null;
		loadMore: (() => Promise<void>) | null;
	} = {
		hasMore: false,
		isLoading: false,
		error: null,
		loadMore: null,
	},
): {
	readonly presentation: "Card" | "Sheet";
	readonly pagination: typeof pagination;
	readonly follow: typeof follow;
} {
	return { presentation, pagination, follow };
}
