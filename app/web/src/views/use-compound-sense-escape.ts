import { useAction } from "convex/react";
import { useState } from "react";
import { visitorErrorMessage } from "@/lib/visitor-error";
import {
	useGroundPlace,
	useWorkspaceInteraction,
} from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

/**
 * Provides the quiet compound sense escape hatch ("Wrong sense? Look up
 * another meaning") when a Reading Sheet was opened by navigating from a
 * parent compound Reading (ADR 0050).
 */
export function useCompoundSenseEscape({
	presentation,
	lemmaId,
	visitorId,
}: {
	readonly presentation: "Card" | "Sheet";
	readonly lemmaId: Id<"lemmas"> | undefined;
	readonly visitorId: string;
}) {
	const { follow } = useWorkspaceInteraction();
	const place = useGroundPlace();
	const resolveShadowOnDemand = useAction(
		api.shadowPromotionActions.resolveShadowOnDemand,
	);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const parentTarget =
		place.line && place.line.length >= 2 ? place.line.at(-2) : undefined;
	const parentCompoundReadingId =
		presentation === "Sheet" && parentTarget?.kind === "Reading"
			? (parentTarget.readingId as Id<"readings">)
			: undefined;

	const replaceOrFollow = (next: WorkspaceTarget) => {
		if (place.line && place.line.length > 0) {
			place.walk(place.line.length - 1, [next]);
		} else {
			follow(next);
		}
	};

	async function lookupAnother() {
		if (!lemmaId || !parentCompoundReadingId || pending) return;
		setPending(true);
		setError(null);
		try {
			const result = await resolveShadowOnDemand({
				lemmaId,
				contextReadingId: parentCompoundReadingId,
				forceNewSense: true,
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
				const target = result.target;
				if (target.kind === "Reading") {
					replaceOrFollow({
						kind: "Reading",
						readingId: target.readingId,
					});
				} else if (target.kind === "Lemma") {
					replaceOrFollow({ kind: "Lemma", lemmaId: target.lemmaId });
				}
				return;
			}
			setError(result.message);
		} catch (cause) {
			setError(visitorErrorMessage(cause));
		} finally {
			setPending(false);
		}
	}

	if (!parentCompoundReadingId) return undefined;
	return { pending, error, lookupAnother };
}
