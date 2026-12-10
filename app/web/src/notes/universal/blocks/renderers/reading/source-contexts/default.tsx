import {
	NoteAside,
	NoteList,
	NoteMorphReveal,
	NoteQuoteSkeleton,
	NoteSection,
} from "lego";
import type { ReactNode } from "react";

import type { NoteDataFor } from "../../../../note/data";
import type { ReadingDefaultRenderer } from "../../../renderer";
import { LoadMore } from "../../common/load-more";
import {
	PronounExplainTrigger,
	pronounExplainTargetFor,
} from "../../common/pronoun-explain-trigger";
import { citedOrigin, SourceQuote } from "../../common/source-quote";

type SourceContext = NoteDataFor<"Reading">["sourceContexts"]["page"][number];
type EncounterSummary = NonNullable<NoteDataFor<"Reading">["encounterSummary"]>;

/** Quiet encounter count for words met more than once; never prints "scroll". */
function formatEncounterSummary(
	summary: EncounterSummary | undefined,
): string | null {
	if (!summary || summary.count <= 1) return null;
	const times = summary.capped ? `${summary.count}+` : String(summary.count);
	if (summary.scrollCount === 1) {
		return `Met ${times} times in one text`;
	}
	if (summary.scrollCount > 1) {
		return `Met ${times} times across ${summary.scrollCount} texts`;
	}
	return `Met ${times} times`;
}

/** A line under one quoted Source Context, such as its realized case. */
export type SourceContextCaption = (
	sourceContext: SourceContext,
	lemma: {
		readonly language: string;
		readonly family: string;
		readonly canonicalForm: string;
	},
) => ReactNode;

/**
 * The Reading's Source Contexts, each quoted with its members lit. A route
 * may add a caption under each quote.
 */
export function readingSourceContextsRenderer(
	caption?: SourceContextCaption,
): ReadingDefaultRenderer {
	return (({ noteData, PresentationCapabilities, Citation }) => {
		const { sourceContexts, explainPronoun } = PresentationCapabilities;
		const lemmaKind = noteData.reading.lemma.kind;
		if (noteData.pending?.sourceContexts) {
			return (
				<NoteSection
					label="Seen in"
					data-block-kind="source-contexts"
					aria-busy="true"
				>
					<NoteQuoteSkeleton />
				</NoteSection>
			);
		}
		if (
			sourceContexts.items.length === 0 &&
			!sourceContexts.hasMore &&
			sourceContexts.error === null
		) {
			return null;
		}
		const encounterSummaryLine = formatEncounterSummary(
			noteData.encounterSummary,
		);
		const foldInCard = !noteData.pending?.headword;
		const cardExplainTarget =
			foldInCard && explainPronoun && sourceContexts.items[0]
				? pronounExplainTargetFor({
						lemmaKind,
						source: sourceContexts.items[0],
					})
				: null;

		return (
			<>
				{explainPronoun && cardExplainTarget ? (
					<NoteMorphReveal visibility="card">
						<PronounExplainTrigger
							target={cardExplainTarget}
							onExplain={explainPronoun}
							indented={false}
						/>
					</NoteMorphReveal>
				) : null}
				<NoteSection
					label="Seen in"
					data-block-kind="source-contexts"
					visibility={foldInCard ? "sheet" : "always"}
				>
					{encounterSummaryLine ? (
						<NoteAside
							as="p"
							data-encounter-summary=""
							className="mb-2 last:mb-0 tabular-nums"
						>
							{encounterSummaryLine}
						</NoteAside>
					) : null}
					{sourceContexts.items.length > 0 ? (
						<NoteList gap="loose">
							{sourceContexts.items.map((sourceContext) => {
								const explainTarget = pronounExplainTargetFor({
									lemmaKind,
									source: sourceContext,
								});
								return (
									<li key={sourceContext.attestationId}>
										<SourceQuote
											segments={sourceContext.segments}
											memberSegmentIndices={
												sourceContext.memberSegmentIndices
											}
											language={
												noteData.reading.lemma.language
											}
											origin={citedOrigin(
												sourceContext.origin,
												Citation,
											)}
											follow={() =>
												PresentationCapabilities.follow(
													sourceContext.target,
												)
											}
										/>
										{explainPronoun && explainTarget ? (
											<PronounExplainTrigger
												target={explainTarget}
												onExplain={explainPronoun}
											/>
										) : null}
										{caption?.(
											sourceContext,
											noteData.reading.lemma,
										)}
									</li>
								);
							})}
						</NoteList>
					) : null}
					{sourceContexts.hasMore ? (
						<LoadMore
							label="Load more passages"
							isLoading={sourceContexts.isLoading}
							loadMore={sourceContexts.loadMore}
						/>
					) : null}
					{sourceContexts.error ? (
						<p
							className="mt-2 text-sm text-destructive"
							role="alert"
						>
							{sourceContexts.error}
						</p>
					) : null}
				</NoteSection>
			</>
		);
	}) satisfies ReadingDefaultRenderer;
}

export const renderDefaultReadingSourceContexts =
	readingSourceContextsRenderer();
