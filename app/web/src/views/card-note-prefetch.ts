import { convexQuery } from "@convex-dev/react-query";
import type { QueryClient } from "@tanstack/react-query";
import {
	readingBlockLayoutQuery,
	readingNoteQueryArgs,
	routeNoteQueryArgs,
} from "@/lib/note-queries";
import type { WorkspaceCardTarget } from "@/workspace/workspace-controller";
import {
	activeAnalysisKeyOf,
	activeAttestationIdOf,
	activeReadingIdOf,
	activeSurfaceIdOf,
} from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

/**
 * Loads the stored Notes a Deck's Cards will show, each under the query its
 * view asks, so a Deck dealt after this settles shows no bones. It settles
 * when every Note has loaded or failed; a Card whose Note failed says so
 * itself.
 */
export function prefetchCardNotes(
	queryClient: QueryClient,
	visitorId: string,
	cards: readonly WorkspaceCardTarget[],
): Promise<void> {
	return Promise.all(
		cards.map((card) => prefetchCardNote(queryClient, visitorId, card)),
	).then(() => {});
}

function prefetchCardNote(
	queryClient: QueryClient,
	visitorId: string,
	{ target, presentationContext }: WorkspaceCardTarget,
): Promise<void> {
	switch (target.kind) {
		case "Reading":
			return prefetchReadingNote(
				queryClient,
				visitorId,
				target.readingId,
				{
					activeSurfaceId: activeSurfaceIdOf(presentationContext),
					activeAttestationId:
						activeAttestationIdOf(presentationContext),
				},
			);
		case "Lemma":
		case "Surface":
		case "Attestation":
			return queryClient.prefetchQuery(
				convexQuery(api.routeNotes.get, {
					...routeNoteQueryArgs(
						target,
						activeAnalysisKeyOf(presentationContext),
						activeReadingIdOf(presentationContext),
					),
					visitorId,
				}),
			);
		default:
			return Promise.resolve();
	}
}

/**
 * A Reading Note with what its view waits for besides: the Visitor's
 * Knowledge settings, and the Block layout its body is laid out by.
 */
async function prefetchReadingNote(
	queryClient: QueryClient,
	visitorId: string,
	readingId: string,
	activeContext: {
		readonly activeSurfaceId?: Id<"surfaces">;
		readonly activeAttestationId?: Id<"attestations">;
	},
): Promise<void> {
	const [note] = await Promise.all([
		queryClient
			.fetchQuery(
				convexQuery(
					api.readingNotes.get,
					readingNoteQueryArgs(visitorId, readingId, activeContext),
				),
			)
			.catch(() => null),
		queryClient.prefetchQuery(
			convexQuery(api.knowledgeSettings.get, { visitorId }),
		),
	]);
	if (note?.kind !== "Reading") return;
	await queryClient.prefetchQuery(
		readingBlockLayoutQuery(visitorId, note.reading.lemma),
	);
}
