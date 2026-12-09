import { GrammarChip, NoteMorphReveal } from "lego";
import type { SurfacePresentationCapabilities } from "../../../../note/capabilities";
import type { NoteDataFor } from "../../../../note/data";
import { ConceptChipRow } from "../../common/concept-chips";

/**
 * Surface Note glow-up sub-header rendered directly beneath the Surface
 * Heading (ADR 0060):
 * 1. Clickable Grammar Chips for the active analysis (always visible on Sheet
 *    and Card when present so `unterschiedlichen` -> `Dativ`, `Adjective endings`).
 * 2. Deterministic Anchor Strip (`unterschiedlich -> unterschiedlich·en` or
 *    `gehen -> ging`) plus clickable already-met sibling Surface forms.
 */
export function SurfaceSubHeader({
	note,
	capabilities,
}: {
	readonly note: NoteDataFor<"Surface">;
	readonly capabilities: SurfacePresentationCapabilities;
}) {
	const active =
		note.analyses.find(
			({ analysisKey }) => analysisKey === capabilities.activeAnalysisKey,
		) ?? (note.analyses.length === 1 ? note.analyses[0] : undefined);
	const activeConcepts = active?.concepts;
	const strip = note.anchorStrip;
	const hasConcepts = Boolean(activeConcepts && activeConcepts.length > 0);
	const hasStrip = Boolean(strip);
	if (!hasConcepts && !hasStrip) return null;

	const language = note.target.language;

	return (
		<div data-slot="surface-subheader" className="flex flex-col gap-2.5">
			{hasConcepts ? (
				<ConceptChipRow
					concepts={activeConcepts}
					follow={capabilities.follow}
					dataSlot="surface-concept-chips"
				/>
			) : null}

			{strip ? (
				<NoteMorphReveal visibility="sheet">
					<div
						data-slot="surface-anchor-strip"
						data-target-lang={language}
						className="flex flex-col gap-2 rounded-lg border border-hairline bg-paper px-3 py-2"
					>
						<div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
							<span className="text-[11px] font-medium tracking-[0.04em] text-ink-muted uppercase">
								Form
							</span>
							<bdi
								lang={language}
								className="target-script text-ink-soft"
							>
								{strip.baseForm}
							</bdi>
							<span
								aria-hidden="true"
								className="text-xs text-ink-faint"
							>
								→
							</span>
							{strip.stemDiff ? (
								<bdi
									lang={language}
									className="target-script font-medium text-ink"
								>
									<span>{strip.stemDiff.stem}</span>
									<span
										aria-hidden="true"
										className="px-0.5 text-ink-faint"
									>
										·
									</span>
									<span className="rounded-[3px] bg-guide-effect-bg px-0.5 text-guide-effect-ink">
										{strip.stemDiff.ending}
									</span>
								</bdi>
							) : (
								<bdi
									lang={language}
									className={
										strip.isStemChange
											? "target-script rounded-[3px] bg-guide-trigger-bg px-1 font-medium text-guide-trigger-ink"
											: "target-script font-medium text-ink"
									}
								>
									{strip.currentForm}
								</bdi>
							)}
						</div>

						{strip.siblingSurfaces &&
						strip.siblingSurfaces.length > 0 ? (
							<div
								data-slot="surface-anchor-siblings"
								className="flex flex-wrap items-center gap-1.5 border-t border-hairline pt-1.5"
							>
								<span className="text-[11px] text-ink-faint">
									Also met:
								</span>
								{strip.siblingSurfaces.map((sibling) => (
									<GrammarChip
										key={sibling.surfaceKey}
										size="sm"
										label={
											<bdi
												lang={language}
												className="target-script"
											>
												{sibling.normalizedSurface}
											</bdi>
										}
										onClick={() =>
											capabilities.follow({
												kind: "Surface",
												language,
												normalizedSurface:
													sibling.normalizedSurface,
											})
										}
									/>
								))}
							</div>
						) : null}
					</div>
				</NoteMorphReveal>
			) : null}
		</div>
	);
}
