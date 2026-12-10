import { LinkButton, NoteMorphReveal } from "lego";
import {
	lemmaTitle,
	surfaceFormDescription,
} from "../../../../caption/caption";
import { captionLanguages } from "../../../../caption/heading-caption";
import { formatLemmaClassLine } from "../../../../caption/metadata";
import type { SurfacePresentationCapabilities } from "../../../../note/capabilities";
import type { NoteDataFor } from "../../../../note/data";
import { ConceptChipRow } from "../../common/concept-chips";
import { genderTone } from "../../common/feature-values";

type SurfaceAnalysis = NoteDataFor<"Surface">["analyses"][number];

function resolveSurfaceIdentity(
	note: NoteDataFor<"Surface">,
	active: SurfaceAnalysis,
) {
	const languages = captionLanguages(note.target.language);
	const lemmaLabel = languages
		? lemmaTitle(active.presented.lemma, languages.target)
		: active.presented.lemma.canonicalForm;
	const formDetail =
		(languages
			? surfaceFormDescription(active.presented, languages)
			: null) ??
		formatLemmaClassLine(
			active.presented.lemma.family,
			active.presented.lemma.kind,
		).toLowerCase();
	const rawEnding = note.anchorStrip?.stemDiff?.ending;
	const ending = rawEnding
		? rawEnding.startsWith("-")
			? rawEnding
			: `-${rawEnding}`
		: null;
	return {
		lemmaLabel,
		lemmaTone: genderTone(active.presented.lemma) ?? ("link" as const),
		formDetail,
		ending,
	};
}

/**
 * Surface Note Direction B sub-header rendered flush under H1:
 * - Beat 1 (Sheet-only via `NoteMorphReveal`, Geist Sans): clickable Lemma link
 *   (sole `--link` accent, zero resting underline) · concise inflection/POS
 *   description · bare monospace suffix (`-en`) when stem-diff ending exists.
 * - Beat 2: borderless Whisper-Chrome grammar concept chips (`gap-2`).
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
		) ??
		(note.analyses.length === 1 && note.isDone
			? note.analyses[0]
			: undefined);
	const activeConcepts = active?.concepts;
	const hasConcepts = Boolean(activeConcepts && activeConcepts.length > 0);
	if (!active && !hasConcepts) return null;

	const identity = active ? resolveSurfaceIdentity(note, active) : null;

	return (
		<NoteMorphReveal visibility="sheet">
			<div data-slot="surface-subheader" className="flex flex-col">
				{active && identity ? (
					<div
						data-slot="surface-identity"
						className={`flex flex-wrap items-baseline gap-x-2 gap-y-1 font-sans text-sm leading-snug${hasConcepts ? " pb-3" : ""}`}
					>
						<LinkButton
							tone={identity.lemmaTone}
							onClick={() =>
								capabilities.follow(active.lemmaTarget)
							}
						>
							<bdi lang={note.target.language}>
								{identity.lemmaLabel}
							</bdi>
						</LinkButton>
						{identity.formDetail ? (
							<>
								<span
									aria-hidden="true"
									className="text-ink-faint"
								>
									·
								</span>
								<span className="text-ink-muted">
									{identity.formDetail}
								</span>
							</>
						) : null}
						{identity.ending ? (
							<>
								<span
									aria-hidden="true"
									className="text-ink-faint"
								>
									·
								</span>
								<span
									data-slot="surface-ending"
									className="font-mono text-xs text-ink-faint"
								>
									{identity.ending}
								</span>
							</>
						) : null}
					</div>
				) : null}

				{hasConcepts ? (
					<ConceptChipRow
						concepts={activeConcepts}
						follow={capabilities.follow}
						cardCap={3}
						dataSlot="surface-concept-chips"
					/>
				) : null}
			</div>
		</NoteMorphReveal>
	);
}
