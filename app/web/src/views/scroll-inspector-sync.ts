import { useAtomSet } from "@effect/atom-react";
import { type RefObject, useEffect, useMemo } from "react";
import type { SentenceView } from "@/views/timed-transcript-list";
import {
	activeScrollInspectorAtom,
	activeScrollProgressAtom,
	type ScrollEncounteredWord,
	type ScrollHeadingItem,
} from "@/workspace/workspace-shell-atoms";
import type { Id } from "../../convex/_generated/dataModel";

function extractScrollHeadings(
	sentences: readonly SentenceView[],
): ScrollHeadingItem[] {
	const headings: ScrollHeadingItem[] = [];
	for (const sentence of sentences) {
		const text = sentence.heading?.trim();
		if (!text) continue;
		headings.push({
			sentenceId: sentence.sentenceId,
			position: sentence.position,
			text,
		});
	}
	return headings;
}

function formatEncounteredUnitText(
	sentence: SentenceView,
	members: readonly SentenceView["segments"][number][],
): string {
	const parts: string[] = [];
	let prevIndex: number | null = null;
	let prevFusionGroup: number | undefined;
	let prevSurface: string | undefined;
	for (const member of members) {
		const sameFused =
			(member.fusionGroup !== undefined &&
				member.fusionGroup === prevFusionGroup) ||
			(member.fusionGroup === undefined &&
				prevFusionGroup === undefined &&
				member.surface !== undefined &&
				member.surface === prevSurface &&
				prevIndex !== null &&
				member.index === prevIndex + 1);
		if (sameFused) {
			prevIndex = member.index;
			continue;
		}
		const token =
			member.surface !== undefined &&
			(member.fusionGroup !== undefined ||
				members.some(
					(other) =>
						other !== member && other.surface === member.surface,
				))
				? member.surface
				: member.text;
		if (prevIndex !== null) {
			const lastIndex = prevIndex;
			const hasGap = sentence.segments.some(
				(seg) =>
					seg.index > lastIndex &&
					seg.index < member.index &&
					seg.kind === "ResolvableText" &&
					seg.attestationId !== member.attestationId,
			);
			parts.push(hasGap ? " … " : " ");
		}
		parts.push(token);
		prevIndex = member.index;
		prevFusionGroup = member.fusionGroup;
		prevSurface = member.surface;
	}
	return parts.join("");
}

function extractEncounteredWords(
	sentences: readonly SentenceView[],
): ScrollEncounteredWord[] {
	const seen = new Set<Id<"attestations">>();
	const words: ScrollEncounteredWord[] = [];
	for (const sentence of sentences) {
		const grouped = new Map<
			Id<"attestations">,
			SentenceView["segments"][number][]
		>();
		for (const segment of sentence.segments) {
			if (
				segment.kind !== "ResolvableText" ||
				!segment.encountered ||
				!segment.attestationId
			) {
				continue;
			}
			const list = grouped.get(segment.attestationId);
			if (list) list.push(segment);
			else grouped.set(segment.attestationId, [segment]);
		}
		const sentenceText = sentence.stitchedText.trim();
		for (const [attestationId, members] of grouped) {
			const first = members[0];
			if (!first || seen.has(attestationId)) continue;
			seen.add(attestationId);
			const gender = members.find((member) => member.gender)?.gender;
			words.push({
				attestationId,
				sentenceId: sentence.sentenceId,
				segmentIndex: first.index,
				text: formatEncounteredUnitText(sentence, members),
				...(sentenceText ? { sentenceText } : {}),
				...(gender ? { gender } : {}),
			});
		}
	}
	return words;
}

/** Publishes passive rAF-throttled reading scroll progress to `activeScrollProgressAtom`. */
export function usePublishScrollProgress({
	ground,
	scrollId,
	loaded,
	reader,
}: {
	readonly ground: boolean;
	readonly scrollId: string | undefined;
	readonly loaded: boolean;
	readonly reader: RefObject<HTMLDivElement | null>;
}): void {
	const setProgress = useAtomSet(activeScrollProgressAtom);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- attaches passive rAF-throttled scroll and resize listeners on the Ground scroller to publish reading progress while mounted
	useEffect(() => {
		if (!ground || !scrollId || !loaded) return;
		const scroller =
			reader.current?.closest<HTMLElement>("[data-scroller]");
		if (!scroller) return;
		let frame = 0;
		let lastRatio = -1;
		const publish = () => {
			frame = 0;
			const maxScroll = Math.max(
				0,
				scroller.scrollHeight - scroller.clientHeight,
			);
			const raw =
				maxScroll > 0
					? Math.min(1, Math.max(0, scroller.scrollTop / maxScroll))
					: 0;
			const ratio = Math.round(raw * 1000) / 1000;
			if (ratio === lastRatio) return;
			lastRatio = ratio;
			setProgress(ratio);
		};
		const schedule = () => {
			if (frame === 0) frame = window.requestAnimationFrame(publish);
		};
		publish();
		scroller.addEventListener("scroll", schedule, { passive: true });
		const observer =
			typeof ResizeObserver !== "undefined"
				? new ResizeObserver(schedule)
				: null;
		observer?.observe(scroller);
		if (reader.current) observer?.observe(reader.current);
		return () => {
			if (frame !== 0) window.cancelAnimationFrame(frame);
			scroller.removeEventListener("scroll", schedule);
			observer?.disconnect();
			setProgress(null);
		};
	}, [ground, loaded, reader, scrollId, setProgress]);
}

/** Publishes active Ground Scroll headings & encountered words to Sidebar and Right Inspector. */
export function usePublishScrollInspector({
	ground,
	scrollId,
	title,
	language,
	originalUrl,
	sentences,
}: {
	readonly ground: boolean;
	readonly scrollId: string | undefined;
	readonly title: string;
	readonly language: string | undefined;
	readonly originalUrl: string | undefined;
	readonly sentences: readonly SentenceView[];
}): void {
	const setInspector = useAtomSet(activeScrollInspectorAtom);
	const headings = useMemo(
		() => (ground && scrollId ? extractScrollHeadings(sentences) : []),
		[ground, scrollId, sentences],
	);
	const encounteredWords = useMemo(
		() => (ground && scrollId ? extractEncounteredWords(sentences) : []),
		[ground, scrollId, sentences],
	);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- publishes active Ground Scroll metadata to the Sidebar and Right Inspector atom while mounted
	useEffect(() => {
		if (!ground || !scrollId) return;
		setInspector({
			scrollId,
			title,
			language,
			originalUrl,
			sentenceCount: sentences.length,
			headings,
			encounteredWords,
		});
		return () => setInspector(null);
	}, [
		encounteredWords,
		ground,
		headings,
		language,
		originalUrl,
		scrollId,
		sentences.length,
		setInspector,
		title,
	]);
}
