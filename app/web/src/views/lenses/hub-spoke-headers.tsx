import { GrammarChip } from "lego";
import { ChevronRightIcon, LoaderCircleIcon, SparklesIcon } from "lucide-react";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { HubSpokeLensData } from "./hub-spoke-lens";

type MorphemeHeaderData = NonNullable<HubSpokeLensData["morphemeHeader"]>;
type MorphemeFormalCueView = NonNullable<
	MorphemeHeaderData["formalCues"]
>[number];
type RootHeaderData = NonNullable<HubSpokeLensData["rootHeader"]>;

function formalCueToneStyle(tone: MorphemeFormalCueView["tone"]): {
	readonly backgroundColor: string;
	readonly color: string;
} | null {
	switch (tone) {
		case "masculine":
			return {
				backgroundColor: "var(--guide-masc-bg)",
				color: "var(--guide-masc-ink)",
			};
		case "feminine":
			return {
				backgroundColor: "var(--guide-fem-bg)",
				color: "var(--guide-fem-ink)",
			};
		case "neuter":
			return {
				backgroundColor: "var(--guide-neut-bg)",
				color: "var(--guide-neut-ink)",
			};
		case "common":
			return {
				backgroundColor: "var(--guide-comm-bg)",
				color: "var(--guide-comm-ink)",
			};
		case "trigger":
			return {
				backgroundColor: "var(--guide-trigger-bg)",
				color: "var(--guide-trigger-ink)",
			};
		case "effect":
			return {
				backgroundColor: "var(--guide-effect-bg)",
				color: "var(--guide-effect-ink)",
			};
		case "contrast":
			return {
				backgroundColor: "var(--guide-contrast-bg)",
				color: "var(--guide-contrast-ink)",
			};
		default:
			return null;
	}
}

function FormalCuePills({
	cues,
	onOpenTarget,
}: {
	readonly cues?: readonly MorphemeFormalCueView[];
	readonly onOpenTarget: (target: WorkspaceTarget) => void;
}) {
	if (!cues || cues.length === 0) return null;
	return (
		<div
			data-slot="morpheme-formal-cues"
			className="flex flex-wrap items-center gap-1.5 pt-0.5"
		>
			{cues.map((cue) => {
				const toneStyle = formalCueToneStyle(cue.tone);
				return (
					<button
						key={`${cue.guideId}#${cue.bandId}`}
						type="button"
						data-slot="morpheme-formal-cue"
						data-cue-certainty={cue.certainty}
						data-cue-target={`${cue.guideId}#${cue.bandId}`}
						title={`${cue.guideTitle} · ${cue.bandLabel}`}
						onClick={() => onOpenTarget(cue.target)}
						style={toneStyle ?? undefined}
						className={`group inline-flex cursor-pointer touch-manipulation items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-[opacity,scale] duration-150 active:scale-[0.97] hover-fine:hover:opacity-90 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link ${
							toneStyle
								? ""
								: "border border-hairline bg-paper text-ink"
						}`}
					>
						<span>{cue.label}</span>
						{cue.condition ? (
							<span className="opacity-75">
								· {cue.condition}
							</span>
						) : null}
						<ChevronRightIcon
							aria-hidden="true"
							className="size-3 shrink-0 opacity-75 transition-transform duration-150 hover-fine:group-hover:translate-x-0.5 motion-reduce:transition-none"
						/>
					</button>
				);
			})}
		</div>
	);
}

export function MorphemeHubHeader({
	morpheme,
	onOpenTarget,
}: {
	readonly morpheme: MorphemeHeaderData;
	readonly onOpenTarget: (target: WorkspaceTarget) => void;
}) {
	const senses = morpheme.senses ?? [];
	const seeGuideId = morpheme.seeGuideId;
	const coveredGuideIds = new Set<string>();
	for (const cue of morpheme.formalCues ?? []) {
		coveredGuideIds.add(cue.guideId);
	}
	for (const sense of senses) {
		for (const cue of sense.formalCues ?? []) {
			coveredGuideIds.add(cue.guideId);
		}
	}
	const showFallbackSeeGuide =
		seeGuideId !== undefined && !coveredGuideIds.has(seeGuideId);

	return (
		<div
			data-slot="morpheme-hub-header"
			className="mt-3 flex flex-col gap-3 rounded-xl border border-hairline bg-raised/35 px-4 py-3.5"
		>
			{senses.length > 1 ? (
				<ol
					data-slot="morpheme-senses"
					className="flex flex-col gap-2.5"
				>
					{senses.map((sense, idx) => (
						<li
							key={`${sense.label ?? idx}:${sense.gloss}`}
							className="flex flex-col gap-1 border-b border-hairline/60 pb-2.5 last:border-b-0 last:pb-0"
						>
							<div className="flex flex-wrap items-baseline gap-2">
								<span className="font-mono text-[0.6875rem] tabular-nums text-ink-faint">
									{idx + 1}.
								</span>
								{sense.label ? (
									<span className="text-xs font-medium text-ink-soft">
										{sense.label}
									</span>
								) : null}
								{sense.derivedPos || sense.derivedGender ? (
									<span className="text-[0.6875rem] text-ink-faint">
										{[sense.derivedPos, sense.derivedGender]
											.filter(Boolean)
											.join(" · ")}
									</span>
								) : null}
							</div>
							<p className="text-sm font-medium text-ink">
								{sense.gloss}
							</p>
							<p className="text-xs leading-relaxed text-ink-soft">
								{sense.coreFunction}
							</p>
							{sense.readingHint ? (
								<p className="text-xs italic text-ink-muted">
									{sense.readingHint}
								</p>
							) : null}
							<FormalCuePills
								cues={sense.formalCues}
								onOpenTarget={onOpenTarget}
							/>
						</li>
					))}
				</ol>
			) : (
				<div className="flex flex-col gap-1.5">
					<p className="text-sm font-medium text-ink">
						{morpheme.gloss}
					</p>
					<p className="text-xs leading-relaxed text-ink-soft">
						{morpheme.coreFunction}
					</p>
					<FormalCuePills
						cues={morpheme.formalCues}
						onOpenTarget={onOpenTarget}
					/>
				</div>
			)}

			{morpheme.allomorphs && morpheme.allomorphs.length > 0 ? (
				<p
					data-slot="morpheme-allomorphs"
					className="text-xs text-ink-muted"
				>
					<span className="text-ink-faint">Also appears as: </span>
					<span className="font-medium text-ink-soft">
						{morpheme.allomorphs.join(", ")}
					</span>
				</p>
			) : null}

			{morpheme.parts && morpheme.parts.length > 0 ? (
				<div
					data-slot="morpheme-parts"
					className="flex flex-wrap items-center gap-1.5 text-xs"
				>
					<span className="text-ink-faint">Built from:</span>
					{morpheme.parts.map((p, idx) => (
						<span
							key={`${p.kind}:${p.canonicalForm}`}
							className="inline-flex items-center gap-1.5"
						>
							{idx > 0 ? (
								<span
									aria-hidden="true"
									className="text-ink-faint"
								>
									+
								</span>
							) : null}
							<button
								type="button"
								onClick={() => onOpenTarget(p.target)}
								className="inline-flex cursor-pointer items-baseline gap-1 rounded-md border border-hairline bg-paper px-2 py-0.5 font-medium text-ink transition-colors hover-fine:hover:border-line-strong hover-fine:hover:text-link focus-visible:outline-2 focus-visible:outline-link"
							>
								<bdi>{p.canonicalForm}</bdi>
								{p.gloss ? (
									<span className="font-normal text-ink-muted">
										{p.gloss}
									</span>
								) : null}
							</button>
						</span>
					))}
				</div>
			) : null}

			{showFallbackSeeGuide ? (
				<div className="pt-0.5">
					<GrammarChip
						kind="link"
						label={morpheme.seeGuideTitle ?? "Read grammar guide"}
						onClick={() =>
							onOpenTarget({
								kind: "Guide",
								guideId: seeGuideId,
								...(morpheme.seeGuideTitle
									? { title: morpheme.seeGuideTitle }
									: {}),
							})
						}
					/>
				</div>
			) : null}
		</div>
	);
}

export function RootHubHeader({
	rootHeader,
	onExplainRoot,
	explainingRoot,
	explainRootError,
}: {
	readonly rootHeader: RootHeaderData;
	readonly onExplainRoot?: () => void;
	readonly explainingRoot: boolean;
	readonly explainRootError: string | null;
}) {
	return (
		<div
			data-slot="root-hub-header"
			className="mt-3 flex flex-col gap-2.5 rounded-xl border border-hairline bg-raised/35 px-4 py-3.5"
		>
			{rootHeader.storedReadings.length > 0 ? (
				<div
					data-slot="root-stored-explanations"
					className="flex flex-col gap-2"
				>
					{rootHeader.storedReadings.map((reading) => (
						<div
							key={reading.readingId}
							className="flex flex-col gap-1"
						>
							<div className="flex items-baseline gap-2">
								{reading.emojiDescription ? (
									<span aria-hidden="true">
										{reading.emojiDescription}
									</span>
								) : null}
								{reading.gloss ? (
									<p className="text-sm font-medium text-ink">
										{reading.gloss}
									</p>
								) : null}
							</div>
							{reading.definition ? (
								<p className="text-xs leading-relaxed text-ink-soft">
									{reading.definition}
								</p>
							) : null}
						</div>
					))}
				</div>
			) : (
				<div className="flex flex-wrap items-center justify-between gap-3">
					<p className="text-xs leading-relaxed text-ink-soft">
						Shared morphological root across the words below.
					</p>
					{onExplainRoot ? (
						<button
							type="button"
							data-slot="explain-root-cta"
							disabled={explainingRoot}
							onClick={onExplainRoot}
							className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-medium text-ink shadow-2xs transition-[background-color,border-color,scale] duration-150 active:scale-[0.97] hover-fine:hover:border-line-strong hover-fine:hover:bg-control-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-link"
						>
							{explainingRoot ? (
								<LoaderCircleIcon className="size-3.5 animate-spin" />
							) : (
								<SparklesIcon className="size-3.5 text-ink-muted" />
							)}
							<span>
								{explainingRoot
									? "Explaining root…"
									: "Explain root"}
							</span>
						</button>
					) : null}
				</div>
			)}
			{explainRootError ? (
				<p className="text-xs text-destructive" role="alert">
					{explainRootError}
				</p>
			) : null}
		</div>
	);
}
