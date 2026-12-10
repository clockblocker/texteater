import { NoteTitle, NoteTitleRow } from "lego";

import { formatLemmaClassLine } from "../../../../caption/metadata";
import type { GrammaticalDefaultRenderer } from "../../../renderer";

/**
 * Heading for an Unmet Word or Homograph Disambiguation Sheet (ADR 0050):
 * crisp headword with zero LockIcon chrome and a calm status line naming
 * whether the word is unmet or has matching homograph candidates.
 */
export const renderDefaultShadowHeading = (({ noteData }) => {
	const { descriptor, inspection } = noteData;
	const candidateCount = inspection.candidates.length;
	const statusLine =
		candidateCount === 0
			? "Not in dictionary yet"
			: candidateCount === 1
				? "1 matching entry"
				: `${candidateCount} matching entries`;
	const classLine = formatLemmaClassLine(descriptor.family, descriptor.kind);

	return (
		<header>
			<NoteTitleRow>
				<NoteTitle data-shadow-title="" lang={descriptor.language}>
					<bdi>{descriptor.canonicalForm}</bdi>
				</NoteTitle>
			</NoteTitleRow>
			<div
				data-slot="shadow-subheader"
				className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted"
			>
				{classLine ? <span>{classLine}</span> : null}
				{classLine ? (
					<span aria-hidden="true" className="text-ink-faint">
						·
					</span>
				) : null}
				<span className="tabular-nums">{statusLine}</span>
			</div>
		</header>
	);
}) satisfies GrammaticalDefaultRenderer<"Shadow">;
