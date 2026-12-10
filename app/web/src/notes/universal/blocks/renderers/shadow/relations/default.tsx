import {
	IconSwap,
	LinkButton,
	NoteList,
	NoteMorphReveal,
	NoteSection,
} from "lego";
import {
	BookOpenIcon,
	BrushCleaningIcon,
	ChevronRightIcon,
	LoaderCircleIcon,
} from "lucide-react";
import { genderToLinkTone } from "@/views/lenses/lens-badges";
import type { GrammaticalGender } from "../../../../../../../shared/grammatical-gender";
import { sharedLanguageAdapter } from "../../../../../../../shared/languages/registry";
import { relationSingularLabel } from "../../../../../../../shared/relation-labels";
import { isSupportedTargetLanguage } from "../../../../../../../shared/supported-target-language";
import {
	formatCoreFeatureEntries,
	formatLemmaClassLine,
} from "../../../../caption/metadata";
import { citationText } from "../../../citation";
import type { GrammaticalDefaultRenderer } from "../../../renderer";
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

function articleForCandidate(
	language: string,
	kind: string,
	gender: string | undefined,
): string | null {
	if (kind !== "NOUN" || !gender || !isSupportedTargetLanguage(language)) {
		return null;
	}
	const adapter = sharedLanguageAdapter(language);
	if (!adapter) return null;
	const normalized =
		gender === "Common" ? "Com" : (gender as GrammaticalGender);
	return adapter.nounArticleByGender[normalized] ?? null;
}

type ShadowCandidate =
	ShadowRelationsProps["noteData"]["inspection"]["candidates"][number];
type ShadowLookupCapability =
	ShadowRelationsProps["PresentationCapabilities"]["lookup"];

function candidateToneClass(gender: string | undefined): string {
	switch (genderToLinkTone(gender)) {
		case "masculine":
			return "text-gender-masc";
		case "feminine":
			return "text-gender-fem";
		case "neuter":
			return "text-gender-neut";
		default:
			return "text-link";
	}
}

function collectUsedInWords(
	formations: ShadowRelationsProps["noteData"]["formations"],
	references: ShadowRelationsProps["PresentationCapabilities"]["references"]["items"],
): string[] {
	const seen = new Set<string>();
	const words: string[] = [];
	const pushWord = (form: string) => {
		if (words.length >= 4 || seen.has(form)) return;
		seen.add(form);
		words.push(form);
	};
	for (const group of formations) {
		for (const member of group.formations) pushWord(member.canonicalForm);
	}
	for (const ref of references) pushWord(ref.reading.canonicalForm);
	return words;
}

function ShadowCandidateCard({
	candidate,
	language,
	follow,
}: {
	readonly candidate: ShadowCandidate;
	readonly language: string;
	readonly follow: ShadowRelationsProps["PresentationCapabilities"]["follow"];
}) {
	const article = articleForCandidate(
		language,
		candidate.kind,
		candidate.gender,
	);
	const directTarget = candidate.directReadingId
		? ({ kind: "Reading", readingId: candidate.directReadingId } as const)
		: candidate.target;
	const meta = [
		formatLemmaClassLine(candidate.family, candidate.kind),
		...(Array.isArray(candidate.coreFeatures)
			? formatCoreFeatureEntries(language, candidate.coreFeatures)
			: []),
	]
		.filter(Boolean)
		.join(" · ");

	return (
		<li>
			<button
				type="button"
				data-slot="shadow-candidate-card"
				onClick={() => follow(directTarget)}
				className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-hairline bg-paper px-3.5 py-2.5 text-start transition-[background-color,border-color,scale] duration-150 active:scale-[0.99] hover-fine:hover:border-line-strong hover-fine:hover:bg-raised/60 focus-visible:outline-2 focus-visible:outline-link motion-reduce:transition-none"
			>
				<div className="flex min-w-0 flex-col gap-0.5">
					<div className="flex flex-wrap items-baseline gap-1.5">
						{candidate.emojiDescription ? (
							<span aria-hidden="true">
								{candidate.emojiDescription}
							</span>
						) : null}
						<span
							className={`font-medium ${candidateToneClass(candidate.gender)}`}
						>
							{article ? (
								<span className="me-1 font-normal opacity-80">
									{article}
								</span>
							) : null}
							<bdi>{candidate.canonicalForm}</bdi>
						</span>
						{(candidate.readingCount ?? 0) > 1 ? (
							<span className="font-mono text-[0.6875rem] tabular-nums text-ink-faint">
								{candidate.readingCount} senses
							</span>
						) : null}
					</div>
					{candidate.gloss ? (
						<p className="line-clamp-2 text-xs text-ink-soft">
							{candidate.gloss}
						</p>
					) : meta ? (
						<p className="text-xs text-ink-muted">{meta}</p>
					) : null}
				</div>
				<ChevronRightIcon
					aria-hidden="true"
					className="size-4 shrink-0 text-ink-faint"
				/>
			</button>
		</li>
	);
}

function ShadowCandidatesSection({
	candidates,
	language,
	canonicalForm,
	lookup,
	follow,
}: {
	readonly candidates: readonly ShadowCandidate[];
	readonly language: string;
	readonly canonicalForm: string;
	readonly lookup: ShadowLookupCapability;
	readonly follow: ShadowRelationsProps["PresentationCapabilities"]["follow"];
}) {
	return (
		<NoteSection
			label={
				candidates.length === 1
					? "Possible match"
					: "Choose the meaning"
			}
		>
			<ul data-slot="shadow-candidates" className="flex flex-col gap-2">
				{candidates.map((candidate) => (
					<ShadowCandidateCard
						key={candidate.lemmaId}
						candidate={candidate}
						language={language}
						follow={follow}
					/>
				))}
			</ul>

			{lookup ? (
				<div className="mt-3 flex flex-col gap-1.5">
					<button
						type="button"
						data-slot="shadow-lookup-another-cta"
						disabled={lookup.pending}
						onClick={() =>
							void lookup.resolve({ forceNewSense: true })
						}
						className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-line bg-transparent px-3 py-1.5 text-xs font-medium text-ink-soft transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.97] hover-fine:hover:border-line-strong hover-fine:hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-link"
					>
						{lookup.pending ? (
							<LoaderCircleIcon className="size-3.5 animate-spin" />
						) : (
							<BookOpenIcon className="size-3.5" />
						)}
						<span>
							{lookup.pending
								? "Looking up…"
								: `Look up another “${canonicalForm}”`}
						</span>
					</button>
					{lookup.error ? (
						<p className="text-xs text-destructive" role="alert">
							{lookup.error}
						</p>
					) : null}
				</div>
			) : null}
		</NoteSection>
	);
}

function ShadowUnmetCallout({
	canonicalForm,
	senseGlossHint,
	usedInWords,
	lookup,
}: {
	readonly canonicalForm: string;
	readonly senseGlossHint: string | undefined;
	readonly usedInWords: readonly string[];
	readonly lookup: ShadowLookupCapability;
}) {
	return (
		<div
			data-slot="shadow-unmet-callout"
			className="mt-3 flex flex-col gap-3 rounded-xl border border-hairline bg-raised/35 px-4 py-3.5"
		>
			<div className="flex flex-col gap-1">
				{senseGlossHint ? (
					<p className="text-sm text-ink">{senseGlossHint}</p>
				) : null}
				{usedInWords.length > 0 ? (
					<p className="text-xs leading-relaxed text-ink-soft">
						Used in{" "}
						<span className="font-medium text-ink">
							{usedInWords.join(", ")}
						</span>
						.
					</p>
				) : (
					<p className="text-xs leading-relaxed text-ink-soft">
						This word is referenced in your reading but has not been
						looked up yet.
					</p>
				)}
			</div>
			{lookup ? (
				<div className="flex flex-col gap-1.5">
					<button
						type="button"
						data-slot="shadow-lookup-cta"
						disabled={lookup.pending}
						onClick={() => void lookup.resolve()}
						className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg bg-control-active px-3.5 py-1.5 text-xs font-medium text-ink shadow-2xs transition-[background-color,color,scale] duration-150 active:scale-[0.97] hover-fine:hover:bg-control-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-link"
					>
						{lookup.pending ? (
							<LoaderCircleIcon className="size-3.5 animate-spin" />
						) : (
							<BookOpenIcon className="size-3.5" />
						)}
						<span>
							{lookup.pending
								? `Looking up ${canonicalForm}…`
								: `Look up ${canonicalForm}`}
						</span>
					</button>
					{lookup.error ? (
						<p className="text-xs text-destructive" role="alert">
							{lookup.error}
						</p>
					) : null}
				</div>
			) : null}
		</div>
	);
}

/**
 * Actionable Unmet Word & Homograph Disambiguation Sheet (ADR 0050, ADR 0059):
 * - When `candidates.length === 0`: displays context (`Used in Meteoritenhagel`)
 *   and a primary `Look up [word]` CTA that resolves on demand and morphs in place.
 * - When `candidates.length >= 1`: displays rich gender/article + emoji + gloss
 *   candidate cards linking straight to 1-Reading Notes (or Lemma Notes), plus a
 *   secondary `Look up another [word]` CTA (`forceNewSense: true`).
 * - Zero `LockIcon`; manual relation cleanup stays tucked inside Maintenance.
 */
function ShadowRelations({
	noteData,
	PresentationCapabilities,
	Citation,
}: ShadowRelationsProps) {
	const { references, cleanup, lookup } = PresentationCapabilities;
	const { candidates } = noteData.inspection;
	const { descriptor } = noteData;
	const usedInWords = collectUsedInWords(
		noteData.formations,
		references.items,
	);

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

	return (
		<>
			{candidates.length > 0 ? (
				<ShadowCandidatesSection
					candidates={candidates}
					language={descriptor.language}
					canonicalForm={descriptor.canonicalForm}
					lookup={lookup}
					follow={PresentationCapabilities.follow}
				/>
			) : (
				<ShadowUnmetCallout
					canonicalForm={descriptor.canonicalForm}
					senseGlossHint={noteData.senseGlossHint}
					usedInWords={usedInWords}
					lookup={lookup}
				/>
			)}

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
