import { useAtomValue } from "@effect/atom-react";
import { CircularProgress } from "lego";
import { ExternalLinkIcon } from "lucide-react";
import type { Id } from "../../convex/_generated/dataModel";
import {
	activeScrollInspectorAtom,
	activeScrollProgressAtom,
} from "./workspace-shell-atoms";

const LANGUAGE_LABELS: Readonly<Record<string, string>> = {
	de: "German",
	nl: "Dutch",
	he: "Hebrew",
	en: "English",
};

function hostOfUrl(rawUrl: string): string {
	try {
		return new URL(rawUrl).hostname.replace(/^www\./u, "") || rawUrl;
	} catch {
		return rawUrl;
	}
}

export function InspectorNotebookTab({
	onSelectWord,
}: {
	readonly onSelectWord: (word: {
		readonly attestationId: Id<"attestations">;
		readonly sentenceId: string;
	}) => void;
}) {
	const activeScroll = useAtomValue(activeScrollInspectorAtom);
	const words = activeScroll?.encounteredWords ?? [];

	if (words.length === 0) {
		return (
			<div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
				<p className="text-[0.8125rem] font-medium text-ink-soft">
					No words collected yet
				</p>
				<p className="text-xs leading-relaxed text-ink-muted text-pretty">
					Words you look up in the active reading appear here for
					quick review.
				</p>
			</div>
		);
	}

	return (
		<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2.5">
			<ul className="flex flex-col gap-0.5">
				{words.map((word) => (
					<li key={`${word.sentenceId}:${word.attestationId}`}>
						<button
							type="button"
							onClick={() => onSelectWord(word)}
							className="flex w-full cursor-pointer touch-manipulation flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 text-start transition-[background-color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.985] active:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--surface-hover)]"
						>
							<span className="w-full truncate text-[0.8125rem] font-medium text-ink">
								<bdi>{word.text}</bdi>
							</span>
							{word.sentenceText ? (
								<span className="w-full truncate text-xs text-ink-muted">
									<bdi>{word.sentenceText}</bdi>
								</span>
							) : null}
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}

export function InspectorInfoTab() {
	const activeScroll = useAtomValue(activeScrollInspectorAtom);
	const scrollProgress = useAtomValue(activeScrollProgressAtom);

	if (!activeScroll) {
		return (
			<div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
				<p className="text-[0.8125rem] font-medium text-ink-soft">
					No reading open
				</p>
				<p className="text-xs leading-relaxed text-ink-muted text-pretty">
					Open a text from your library to see its details and
					progress here.
				</p>
			</div>
		);
	}

	const languageLabel = activeScroll.language
		? (LANGUAGE_LABELS[activeScroll.language] ?? activeScroll.language)
		: null;
	const progressPct =
		scrollProgress !== null
			? Math.round(Math.min(1, Math.max(0, scrollProgress)) * 100)
			: null;

	return (
		<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
			<h2 className="text-base leading-snug font-semibold tracking-[-0.015em] text-ink text-balance">
				<bdi>{activeScroll.title}</bdi>
			</h2>

			<dl className="mt-4 flex flex-col gap-3 text-xs">
				{languageLabel ? (
					<div className="flex items-baseline justify-between gap-3">
						<dt className="text-ink-muted">Language</dt>
						<dd className="font-medium text-ink">
							{languageLabel}
						</dd>
					</div>
				) : null}

				<div className="flex items-baseline justify-between gap-3">
					<dt className="text-ink-muted">Length</dt>
					<dd className="font-medium text-ink tabular-nums">
						{activeScroll.sentenceCount}{" "}
						{activeScroll.sentenceCount === 1
							? "sentence"
							: "sentences"}
					</dd>
				</div>

				<div className="flex items-center justify-between gap-3">
					<dt className="text-ink-muted">Reading progress</dt>
					<dd className="inline-flex items-center gap-1.5 font-medium text-ink tabular-nums">
						{progressPct !== null ? (
							<>
								<CircularProgress
									value={progressPct}
									max={100}
									size={14}
									label="Reading progress"
								/>
								<span>{progressPct}%</span>
							</>
						) : (
							<span className="text-ink-muted">0%</span>
						)}
					</dd>
				</div>

				{activeScroll.originalUrl ? (
					<div className="flex items-baseline justify-between gap-3">
						<dt className="shrink-0 text-ink-muted">Source</dt>
						<dd className="min-w-0 truncate">
							<a
								href={activeScroll.originalUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex max-w-full items-center gap-1 font-medium text-link underline-offset-2 hover:underline focus-visible:rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
							>
								<span className="truncate">
									{hostOfUrl(activeScroll.originalUrl)}
								</span>
								<ExternalLinkIcon
									className="size-3 shrink-0"
									aria-hidden="true"
								/>
							</a>
						</dd>
					</div>
				) : null}
			</dl>
		</div>
	);
}
