import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useAction, useConvex, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useCallback, useReducer, useRef, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { NotFoundView } from "@/views/not-found-view";
import { usePaginatedNoteLoading } from "@/views/paginated-note-loading";
import { PlacedNote, PlacedNoteSkeleton } from "@/workspace/note-part";
import {
	useGroundPlace,
	useWorkspaceInteraction,
} from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { ShadowNoteTarget } from "../../shared/navigation";
import { isSupportedTargetLanguage } from "../../shared/supported-target-language";
import { reduceShadowControls } from "./shadow-note-controls";

type ShadowNote = Extract<
	NonNullable<FunctionReturnType<typeof api.shadowNotes.get>>,
	{ readonly kind: "Shadow" }
>;
export function ShadowNoteView({
	target,
	presentation = "Sheet",
}: {
	target: ShadowNoteTarget;
	presentation?: "Card" | "Sheet";
}) {
	const noteQuery = useQuery(
		convexQuery(api.shadowNotes.get, {
			shadowId: target.shadowId,
		}),
	);
	if (noteQuery.isPending)
		return <PlacedNoteSkeleton kind="Shadow" presentation={presentation} />;
	if (noteQuery.data?.kind !== "Shadow") {
		return (
			<NotFoundView
				title="Shadow note not found"
				description="This Shadow Note is missing, malformed, or no longer has an active reference."
			/>
		);
	}
	return (
		<ShadowNoteContainer
			key={noteQuery.data.target.shadowId}
			note={noteQuery.data}
			presentation={presentation}
		/>
	);
}

function redirectResultTarget(
	target: Extract<
		FunctionReturnType<
			typeof api.shadowPromotionActions.resolveShadowOnDemand
		>,
		{ readonly status: "Redirect" }
	>["target"],
): WorkspaceTarget | null {
	if (target.kind === "Reading") {
		return { kind: "Reading", readingId: target.readingId };
	}
	if (target.kind === "Lemma") {
		return { kind: "Lemma", lemmaId: target.lemmaId };
	}
	if (!isSupportedTargetLanguage(target.language)) return null;
	return {
		kind: "Lens",
		lensKind: "hub",
		language: target.language,
		canonicalForm: target.canonicalForm,
		...(target.family ? { family: target.family } : {}),
		...(target.formKind ? { formKind: target.formKind } : {}),
		...(target.shadowId ? { shadowId: target.shadowId } : {}),
	};
}

function ShadowNoteContainer({
	note,
	presentation,
}: {
	note: ShadowNote;
	presentation: "Card" | "Sheet";
}) {
	const { follow } = useWorkspaceInteraction();
	const place = useGroundPlace();
	const visitorId = useAnonymousVisitorId();
	const convex = useConvex();
	const cleanupPendingRelation = useMutation(
		api.shadowResolution.cleanupPendingRelation,
	);
	const resolveShadowOnDemand = useAction(
		api.shadowPromotionActions.resolveShadowOnDemand,
	);
	const loadShadowPage = useCallback(
		(cursor: string) =>
			convex.query(api.shadowNotes.references, {
				shadowId: note.target.shadowId,
				cursor,
			}),
		[convex, note.target.shadowId],
	);
	const { note: loadedNote, pagination } = usePaginatedNoteLoading(
		note,
		loadShadowPage,
	);
	const [activeLocator, setActiveLocator] = useState<string | null>(null);
	const [lookupPending, setLookupPending] = useState(false);
	const [lookupError, setLookupError] = useState<string | null>(null);
	const [controls, dispatchControls] = useReducer(reduceShadowControls, {
		actionError: null,
		outcome: null,
	});
	const actionEpoch = useRef(0);

	// Derive the originating compound/source Reading when opened directly from a Reading Sheet.
	const parentTarget =
		place.line && place.line.length >= 2 ? place.line.at(-2) : undefined;
	const contextReadingId =
		parentTarget?.kind === "Reading"
			? (parentTarget.readingId as Id<"readings">)
			: undefined;

	function replaceOrFollow(nextTarget: WorkspaceTarget) {
		if (place.line && place.line.length > 0) {
			place.walk(place.line.length - 1, [nextTarget]);
		} else {
			follow(nextTarget);
		}
	}

	async function lookupOnDemand(options?: {
		readonly forceNewSense?: boolean;
	}) {
		if (lookupPending) return;
		setLookupPending(true);
		setLookupError(null);
		try {
			const result = await resolveShadowOnDemand({
				shadowId: note.target.shadowId,
				...(contextReadingId ? { contextReadingId } : {}),
				...(options?.forceNewSense !== undefined
					? { forceNewSense: options.forceNewSense }
					: {}),
				visitorId,
			});
			if (result.status === "Resolved") {
				replaceOrFollow({
					kind: "Reading",
					readingId: result.readingId,
				});
				return;
			}
			if (result.status === "Redirect") {
				const next = redirectResultTarget(result.target);
				if (next) replaceOrFollow(next);
				return;
			}
			setLookupError(result.message);
		} catch (cause) {
			setLookupError(visitorErrorMessage(cause));
		} finally {
			setLookupPending(false);
		}
	}

	async function cleanUp(locatorKey: string) {
		if (activeLocator) return;
		const attempt = ++actionEpoch.current;
		setActiveLocator(locatorKey);
		dispatchControls({ type: "begin" });
		try {
			const result = await cleanupPendingRelation({
				shadowId: note.target.shadowId,
				locatorKey,
			});
			if (attempt !== actionEpoch.current) return;
			dispatchControls({ type: "settled", result });
		} catch (cause) {
			if (attempt !== actionEpoch.current) return;
			dispatchControls({
				type: "failed",
				message: visitorErrorMessage(cause),
			});
		} finally {
			if (attempt === actionEpoch.current) {
				setActiveLocator(null);
			}
		}
	}

	const capabilities = {
		presentation,
		references: { items: loadedNote.references.page, ...pagination },
		cleanup: {
			activeLocator,
			actionError: controls.actionError,
			outcome: controls.outcome,
			resolve: cleanUp,
		},
		lookup: {
			pending: lookupPending,
			error: lookupError,
			resolve: lookupOnDemand,
		},
		follow,
	};
	return <PlacedNote input={{ noteData: loadedNote, capabilities }} />;
}
