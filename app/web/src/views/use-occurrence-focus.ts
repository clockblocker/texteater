import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { api } from "../../convex/_generated/api";

/** Where Go to source lands in a Scroll: one occurrence's Sentence and members. */
export type OccurrenceFocus = {
	readonly sentenceId: string;
	readonly memberSegmentIndices: readonly number[];
};

/**
 * The occurrence a Scroll Cover pushed by Go to source lands on, looked up
 * apart from the Scroll so the Scroll query keeps its identity, with its
 * Sentence's position: undefined while it is looked up. One that no
 * longer resolves is reported once, and the Scroll reads from its start.
 */
export function useOccurrenceFocus(
	scrollId: string,
	attestationId: string | null,
	onMissing: () => void,
): {
	readonly occurrence: OccurrenceFocus | null;
	readonly position: number | null | undefined;
} {
	const visitorId = useAnonymousVisitorId();
	const focusQuery = useQuery(
		convexQuery(
			api.scrollViews.occurrenceFocus,
			attestationId ? { scrollId, attestationId, visitorId } : "skip",
		),
	);
	const focus = focusQuery.data;
	const reported = useRef(false);
	const latestOnMissing = useRef(onMissing);
	latestOnMissing.current = onMissing;
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- reports missing occurrence focus notice once when server lookup settles
	useEffect(() => {
		if (focus?.kind !== "Missing" || reported.current) return;
		reported.current = true;
		latestOnMissing.current();
	}, [focus]);
	if (focus?.kind === "Occurrence")
		return {
			occurrence: {
				sentenceId: focus.sentenceId,
				memberSegmentIndices: focus.memberSegmentIndices,
			},
			position: focus.position,
		};
	// Still looked up, unless the lookup failed: then it lands nowhere.
	return {
		occurrence: null,
		position: focus === undefined && !focusQuery.error ? undefined : null,
	};
}
