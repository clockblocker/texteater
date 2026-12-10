import { LinkButton, NoteAside } from "lego";

import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { NoteDataFor } from "../../../../note/data";

type SourceLink = NonNullable<NoteDataFor<"Reading">["sourceLinks"]>[number];

/**
 * A Source (ADR 0050), DWDS's Grundform: `from laufen`. A drifted participle
 * reads `historically the participle of` (ADR 0036). An unmet Source wears
 * the same calm Tier-2 dashed ghost pill as unmet constituents (zero LockIcon).
 */
export function SourceLine({
	link,
	follow,
}: {
	readonly link: SourceLink;
	readonly follow: (target: WorkspaceTarget) => void;
}) {
	const drifted = link.meaning === "Drifted";
	const label = drifted ? "historically the participle of" : "from";
	const pending = link.target.kind === "Shadow";
	return (
		<div
			data-breakdown-line="source"
			className="flex flex-wrap items-baseline gap-x-2 gap-y-1"
		>
			{drifted ? (
				<span className="text-xs font-normal text-ink-soft">
					{label}
				</span>
			) : (
				<NoteAside>{label}</NoteAside>
			)}
			<LinkButton
				tone={pending ? "quiet" : drifted ? "quiet" : "link"}
				data-constituent-chip={pending ? "" : undefined}
				data-constituent-tier={pending ? "unmet" : "known"}
				className={
					pending
						? "inline-flex items-baseline rounded-[6px] border border-dashed border-line bg-transparent px-2 py-0.5 text-[0.9375em] font-normal text-ink-soft! transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.96] hover-fine:hover:border-line-strong hover-fine:hover:text-ink! motion-reduce:transition-none"
						: drifted
							? "text-[length:var(--note-aside-size,0.875rem)]"
							: undefined
				}
				onClick={() => follow(link.target)}
				{...(pending
					? {
							"aria-label": `${link.targetCanonicalForm}, look up word`,
						}
					: {})}
			>
				<bdi>{link.targetCanonicalForm}</bdi>
			</LinkButton>
		</div>
	);
}
