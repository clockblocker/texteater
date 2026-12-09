import { Fragment, type ReactNode, type RefObject } from "react";
import { useTtsPlayer } from "@/hooks/use-tts-player";
import { ReaderSentence } from "@/views/reader-sentence";
import { SentenceAudioButton } from "@/views/sentence-audio-button";
import {
	paragraphsOf,
	SceneBreak,
	type SentenceView,
	sceneBreakBefore,
} from "@/views/timed-transcript-list";
import type { OccurrenceFocus } from "@/views/use-occurrence-focus";
import { isTtsLanguage } from "../../shared/spoken-citation";
import type { ScrollLanguage } from "../../shared/supported-target-language";
import { dirOf } from "../../shared/text-direction";

/**
 * Scrolls the Sheet's own scroller, and only it, so the Sentence sits in
 * its middle; nothing around the Sheet moves.
 */
export function centerInScroller(sentence: HTMLElement): void {
	const scroller = sentence.closest<HTMLElement>("[data-scroller]");
	if (!scroller) {
		sentence.scrollIntoView({ block: "center", behavior: "auto" });
		return;
	}
	const frame = scroller.getBoundingClientRect();
	const box = sentence.getBoundingClientRect();
	scroller.scrollTop += box.top - frame.top - (frame.height - box.height) / 2;
}

/** Standard flowing prose paragraphs (non-video Scrolls) with per-sentence TTS controls. */
export function ProseSentenceList({
	sentences,
	breaks,
	proseClassName,
	scrollLanguage,
	scrollTargetLanguage,
	selectedSegmentKey,
	pendingSegmentKey = null,
	focus,
	focusSentenceId,
	sentenceElements,
	onSegmentClick,
	leadIn,
}: {
	readonly sentences: readonly SentenceView[];
	readonly breaks: ReadonlySet<number>;
	readonly proseClassName: string;
	readonly scrollLanguage: string | undefined;
	readonly scrollTargetLanguage: ScrollLanguage | undefined;
	readonly selectedSegmentKey: string | null;
	readonly pendingSegmentKey?: string | null;
	readonly focus: OccurrenceFocus | null;
	readonly focusSentenceId: string | null;
	readonly sentenceElements: RefObject<Map<string, HTMLParagraphElement>>;
	readonly onSegmentClick: (
		sentence: SentenceView,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) => Promise<void>;
	readonly leadIn?: (sentence: SentenceView) => ReactNode;
}) {
	const tts = useTtsPlayer();
	const drawn = new Set<number>();

	function sentenceSpeakLanguage(sentence: SentenceView) {
		if (!tts.available || sentence.plain) return null;
		if (sentence.stitchedText.trim().length === 0) return null;
		const lang =
			sentence.language && sentence.language !== "other"
				? sentence.language
				: scrollTargetLanguage;
		return lang && isTtsLanguage(lang) ? lang : null;
	}

	function renderSentenceItem(sentence: SentenceView, index: number) {
		const speakLang = sentenceSpeakLanguage(sentence);
		const trailing = speakLang ? (
			<SentenceAudioButton
				language={speakLang}
				text={sentence.stitchedText}
				tts={tts}
			/>
		) : null;
		return (
			<Fragment key={sentence.sentenceId}>
				{index > 0 ? " " : null}
				<ReaderSentence
					sentence={sentence}
					scrollTargetLanguage={scrollTargetLanguage}
					selectedSegmentKey={selectedSegmentKey}
					pendingSegmentKey={pendingSegmentKey}
					focusMemberIndices={
						sentence.sentenceId === focusSentenceId
							? focus?.memberSegmentIndices
							: undefined
					}
					onSegmentClick={onSegmentClick}
					trailing={trailing}
					className="text-reader__sentence inline transition-colors duration-150"
					onSentenceElement={(element) => {
						if (element) {
							sentenceElements.current.set(
								sentence.sentenceId,
								element,
							);
						} else {
							sentenceElements.current.delete(
								sentence.sentenceId,
							);
						}
					}}
				/>
			</Fragment>
		);
	}

	return (
		<article
			className={`space-y-7 @max-md:space-y-6 ${proseClassName}`}
			aria-label="Text"
			lang={scrollLanguage}
			dir={scrollLanguage ? dirOf(scrollLanguage) : undefined}
		>
			{paragraphsOf(sentences).map((paragraph) => {
				const paragraphLanguage = paragraph.find(
					(sentence) =>
						sentence.language && sentence.language !== "other",
				)?.language;
				return (
					<Fragment key={paragraph[0].sentenceId}>
						{sceneBreakBefore(paragraph[0], breaks, drawn) ? (
							<SceneBreak />
						) : null}
						{leadIn?.(paragraph[0])}
						<section
							lang={paragraphLanguage}
							dir={
								paragraphLanguage
									? dirOf(paragraphLanguage)
									: undefined
							}
						>
							{paragraph[0].heading ? (
								<h2
									data-scroll-heading={
										paragraph[0].sentenceId
									}
									className="mt-2 mb-3 text-[1.35em] leading-[1.25] font-semibold tracking-[-0.02em] text-ink text-balance hyphens-none"
								>
									{paragraph[0].heading}
								</h2>
							) : null}
							{paragraph.map(renderSentenceItem)}
						</section>
					</Fragment>
				);
			})}
			{tts.status === "error" &&
			tts.error &&
			tts.activeScope === "sentence" ? (
				<p role="status" className="text-xs text-destructive">
					{tts.error}
				</p>
			) : null}
		</article>
	);
}
