import { Fragment, type ReactNode } from "react";
import type { SentenceSegmentView } from "@/views/reader-sentence-segments";
import {
	type SentenceStyleSpan,
	sliceStyledRuns,
} from "../../shared/sentence-decorations";

const WHITESPACE_ONLY = /^\s+$/u;
const PUNCTUATION_ONLY = /^[\p{P}\p{S}]+$/u;
const MAX_GLUED_RUN_CHARS = 32;
const MAX_ALWAYS_GLUED_PUNCT_CHARS = 4;

function isWhitespaceRun(run: readonly SentenceSegmentView[]): boolean {
	return (
		run.length === 1 &&
		(run[0]?.kind === "Whitespace" ||
			WHITESPACE_ONLY.test(run[0]?.text ?? ""))
	);
}

function isPunctuationRun(run: readonly SentenceSegmentView[]): boolean {
	return (
		run.length === 1 &&
		run[0]?.kind !== "ResolvableText" &&
		PUNCTUATION_ONLY.test(run[0]?.text ?? "")
	);
}

function runCharLength(run: readonly SentenceSegmentView[]): number {
	return run.reduce((sum, seg) => sum + seg.text.length, 0);
}

/**
 * Keeps punctuation glued to its adjacent word (`„Nun,`, `totschlagen,`, `Packan?“`)
 * so `<button>` inline-block boundaries never strand a comma or quote on a new line.
 */
export function groupPunctuationRuns(
	runs: readonly SentenceSegmentView[][],
): SentenceSegmentView[][] {
	const groups: SentenceSegmentView[][] = [];
	let pendingOpening = false;
	for (const run of runs) {
		if (isWhitespaceRun(run)) {
			groups.push(run);
			pendingOpening = false;
			continue;
		}
		if (isPunctuationRun(run)) {
			const previous = groups.at(-1);
			const punctLen = runCharLength(run);
			if (
				previous &&
				!isWhitespaceRun(previous) &&
				(punctLen <= MAX_ALWAYS_GLUED_PUNCT_CHARS ||
					runCharLength(previous) + punctLen <= MAX_GLUED_RUN_CHARS)
			) {
				previous.push(...run);
			} else {
				groups.push([...run]);
				pendingOpening = true;
			}
			continue;
		}
		const previous = groups.at(-1);
		if (
			pendingOpening &&
			previous &&
			(runCharLength(previous) <= MAX_ALWAYS_GLUED_PUNCT_CHARS ||
				runCharLength(previous) + runCharLength(run) <=
					MAX_GLUED_RUN_CHARS)
		) {
			previous.push(...run);
		} else {
			groups.push([...run]);
		}
		pendingOpening = false;
	}
	return groups;
}

/** Renders one segment's text with any overlapping learner `bold` / `italic` runs. */
export function renderStyledSegmentText(
	text: string,
	startOffset: number,
	spans: readonly SentenceStyleSpan[],
): ReactNode {
	if (spans.length === 0 || text.length === 0) return text;
	const runs = sliceStyledRuns(text, startOffset, spans);
	if (runs.length === 1 && !runs[0]?.bold && !runs[0]?.italic) return text;
	return runs.map((run) => {
		if (run.bold && run.italic) {
			return (
				<strong key={run.start} className="font-[680]">
					<em className="italic">{run.text}</em>
				</strong>
			);
		}
		if (run.bold) {
			return (
				<strong key={run.start} className="font-[680]">
					{run.text}
				</strong>
			);
		}
		if (run.italic) {
			return (
				<em key={run.start} className="italic">
					{run.text}
				</em>
			);
		}
		return <Fragment key={run.start}>{run.text}</Fragment>;
	});
}
