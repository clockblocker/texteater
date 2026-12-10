import {
	LinkButton,
	NoteAside,
	NoteList,
	NoteMorphReveal,
	NoteSection,
} from "lego";

import { formatLemmaClassLine } from "../../../../caption/metadata";
import type { SurfaceDefaultRenderer } from "../../../renderer";
import { ConceptChipRow } from "../../common/concept-chips";
import { featureSummary, genderTone } from "../../common/feature-values";
import { RouteAside } from "../../common/features";
import { LoadMore } from "../../common/load-more";
import { RouteMark } from "../../common/route-mark";

/**
 * Every Lemma this written form can be. When an opening context selected one
 * active analysis, it leads the list; other analyses fold cleanly in Card via
 * `NoteMorphReveal` while a compact count hints at them, then unfold smoothly
 * as the Card opens into a Sheet.
 */
export const renderDefaultSurfaceRoutes = (({
	noteData,
	PresentationCapabilities,
}) => {
	const { activeAnalysisKey, pagination } = PresentationCapabilities;
	const active = noteData.analyses.find(
		({ analysisKey }) => analysisKey === activeAnalysisKey,
	);
	const ordered = [...noteData.analyses].sort((left, right) =>
		left === active ? -1 : right === active ? 1 : 0,
	);
	if (ordered.length === 0) return null;
	const presentation = PresentationCapabilities.presentation ?? "Sheet";
	const singleSettled =
		ordered.length === 1 && !pagination?.hasMore && noteData.isDone;
	if (singleSettled && presentation !== "Card") return null;
	const otherCount = active ? ordered.length - 1 : 0;
	const primaryForCard =
		active ??
		(noteData.analyses.length === 1 && noteData.isDone
			? noteData.analyses[0]
			: undefined);
	const rawEnding = noteData.anchorStrip?.stemDiff?.ending;
	const cardEnding = rawEnding
		? rawEnding.startsWith("-")
			? rawEnding
			: `-${rawEnding}`
		: null;
	const cardConcepts =
		presentation === "Card" ? primaryForCard?.concepts : undefined;
	const hasCardConcepts = Boolean(cardConcepts && cardConcepts.length > 0);

	return (
		<NoteSection label="Form of">
			<NoteList>
				{ordered.map((analysis) => {
					const { lemma } = analysis.presented;
					const isActive = analysis.analysisKey === activeAnalysisKey;
					const shownInSubHeader =
						isActive || (!active && noteData.analyses.length === 1);
					const tone = genderTone(lemma) ?? "default";
					const inflection = featureSummary(
						analysis.presented.inflectionalFeatures,
					);
					const hasConcepts = Boolean(
						analysis.concepts && analysis.concepts.length > 0,
					);
					const showRowConcepts = hasConcepts && !shownInSubHeader;
					const row = (
						<div className="flex flex-col gap-1.5">
							<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
								<span className="inline-flex items-baseline">
									<RouteMark
										hop="leadsTo"
										className={
											isActive ? "text-ink" : undefined
										}
									/>
									<LinkButton
										aria-current={
											isActive ? "true" : undefined
										}
										onClick={() =>
											PresentationCapabilities.follow(
												analysis.lemmaTarget,
											)
										}
										tone={
											tone === "default" ? "link" : tone
										}
									>
										<bdi>{lemma.canonicalForm}</bdi>
									</LinkButton>
								</span>
								<RouteAside>
									{[
										formatLemmaClassLine(
											lemma.family,
											lemma.kind,
										),
										hasConcepts ? null : inflection,
										analysis.presented.surfaceFeatures
											.historicalStatus,
									]
										.filter(Boolean)
										.join(" · ")}
								</RouteAside>
								{presentation === "Card" &&
								shownInSubHeader &&
								cardEnding ? (
									<>
										<span
											aria-hidden="true"
											className="text-ink-faint"
										>
											·
										</span>
										<span
											data-slot="surface-card-ending"
											className="font-mono text-xs text-ink-faint"
										>
											{cardEnding}
										</span>
									</>
								) : null}
							</div>
							{showRowConcepts ? (
								<ConceptChipRow
									concepts={analysis.concepts}
									follow={PresentationCapabilities.follow}
									dataSlot="surface-analysis-concepts"
									className="pl-5"
								/>
							) : null}
						</div>
					);
					if (active && !isActive) {
						return (
							<NoteMorphReveal
								as="li"
								key={analysis.analysisKey}
								visibility="sheet"
							>
								{row}
							</NoteMorphReveal>
						);
					}
					return (
						<li
							key={analysis.analysisKey}
							data-active={isActive || undefined}
						>
							{row}
						</li>
					);
				})}
			</NoteList>
			{otherCount > 0 ? (
				<NoteMorphReveal visibility="card">
					<NoteAside as="p" className="mt-2 tabular-nums">
						{otherCount === 1
							? "1 other reading of this form"
							: `${otherCount} other readings of this form`}
					</NoteAside>
				</NoteMorphReveal>
			) : null}
			{hasCardConcepts ? (
				<NoteMorphReveal visibility="card">
					<div className="mt-3 border-t border-hairline pt-2.5">
						<ConceptChipRow
							concepts={cardConcepts}
							follow={PresentationCapabilities.follow}
							cardCap={3}
							interactiveOnDeck
							dataSlot="surface-card-concept-chips"
						/>
					</div>
				</NoteMorphReveal>
			) : null}
			{pagination?.hasMore ? (
				<LoadMore
					label="Load more analyses"
					isLoading={pagination.isLoading}
					loadMore={pagination.loadMore}
				/>
			) : null}
			{pagination?.error ? (
				<p className="mt-2 text-sm text-destructive" role="alert">
					{pagination.error}
				</p>
			) : null}
		</NoteSection>
	);
}) satisfies SurfaceDefaultRenderer;
