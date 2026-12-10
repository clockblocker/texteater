import { NoteList, NoteSection } from "lego";
import type { SurfaceDefaultRenderer } from "../../../renderer";
import { citedOrigin, SourceQuote } from "../../common/source-quote";

/**
 * Visitor-scoped Source Contexts for a Surface Note (ADR 0060), backed by the
 * O(k) `visitorEncounters.by_visitor_id_and_surface_id` index.
 */
export const renderDefaultSurfaceSourceContexts = (({
	noteData,
	PresentationCapabilities,
	Citation,
}) => {
	const contexts = noteData.sourceContexts ?? [];
	if (contexts.length === 0) return null;
	const singleSection =
		noteData.analyses.length <= 1 &&
		!PresentationCapabilities.pagination?.hasMore &&
		noteData.isDone;

	return (
		<NoteSection
			label={singleSection ? "" : "Seen in"}
			aria-label={singleSection ? "Seen in" : undefined}
			visibility="sheet"
			className={singleSection ? "pt-0" : undefined}
		>
			<NoteList
				gap="loose"
				data-slot="surface-source-contexts"
				className={singleSection ? "pt-7" : undefined}
			>
				{contexts.map((context) => (
					<li key={context.attestationId}>
						<SourceQuote
							segments={context.segments}
							memberSegmentIndices={context.memberSegmentIndices}
							language={noteData.target.language}
							origin={citedOrigin(context.origin, Citation)}
							follow={() =>
								PresentationCapabilities.follow(context.target)
							}
						/>
					</li>
				))}
			</NoteList>
		</NoteSection>
	);
}) satisfies SurfaceDefaultRenderer;
