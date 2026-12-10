import {
	cn,
	Ipa,
	NoteBone,
	NoteMorphReveal,
	NoteTitle,
	NoteTitleLink,
	NoteTitleRow,
} from "lego";
import { Loader2Icon, PlayIcon, Volume2Icon } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { YouglishEmbed } from "@/components/youglish-embed";
import { ttsControlLabel, useTtsPlayer } from "@/hooks/use-tts-player";
import { PragmaticPills } from "@/views/lenses/lens-badges";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { coreGender } from "../../../../../../../shared/grammatical-gender";
import type { ProjectedConceptChip } from "../../../../../../../shared/guide-types";
import {
	isTtsLanguage,
	spokenCitationFor,
	type TtsLanguage,
	youglishHref,
	youglishLabel,
	youglishLookup,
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
import { ConceptChipRow } from "../../common/concept-chips";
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
	readonly concepts?: readonly ProjectedConceptChip[];
	readonly encounterSummary?: {
		readonly count: number;
		readonly capped: boolean;
	};
	readonly pending?: ReadingNotePending;
};

function readingEncounterWhisper(
	note: ReadingHeadingNote,
	showClickedWords: boolean,
): string | null {
	if (
		showClickedWords ||
		note.pending ||
		!note.encounterSummary ||
		note.encounterSummary.count <= 1
	) {
		return null;
	}
	return `${note.encounterSummary.count}${note.encounterSummary.capped ? "+" : ""}×`;
}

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
	const pending = note.pending;
	const showClickedWords = Boolean(pending?.headword);
	const settledWhilePending = Boolean(pending && !showClickedWords);
	const playedPendingHeadwordRef = useRef(false);
	useEffect(() => {
		if (showClickedWords) {
			playedPendingHeadwordRef.current = false;
		} else if (settledWhilePending) {
			playedPendingHeadwordRef.current = true;
		}
	}, [showClickedWords, settledWhilePending]);

	const gender = showClickedWords ? undefined : coreGender(lemma);
	const tone = showClickedWords
		? "default"
		: (genderTone(lemma) ?? "default");
	const cited = citationText(citation);
	const displayForm = note.knowledge.displayForm ?? null;
	const headword = title ?? (displayForm || cited);
	const showEmoji =
		!showClickedWords &&
		!pending?.emojiDescription &&
		note.reading.emojiDescription.length > 0;
	const headwordArrived = Boolean(capabilities.arrival?.headword);
	const animateEmoji = Boolean(pending?.emojiArrived || headwordArrived);
	const animatePendingHeadword = Boolean(
		pending?.headwordArrived || headwordArrived,
	);
	const animateCommittedHeadword = Boolean(
		headwordArrived && !playedPendingHeadwordRef.current,
	);

	let headwordNode: ReactNode;
	if (pending?.headword) {
		headwordNode = <ResolvingHeadword {...pending.headword} />;
	} else if (pending) {
		headwordNode = (
			<span
				data-reading-headword=""
				className={animatePendingHeadword ? "note-arrival" : undefined}
			>
				<bdi>{headword}</bdi>
			</span>
		);
	} else {
		headwordNode = (
			<NoteTitleLink
				aria-label={`${cited}, open its Lemma`}
				className={
					animateCommittedHeadword ? "note-arrival" : undefined
				}
				onClick={() =>
					capabilities.follow({
						kind: "Lemma",
						lemmaId: lemma.lemmaId,
					})
				}
			>
				<bdi>{headword}</bdi>
			</NoteTitleLink>
		);
	}

	const encounterWhisper = readingEncounterWhisper(note, showClickedWords);

	return (
		<header>
			<NoteTitleRow className="w-full">
				<NoteTitle
					id={id}
					data-reading-title=""
					data-gender={
						typeof gender === "string" ? gender : undefined
					}
					lang={lemma.language}
					tone={tone}
				>
					{showEmoji ? (
						<span
							aria-hidden="true"
							data-slot="reading-sense-glyph"
							className={cn(
								"me-[0.35em] inline-flex shrink-0 self-center items-center justify-center align-[-0.04em] text-[0.85em] leading-none",
								animateEmoji && "note-arrival",
							)}
						>
							{note.reading.emojiDescription}
						</span>
					) : null}
					{headwordNode}
				</NoteTitle>
				{encounterWhisper ? (
					<span
						aria-hidden="true"
						data-slot="reading-encounter-whisper"
						className="ms-auto shrink-0 self-center text-[0.6875rem] leading-none font-normal tracking-normal text-ink-faint tabular-nums"
						style={{
							opacity: "clamp(0, 1 - var(--note-morph) * 2, 1)",
						}}
					>
						{encounterWhisper}
					</span>
				) : null}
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

function readingSubHeaderMeta(note: ReadingHeadingNote): {
	readonly metadata: readonly string[];
	readonly hasPragmatics: boolean;
} {
	if (note.pending?.routeUnknown || note.pending?.headword) {
		return { metadata: [], hasPragmatics: false };
	}
	return {
		metadata: formatLemmaMetadata(note.reading.lemma),
		hasPragmatics: hasVisiblePragmatics(note.knowledge),
	};
}

const VALENCY_ONLY_CONCEPT_IDS = new Set([
	"de/case-acc",
	"de/case-dat",
	"de/case-gen",
	"de/lexical-reflexive-sich",
]);

function readingSubHeaderConcepts(
	concepts: readonly ProjectedConceptChip[] | undefined,
): readonly ProjectedConceptChip[] {
	return (concepts ?? []).filter(
		(chip) => !VALENCY_ONLY_CONCEPT_IDS.has(chip.guideId),
	);
}

function readingTtsState(
	note: ReadingHeadingNote,
	cited: string,
	displayForm: string | null,
) {
	const { lemma } = note.reading;
	const ttsLanguage =
		!note.pending && isTtsLanguage(lemma.language) ? lemma.language : null;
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
	return { ttsLanguage, spoken, ttsRequest };
}

function useReadingYouglishState({
	ttsLanguage,
	presentation,
	cited,
	onOpen,
}: {
	readonly ttsLanguage: TtsLanguage | null;
	readonly presentation: ReadingPresentationCapabilities["presentation"];
	readonly cited: string;
	readonly onOpen: () => void;
}) {
	const [openKey, setOpenKey] = useState<string | null>(null);
	const lookup =
		ttsLanguage && presentation === "Sheet" && cited.trim().length > 0
			? youglishLookup(cited, ttsLanguage)
			: null;
	const target = lookup && lookup.query.length > 0 ? lookup : null;
	const key = target && ttsLanguage ? `${ttsLanguage}:${target.query}` : null;
	const open = key !== null && openKey === key;

	const toggle = () => {
		if (!key) return;
		if (open) {
			setOpenKey(null);
			return;
		}
		onOpen();
		setOpenKey(key);
	};
	const close = () => {
		setOpenKey(null);
	};

	return {
		available: target !== null,
		target,
		open,
		toggle,
		close,
	};
}

/**
 * The Sheet sub-header directly beneath a Reading's headword: IPA, Listen
 * audio pill, inline YouGlish embed toggle, and grammatical metadata
 * (`Adjective · comparable`), smoothly tucked away in Card form via
 * `NoteMorphReveal`.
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
	const cited = citationText(citation);
	const displayForm = note.knowledge.displayForm ?? null;
	const { ttsLanguage, spoken, ttsRequest } = readingTtsState(
		note,
		cited,
		displayForm,
	);
	const ttsError = ttsRequest ? tts.errorFor(ttsRequest) : null;
	const showIpa = Boolean(
		capabilities.knowledgeSettings.transcription &&
			note.knowledge.transcription,
	);
	const showSpeaker = Boolean(
		ttsLanguage && tts.available && ttsRequest !== null,
	);
	const youglish = useReadingYouglishState({
		ttsLanguage,
		presentation: capabilities.presentation,
		cited,
		onOpen: tts.stop,
	});
	const hasPronunciationRow = showIpa || showSpeaker || youglish.available;
	const { metadata, hasPragmatics } = readingSubHeaderMeta(note);
	const subHeaderConcepts = readingSubHeaderConcepts(note.concepts);

	if (
		!hasPronunciationRow &&
		metadata.length === 0 &&
		subHeaderConcepts.length === 0 &&
		!hasPragmatics &&
		!ttsError
	)
		return null;

	return (
		<>
			{hasPragmatics ? (
				<NoteMorphReveal visibility="card">
					<div
						data-slot="reading-card-pragmatics"
						className="flex flex-wrap items-center gap-x-2 gap-y-0.5"
					>
						<PragmaticPills
							register={note.knowledge.register}
							attitude={note.knowledge.attitude}
							variety={note.knowledge.variety}
						/>
					</div>
				</NoteMorphReveal>
			) : null}
			<NoteMorphReveal visibility="sheet">
				<div
					data-slot="reading-subheader"
					className="flex flex-col gap-1.5"
				>
					{hasPronunciationRow ? (
						<div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
							{showIpa && note.knowledge.transcription ? (
								<Ipa
									transcription={note.knowledge.transcription}
								/>
							) : null}
							{ttsLanguage &&
							(showSpeaker || youglish.available) ? (
								<ReadingHeadingAudioControls
									tts={tts}
									ttsLanguage={ttsLanguage}
									cited={cited}
									spoken={spoken}
									ttsRequest={ttsRequest}
									showYouglish={youglish.available}
									youglishOpen={youglish.open}
									onToggleYouglish={youglish.toggle}
									onSpeakStart={youglish.close}
								/>
							) : null}
						</div>
					) : null}
					{youglish.open && ttsLanguage && youglish.target ? (
						<YouglishEmbed
							query={youglish.target.query}
							languageName={youglish.target.languageName}
							externalHref={youglishHref(cited, ttsLanguage)}
							onClose={youglish.close}
						/>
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
					{subHeaderConcepts.length > 0 ? (
						<ConceptChipRow
							concepts={subHeaderConcepts}
							follow={capabilities.follow}
							dataSlot="reading-concept-chips"
						/>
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
		</>
	);
}

function ReadingHeadingAudioControls({
	tts,
	ttsLanguage,
	cited,
	spoken,
	ttsRequest,
	showYouglish,
	youglishOpen,
	onToggleYouglish,
	onSpeakStart,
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
	readonly youglishOpen: boolean;
	readonly onToggleYouglish: () => void;
	readonly onSpeakStart: () => void;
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
					onSpeakStart={onSpeakStart}
				/>
			) : null}
			{showYouglish ? (
				<button
					type="button"
					aria-label={youglishLabel(cited, ttsLanguage)}
					aria-expanded={youglishOpen}
					data-slot="youglish-toggle"
					data-deck-interactive="true"
					data-state={youglishOpen ? "open" : "closed"}
					onPointerDown={(event) => {
						event.stopPropagation();
					}}
					onClick={(event) => {
						event.stopPropagation();
						onToggleYouglish();
					}}
					className={cn(
						"relative inline-flex h-6 shrink-0 cursor-pointer touch-manipulation items-center gap-1 whitespace-nowrap rounded-full border border-transparent ps-2 pe-2.5 text-[0.72rem] leading-none font-medium transition-[color,background-color,border-color,scale] duration-150 after:absolute after:-inset-y-1.5 after:-inset-x-1 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link/60 active:scale-[0.96] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink [&_svg]:size-3 [&_svg]:stroke-[1.8]",
						youglishOpen
							? "border-link/40 bg-raised text-link"
							: "text-ink-faint",
					)}
				>
					<PlayIcon aria-hidden="true" />
					<span>YouGlish</span>
				</button>
			) : null}
		</span>
	);
}

function CitationSpeakerButton({
	tts,
	spoken,
	request,
	onSpeakStart,
}: {
	readonly tts: ReturnType<typeof useTtsPlayer>;
	readonly spoken: string;
	readonly request: {
		readonly language: TtsLanguage;
		readonly scope: "citation";
		readonly text: string;
	};
	readonly onSpeakStart: () => void;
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
				if (status !== "playing" && status !== "loading") {
					onSpeakStart();
				}
				void tts.toggle(request);
			}}
			className={cn(
				"relative inline-flex h-6 shrink-0 cursor-pointer touch-manipulation items-center gap-1 rounded-full border border-hairline bg-raised/55 ps-2 pe-2.5 text-[0.72rem] leading-none font-medium transition-[color,background-color,border-color,scale] duration-150 after:absolute after:-inset-y-1.5 after:-inset-x-1 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link/60 active:scale-[0.96] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:border-line [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink [&_svg]:size-3 [&_svg]:stroke-[1.8]",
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
 * The words a click selected, standing in for the headword until Beat 1
 * (Grammar + Emoji) lands: rendered calmly in `text-ink-soft` while resolving
 * (Decision A3) and a static bone only when the words are not yet known.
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
			className={resolving ? "text-ink-soft" : undefined}
		>
			<bdi>{words}</bdi>
		</span>
	);
}

/**
 * The Heading of a Reading Note once its Session failed (or outside a route):
 * the clicked words without a loading emoji bone.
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
					<ResolvingHeadword words={words} resolving={resolving} />
				</NoteTitle>
			</NoteTitleRow>
		</header>
	);
}
