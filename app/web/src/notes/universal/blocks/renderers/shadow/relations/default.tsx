import {
	IconSwap,
	LinkButton,
	NoteList,
	NoteMorphReveal,
	NoteSection,
} from "lego";
import { BrushCleaningIcon, LoaderCircleIcon } from "lucide-react";
import { relationSingularLabel } from "../../../../../../../shared/relation-labels";
import {
	formatCoreFeatureEntries,
	formatLemmaClassLine,
} from "../../../../caption/metadata";
import { citationText } from "../../../citation";
import type { GrammaticalDefaultRenderer } from "../../../renderer";
import { RouteAside } from "../../common/features";
import { LoadMore } from "../../common/load-more";
import { RelationMark } from "../../common/relation-mark";
import { RouteMark } from "../../common/route-mark";

type ShadowRelationsProps = Parameters<GrammaticalDefaultRenderer<"Shadow">>[0];

function structuralAspectLabel(aspect: string): string {
	switch (aspect) {
		case "breakdown":
			return "Appears in word breakdown";
		case "source":
			return "Named as base source word";
		default:
			return "Referenced in structure";
	}
}

/**
 * Learner-facing unmet-word card for a Shadow (ADR 0059): frames the word as
 * not yet encountered in reading, displays any enriched sense gloss hint, lists
 * referencing words with human relation labels and glosses, and tucks manual
 * cleanup behind a quiet sheet-only Maintenance disclosure.
 */
function ShadowRelations({
	noteData,
	PresentationCapabilities,
	Citation,
}: ShadowRelationsProps) {
	const { references, cleanup } = PresentationCapabilities;
	const { candidates } = noteData.inspection;
	const referrers = references.items.flatMap((referrer) => {
		const structuralReferences = referrer.structuralReferences.filter(
			({ aspect, path }) =>
				!(aspect === "breakdown" && path.startsWith("constituents.")) &&
				aspect !== "source",
		);
		return referrer.pendingRelations.length > 0 ||
			structuralReferences.length > 0
			? [{ ...referrer, structuralReferences }]
			: [];
	});
	const pendingCleanupRows = referrers.flatMap((referrer) =>
		referrer.pendingRelations.map((pending) => ({
			locatorKey: pending.locatorKey,
			relation: pending.relation,
			sourceForm: referrer.reading.canonicalForm,
		})),
	);
	if (
		referrers.length === 0 &&
		candidates.length === 0 &&
		!noteData.senseGlossHint
	) {
		return null;
	}

	return (
		<>
			<div className="rounded-lg border border-hairline bg-ink/[0.025] px-3 py-2 text-xs leading-relaxed text-ink-soft">
				<span className="font-medium text-ink">
					Not yet met in your reading
				</span>
				{noteData.senseGlossHint ? (
					<span className="ms-1.5 text-ink-muted">
						— {noteData.senseGlossHint}
					</span>
				) : (
					<span className="ms-1.5 text-ink-muted">
						· Opens automatically once encountered in a text.
					</span>
				)}
			</div>

			{referrers.length > 0 ? (
				<NoteSection label="Connected words">
					<NoteList>
						{referrers.map((referrer) => (
							<li
								key={referrer.reading.readingId}
								className="grid gap-1"
							>
								<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
									<span className="inline-flex items-baseline">
										<RouteMark hop="reachedFrom" />
										<LinkButton
											onClick={() =>
												PresentationCapabilities.follow(
													referrer.reading.target,
												)
											}
										>
											<span
												aria-hidden="true"
												className="me-[0.35em] text-ink"
											>
												{
													referrer.reading
														.emojiDescription
												}
											</span>
											<bdi>
												{citationText(
													Citation({
														...referrer.reading,
														lemma: referrer.reading,
													}),
												)}
											</bdi>
										</LinkButton>
									</span>
									{referrer.reading.gloss ? (
										<span className="text-xs text-ink-muted">
											{referrer.reading.gloss}
										</span>
									) : null}
								</div>
								{referrer.pendingRelations.length > 0 ||
								referrer.structuralReferences.length > 0 ? (
									<NoteList
										gap="tight"
										className="ms-7 text-[length:var(--note-aside-size,0.8125rem)] text-ink-soft"
									>
										{referrer.pendingRelations.map(
											(pending) => (
												<li
													key={pending.locatorKey}
													className="flex flex-wrap items-baseline gap-x-1.5"
												>
													<RelationMark
														relation={
															pending.relation
														}
													/>
													<span>
														{relationSingularLabel(
															pending.relation,
														)}
													</span>
													{pending.senseGlossHint ? (
														<span className="text-xs text-ink-muted">
															·{" "}
															{
																pending.senseGlossHint
															}
														</span>
													) : null}
												</li>
											),
										)}
										{referrer.structuralReferences.map(
											(reference) => (
												<li
													key={`${reference.aspect}:${reference.path}`}
													className="text-xs text-ink-muted"
												>
													{structuralAspectLabel(
														reference.aspect,
													)}
												</li>
											),
										)}
									</NoteList>
								) : null}
							</li>
						))}
					</NoteList>
					{references.hasMore ? (
						<LoadMore
							label="Load more connections"
							isLoading={references.isLoading}
							loadMore={references.loadMore}
						/>
					) : null}
					{references.error ? (
						<p
							className="mt-2 text-sm text-destructive"
							role="alert"
						>
							{references.error}
						</p>
					) : null}
				</NoteSection>
			) : null}

			{candidates.length > 0 ? (
				<NoteSection label="Possible matches" visibility="sheet">
					<NoteList>
						{candidates.map((candidate) => (
							<li key={candidate.lemmaId}>
								<span className="inline-flex items-baseline">
									<RouteMark hop="candidate" />
									<LinkButton
										onClick={() =>
											PresentationCapabilities.follow(
												candidate.target,
											)
										}
									>
										<bdi>{candidate.canonicalForm}</bdi>
									</LinkButton>
								</span>
								<RouteAside>
									{[
										formatLemmaClassLine(
											candidate.family,
											candidate.kind,
										),
										...formatCoreFeatureEntries(
											noteData.descriptor.language,
											candidate.coreFeatures,
										),
									].join(" · ")}
								</RouteAside>
							</li>
						))}
					</NoteList>
				</NoteSection>
			) : null}

			{cleanup.resolve && pendingCleanupRows.length > 0 ? (
				<NoteMorphReveal visibility="sheet">
					<details className="mt-3 border-t border-hairline pt-2 text-xs text-ink-muted">
						<summary className="cursor-pointer select-none font-medium text-ink-soft hover-fine:hover:text-ink">
							Maintenance ({pendingCleanupRows.length})
						</summary>
						<ul className="mt-2 grid gap-1.5">
							{pendingCleanupRows.map((row) => (
								<li
									key={row.locatorKey}
									className="flex flex-wrap items-center justify-between gap-2"
								>
									<span>
										{row.sourceForm} ·{" "}
										{relationSingularLabel(row.relation)}
									</span>
									<LinkButton
										tone="quiet"
										className="text-xs"
										disabled={
											cleanup.activeLocator !== null
										}
										onClick={() =>
											void cleanup.resolve?.(
												row.locatorKey,
											)
										}
									>
										<IconSwap
											active={
												cleanup.activeLocator ===
												row.locatorKey
											}
											idle={<BrushCleaningIcon />}
											busy={
												<LoaderCircleIcon className="animate-spin" />
											}
										/>
										Remove link
									</LinkButton>
								</li>
							))}
						</ul>
					</details>
				</NoteMorphReveal>
			) : null}

			{cleanup.outcome ? (
				<p className="mt-3 text-sm text-ink-soft" role="status">
					{cleanup.outcome}
				</p>
			) : null}
			{cleanup.actionError ? (
				<p className="mt-3 text-sm text-destructive" role="alert">
					{cleanup.actionError}
				</p>
			) : null}
		</>
	);
}

export const renderDefaultShadowRelations = ((props) => (
	<ShadowRelations {...props} />
)) satisfies GrammaticalDefaultRenderer<"Shadow">;
