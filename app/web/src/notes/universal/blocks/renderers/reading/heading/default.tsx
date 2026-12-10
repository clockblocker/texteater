import {
	cn,
	Ipa,
	NoteBone,
	NoteMorphReveal,
	NoteTags,
	NoteTitle,
	NoteTitleLink,
	NoteTitleRow,
} from "lego";
import { ArrowUpRightIcon, Loader2Icon, Volume2Icon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { ttsControlLabel, useTtsPlayer } from "@/hooks/use-tts-player";
import { PragmaticPills } from "@/views/lenses/lens-badges";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { coreGender } from "../../../../../../../shared/grammatical-gender";
import {
	isTtsLanguage,
	spokenCitationFor,
	type TtsLanguage,
	youglishHref,
	youglishLabel,
} from "../../../../../../../shared/spoken-citation";
import { formatLemmaMetadata } from "../../../../caption/metadata";
import type { ReadingPresentationCapabilities } from "../../../../note/capabilities";
import type { ReadingNotePending } from "../../../../note/data";
import {
	type CitationPart,
	citationText,
	citedNoteReading,
} from "../../../citation";
import type { ReadingDefaultRenderer } from "../../../renderer";
import { genderTone } from "../../common/feature-values";

export const DefaultReadingHeadingRenderer = (({
	noteData,
	PresentationCapabilities,
	Citation,
}) => (
	<ReadingHeading
		note={noteData}
		capabilities={PresentationCapabilities}
		citation={Citation(citedNoteReading(noteData))}
	/>
)) satisfies ReadingDefaultRenderer;

type ReadingHeadingNote = {
	readonly reading: {
		readonly emojiDescription: string;
		readonly lemma: {
			readonly lemmaId: Id<"lemmas">;
			readonly canonicalForm: string;
			readonly language: string;
			readonly family: string;
			readonly kind: string;
			readonly coreFeatures: Readonly<Record<string, unknown>>;
		};
	};
	readonly knowledge: {
		readonly transcription?: string | null;
		readonly displayForm?: string | null;
		readonly register?: string;
		readonly attitude?: string;
		readonly variety?: readonly string[];
	};
	readonly pending?: ReadingNotePending;
};

/**
 * A Reading Note's title: its framed sense glyph and its Citation (ADR 0052),
 * which a route may set as its own `title`, as a separable verb marks its
 * prefix. Pronunciation controls and grammatical metadata sit cleanly in
 * `ReadingSubHeader` below the heading bar so Card and folded Cover bars never
 * crowd or clip.
 */
export function ReadingHeading({
	note,
	capabilities,
	citation,
	title,
}: {
	note: ReadingHeadingNote;
	capabilities: ReadingPresentationCapabilities;
	citation: readonly CitationPart[];
	title?: ReactNode;
}) {
	const id = useId();
	const { lemma } = note.reading;
	const gender = coreGender(lemma);
	const tone = genderTone(lemma);
	const pending = note.pending;
	const cited = citationText(citation);
	const displayForm = note.knowledge.displayForm ?? null;
	const headword = title ?? (displayForm || cited);
	return (
		<header>
			<NoteTitleRow>
				<NoteTitle
					id={id}
					data-reading-title=""
					data-gender={
						typeof gender === "string" ? gender : undefined
					}
					lang={lemma.language}
					tone={tone}
					className={tone === "default" ? "text-ink" : undefined}
				>
					{pending?.emojiDescription ? (
						<NoteBone
							aria-label="Loading icon"
							className="me-[0.38em] h-[0.95em] w-[0.95em] self-center rounded-[0.3em]"
						/>
					) : (
						<span
							aria-hidden="true"
							data-slot="reading-sense-glyph"
							className={cn(
								"me-[0.35em] inline-flex shrink-0 self-center items-center justify-center align-[-0.04em] text-[0.85em] leading-none",
								pending?.emojiArrived && "note-arrival",
							)}
						>
							{note.reading.emojiDescription}
						</span>
					)}
					{pending?.headword ? (
						<ResolvingHeadword {...pending.headword} />
					) : pending ? (
						<span
							data-reading-headword=""
							className={
								pending.headwordArrived
									? "note-arrival"
									: undefined
							}
						>
							<bdi>{headword}</bdi>
						</span>
					) : (
						<NoteTitleLink
							aria-label={`${cited}, open its Lemma`}
							onClick={() =>
								capabilities.follow({
									kind: "Lemma",
									lemmaId: lemma.lemmaId,
								})
							}
						>
							<bdi>{headword}</bdi>
						</NoteTitleLink>
					)}
				</NoteTitle>
			</NoteTitleRow>
		</header>
	);
}

function hasVisiblePragmatics(
	knowledge: ReadingHeadingNote["knowledge"],
): boolean {
	return Boolean(
		(knowledge.register && knowledge.register !== "Neutral") ||
			knowledge.attitude ||
			(knowledge.variety && knowledge.variety.length > 0),
	);
}

/**
 * The Sheet sub-header directly beneath a Reading's headword: IPA, Listen
 * audio pill, YouGlish link, and grammatical metadata (`Adjective · comparable`),
 * smoothly tucked away in Card form via `NoteMorphReveal`.
 */
export function ReadingSubHeader({
	note,
	capabilities,
	citation,
}: {
	readonly note: ReadingHeadingNote;
	readonly capabilities: ReadingPresentationCapabilities;
	readonly citation: readonly CitationPart[];
}) {
	const tts = useTtsPlayer();
	const { lemma } = note.reading;
	const pending = note.pending;
	const cited = citationText(citation);
	const displayForm = note.knowledge.displayForm ?? null;
	const ttsLanguage =
		!pending && isTtsLanguage(lemma.language) ? lemma.language : null;
	const spoken = ttsLanguage
		? spokenCitationFor(lemma, cited, displayForm)
		: "";
	const ttsRequest =
		ttsLanguage && spoken.length > 0
			? {
					language: ttsLanguage,
					scope: "citation" as const,
					text: spoken,
				}
			: null;
	const ttsError = ttsRequest ? tts.errorFor(ttsRequest) : null;
	const showIpa = Boolean(
		capabilities.knowledgeSettings.transcription &&
			note.knowledge.transcription,
	);
	const showSpeaker = Boolean(
		ttsLanguage && tts.available && ttsRequest !== null,
	);
	const showYouglish = Boolean(
		ttsLanguage &&
			capabilities.presentation === "Sheet" &&
			cited.trim().length > 0,
	);
	const hasPronunciationRow = showIpa || showSpeaker || showYouglish;
	const metadata = formatLemmaMetadata(lemma);
	const hasPragmatics = hasVisiblePragmatics(note.knowledge);

	if (
		!hasPronunciationRow &&
		metadata.length === 0 &&
		!hasPragmatics &&
		!ttsError
	)
		return null;

	return (
		<NoteMorphReveal visibility="sheet">
			<div
				data-slot="reading-subheader"
				className="flex flex-col gap-1.5"
			>
				{hasPronunciationRow ? (
					<div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
						{showIpa && note.knowledge.transcription ? (
							<Ipa transcription={note.knowledge.transcription} />
						) : null}
						{ttsLanguage && (showSpeaker || showYouglish) ? (
							<ReadingHeadingAudioControls
								tts={tts}
								ttsLanguage={ttsLanguage}
								cited={cited}
								spoken={spoken}
								ttsRequest={ttsRequest}
								showYouglish={showYouglish}
							/>
						) : null}
					</div>
				) : null}
				{metadata.length > 0 || hasPragmatics ? (
					<div
						data-slot="reading-metadata"
						className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-[1.4] text-ink-muted"
					>
						{metadata.map((item) => (
							<span key={item}>{item}</span>
						))}
						<PragmaticPills
							register={note.knowledge.register}
							attitude={note.knowledge.attitude}
							variety={note.knowledge.variety}
						/>
					</div>
				) : null}
				{ttsError ? (
					<p
						role="status"
						className="text-xs leading-snug text-destructive"
					>
						{ttsError}
					</p>
				) : null}
			</div>
		</NoteMorphReveal>
	);
}

function ReadingHeadingAudioControls({
	tts,
	ttsLanguage,
	cited,
	spoken,
	ttsRequest,
	showYouglish,
}: {
	readonly tts: ReturnType<typeof useTtsPlayer>;
	readonly ttsLanguage: TtsLanguage;
	readonly cited: string;
	readonly spoken: string;
	readonly ttsRequest: {
		readonly language: TtsLanguage;
		readonly scope: "citation";
		readonly text: string;
	} | null;
	readonly showYouglish: boolean;
}) {
	const showSpeaker = tts.available && ttsRequest !== null;
	if (!showSpeaker && !showYouglish) return null;

	return (
		<span
			data-slot="reading-heading-audio"
			className="inline-flex shrink-0 items-center gap-2"
		>
			{showSpeaker && ttsRequest ? (
				<CitationSpeakerButton
					tts={tts}
					spoken={spoken}
					request={ttsRequest}
				/>
			) : null}
			{showYouglish ? (
				<a
					href={youglishHref(cited, ttsLanguage)}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={youglishLabel(cited, ttsLanguage)}
					data-slot="youglish-link"
					onPointerDown={(event) => {
						event.stopPropagation();
					}}
					onClick={(event) => {
						event.stopPropagation();
					}}
					className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-sm px-1.5 py-0.5 text-xs leading-none font-normal tracking-normal text-ink-faint transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link/60 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
				>
					<span>YouGlish</span>
					<ArrowUpRightIcon
						aria-hidden="true"
						className="size-3 stroke-[1.75]"
					/>
				</a>
			) : null}
		</span>
	);
}

function CitationSpeakerButton({
	tts,
	spoken,
	request,
}: {
	readonly tts: ReturnType<typeof useTtsPlayer>;
	readonly spoken: string;
	readonly request: {
		readonly language: TtsLanguage;
		readonly scope: "citation";
		readonly text: string;
	};
}) {
	const status = tts.statusFor(request);
	const error = tts.errorFor(request);
	const label = ttsControlLabel(status, spoken);

	return (
		<button
			type="button"
			data-slot="tts-citation-button"
			data-deck-interactive="true"
			data-state={status}
			aria-label={label}
			aria-pressed={status === "playing" || status === "loading"}
			title={error ?? label}
			onPointerDown={(event) => {
				event.stopPropagation();
			}}
			onClick={(event) => {
				event.stopPropagation();
				void tts.toggle(request);
			}}
			className={cn(
				"relative inline-flex h-6 shrink-0 cursor-pointer touch-manipulation items-center gap-1 rounded-full border border-hairline bg-raised/55 ps-2 pe-2.5 text-[0.72rem] leading-none font-medium transition-[color,background-color,border-color,transform] duration-150 after:absolute after:-inset-y-1.5 after:-inset-x-1 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link/60 active:scale-[0.96] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:border-line [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink [&_svg]:size-3 [&_svg]:stroke-[1.8]",
				status === "playing"
					? "border-link/40 bg-raised text-link"
					: status === "error"
						? "border-destructive/40 text-destructive"
						: "text-ink-muted",
			)}
		>
			{status === "loading" ? (
				<Loader2Icon
					aria-hidden="true"
					className="animate-spin motion-reduce:animate-none"
				/>
			) : (
				<Volume2Icon aria-hidden="true" />
			)}
			<span>Listen</span>
		</button>
	);
}

/**
 * The words a click selected, standing in for the headword until Grammar
 * gives it: swept by the same band of light as the clicked word in the
 * reader while they resolve, and a bone before they are known.
 */
function ResolvingHeadword({
	words,
	resolving,
}: {
	readonly words: string | null;
	readonly resolving: boolean;
}) {
	if (words === null)
		return (
			<NoteBone
				tone="headword"
				aria-label="Loading headword"
				className="h-[0.8em] w-28"
			/>
		);
	return (
		<span
			data-reading-headword=""
			data-resolving={resolving || undefined}
			className={
				resolving
					? "word-sheen bg-ink bg-clip-text text-transparent motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-word-resolving"
					: undefined
			}
		>
			<bdi>{words}</bdi>
		</span>
	);
}

/**
 * The Heading of a Reading Note before a route lays it out, or once its
 * Session failed: the clicked words, behind the emoji's bone while they
 * resolve.
 */
export function ResolvingReadingHeading({
	words,
	resolving,
}: {
	readonly words: string | null;
	readonly resolving: boolean;
}) {
	return (
		<header>
			<NoteTitleRow>
				<NoteTitle data-reading-title="" className="text-ink">
					{resolving ? (
						<NoteBone
							aria-label="Loading icon"
							className="me-[0.38em] h-[0.95em] w-[0.95em] self-center rounded-[0.3em]"
						/>
					) : null}
					<ResolvingHeadword words={words} resolving={resolving} />
				</NoteTitle>
			</NoteTitleRow>
		</header>
	);
}

export function ReadingMetadata({
	lemma,
}: {
	lemma: {
		language: string;
		family: string;
		kind: string;
		coreFeatures: Readonly<Record<string, unknown>>;
	};
}) {
	return (
		<NoteTags>
			{formatLemmaMetadata(lemma).map((item) => (
				<span key={item}>{item}</span>
			))}
		</NoteTags>
	);
}
