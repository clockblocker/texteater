import { NoteAside, NoteList, NoteQuoteSkeleton, NoteSection } from "lego";
import { CornerUpLeftIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { PronounExplainTarget } from "../../../../note/capabilities";
import type { NoteDataFor } from "../../../../note/data";
import type { ReadingDefaultRenderer } from "../../../renderer";
import { LoadMore } from "../../common/load-more";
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
		return `Met ${times} times in this text`;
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
		const isPronoun = noteData.reading.lemma.kind === "PRON";
		if (noteData.pending?.sourceContexts) {
			return (
				<NoteSection label="In context" aria-busy="true">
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

		return (
			<NoteSection label="In context">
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
							const explainTarget = pronounExplainTargetFor(
								isPronoun,
								sourceContext,
							);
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
										<div className="mt-1.5 ps-[var(--note-quote-indent,0.875rem)]">
											<button
												type="button"
												data-slot="pronoun-explain-trigger"
												onPointerDown={(event) => {
													event.stopPropagation();
												}}
												onClick={(event) => {
													event.stopPropagation();
													if (event.detail > 0)
														event.currentTarget.blur();
													explainPronoun(
														explainTarget,
													);
												}}
												className="relative inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border border-pen/30 bg-pen/10 px-2.5 py-1 text-xs leading-none font-medium text-pen transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] after:absolute after:-inset-1.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen/60 active:scale-[0.96] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:border-pen/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-pen/15"
											>
												<CornerUpLeftIcon
													aria-hidden="true"
													className="size-3.5 shrink-0 stroke-[1.9] rtl:-scale-x-100"
												/>
												<span>Refers to…</span>
											</button>
										</div>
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
					<p className="mt-2 text-sm text-destructive" role="alert">
						{sourceContexts.error}
					</p>
				) : null}
			</NoteSection>
		);
	}) satisfies ReadingDefaultRenderer;
}

function pronounExplainTargetFor(
	isPronoun: boolean,
	sourceContext: SourceContext,
): PronounExplainTarget | null {
	if (
		!isPronoun ||
		sourceContext.origin.kind !== "Scroll" ||
		sourceContext.sentenceId === undefined ||
		sourceContext.memberSegmentIndices.length === 0
	) {
		return null;
	}
	const pronoun = [...sourceContext.memberSegmentIndices].sort(
		(left, right) => left - right,
	);
	return {
		sentenceId: sourceContext.sentenceId,
		pronoun,
		segmentIndex: pronoun[0] as number,
	};
}

export const renderDefaultReadingSourceContexts =
	readingSourceContextsRenderer();
