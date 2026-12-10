import { NoteFrame, NoteMorphReveal, NoteTags } from "lego";
import { ChevronRightIcon, LoaderCircleIcon } from "lucide-react";
import { createElement, type ReactElement } from "react";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../../../../shared/knowledge-preferences";
import { type CitationPresenter, citedNoteReading } from "../blocks/citation";
import type { NoteBlockKind } from "../blocks/kind";
import { AttestationSubHeader } from "../blocks/renderers/attestation/sub-header/default";
import { LemmaSubHeader } from "../blocks/renderers/lemma/sub-header/default";
import { ReadingSubHeader } from "../blocks/renderers/reading/heading/default";
import { SurfaceSubHeader } from "../blocks/renderers/surface/sub-header/default";
import {
	formatAttestationMetadata,
	formatShadowMetadata,
} from "../caption/metadata";
import type {
	CompoundSenseEscapeCapability,
	ReadingPresentationCapabilities,
	RoutePresentationCapabilities,
	ShadowPresentationCapabilities,
	SurfacePresentationCapabilities,
} from "./capabilities";
import { describeNote, type NoteCoordinates, type NoteData } from "./data";
import { renderErrorNote } from "./error";
import { ErrorBlock, NoteBlockErrorBoundary } from "./error-block";
import type { NoteKind } from "./kind";
import { noteKindSchema } from "./kind";
import type { NoteBlockLayout } from "./layout";
import { resolveRenderPlan } from "./render-plan";

type RegistryFor = (
	coordinates: NoteCoordinates,
) => Partial<
	Record<NoteBlockKind, (context: never) => ReactElement | null>
> | null;
type CitationFor = (language: string) => CitationPresenter;

/**
 * The Heading Block alone, which a Card or a Cover draws as its lift handle.
 * It is pinned first and stands outside the stored layout, so it needs none.
 * Null when the Note's route has no Heading Block or the Note cannot render;
 * its Body then shows why.
 */
export function renderUniversalNoteHeading({
	noteData,
	capabilities,
	registryFor,
	citationFor,
}: {
	readonly noteData: NoteData;
	readonly capabilities?: unknown;
	readonly registryFor: RegistryFor;
	readonly citationFor: CitationFor;
}): ReactElement | null {
	const described = describeRenderableNote(noteData);
	if (!described) return null;
	const { coordinates, identity } = described;
	const renderer = registryFor(coordinates)?.Heading;
	if (!renderer) return null;
	const context = blockContext(
		noteData,
		coordinates,
		capabilities ?? defaultCapabilities(noteData),
		citationFor(coordinates.language),
	);
	return renderBlock("Heading", renderer, context, identity);
}

/**
 * The Note's registry address and identity, or null when it has none. An
 * unknown kind is null quietly, since the Body names it. Any other failure is
 * a registry gap or a bug, so it is logged before the Note renders nothing.
 */
export function describeRenderableNote(
	noteData: NoteData,
): ReturnType<typeof describeNote> | null {
	if (!isKnownKind(noteData)) return null;
	try {
		return describeNote(noteData);
	} catch (cause) {
		console.error(
			`${noteData.kind} Note could not describe itself, so it renders nothing.`,
			cause,
		);
		return null;
	}
}

function CompoundSenseEscapeFooter({
	senseEscape,
}: {
	readonly senseEscape: CompoundSenseEscapeCapability;
}) {
	return (
		<NoteMorphReveal visibility="sheet">
			<div
				data-slot="compound-sense-escape"
				className="mt-6 flex flex-col gap-1 border-t border-hairline/60 pt-3"
			>
				<button
					type="button"
					disabled={senseEscape.pending}
					onClick={() => void senseEscape.lookupAnother()}
					className="inline-flex w-fit cursor-pointer items-center gap-1 text-xs text-ink-muted transition-colors hover-fine:hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-link"
				>
					{senseEscape.pending ? (
						<LoaderCircleIcon className="size-3 animate-spin" />
					) : null}
					<span>
						{senseEscape.pending
							? "Looking up another meaning…"
							: "Wrong sense? Look up another meaning"}
					</span>
					{senseEscape.pending ? null : (
						<ChevronRightIcon
							aria-hidden="true"
							className="size-3 text-ink-faint"
						/>
					)}
				</button>
				{senseEscape.error ? (
					<p className="text-xs text-destructive" role="alert">
						{senseEscape.error}
					</p>
				) : null}
			</div>
		</NoteMorphReveal>
	);
}

/**
 * The Note's frame holding every Block but the Heading, closed by the tags
 * that name the Note. A host that draws no handle of its own passes the
 * Heading back as `heading`; it goes first, as the pinned Block.
 */
export function renderUniversalNoteBody({
	noteData,
	capabilities,
	layout,
	registryFor,
	citationFor,
	heading = null,
}: {
	readonly noteData: NoteData;
	readonly capabilities?: unknown;
	readonly layout: NoteBlockLayout;
	readonly registryFor: RegistryFor;
	readonly citationFor: CitationFor;
	readonly heading?: ReactElement | null;
}): ReactElement {
	try {
		if (!isKnownKind(noteData)) {
			const kind = (noteData as { readonly kind?: unknown }).kind;
			return renderErrorNote(
				`Unknown Note kind: ${typeof kind === "string" ? kind : "missing"}.`,
				"Unknown Note",
			);
		}
		const { coordinates, identity } = describeNote(noteData);
		const renderCapabilities =
			capabilities ?? defaultCapabilities(noteData);
		const { plan } = resolveRenderPlan(registryFor, coordinates, layout);
		const context = blockContext(
			noteData,
			coordinates,
			renderCapabilities,
			citationFor(coordinates.language),
		);
		const blocks = plan.body.flatMap(({ blockKind, renderer }) => {
			const rendered = renderBlock(
				blockKind,
				renderer,
				context,
				identity,
			);
			return rendered ? [rendered] : [];
		});
		const presentation =
			(renderCapabilities as { presentation?: "Card" | "Sheet" })
				.presentation ?? "Sheet";
		const readingSubHeader =
			plan.heading && noteData.kind === "Reading" ? (
				<ReadingSubHeader
					note={noteData}
					capabilities={
						renderCapabilities as ReadingPresentationCapabilities
					}
					citation={citationFor(coordinates.language)(
						citedNoteReading(noteData),
					)}
				/>
			) : null;
		const surfaceSubHeader =
			plan.heading && noteData.kind === "Surface" ? (
				<SurfaceSubHeader
					note={noteData}
					capabilities={
						renderCapabilities as SurfacePresentationCapabilities
					}
				/>
			) : null;
		const attestationSubHeader =
			plan.heading && noteData.kind === "Attestation" ? (
				<AttestationSubHeader
					note={noteData}
					capabilities={
						renderCapabilities as RoutePresentationCapabilities
					}
				/>
			) : null;
		const lemmaSubHeader =
			plan.heading && noteData.kind === "Lemma" ? (
				<LemmaSubHeader
					note={noteData}
					capabilities={
						renderCapabilities as RoutePresentationCapabilities
					}
				/>
			) : null;
		const compoundSenseEscape =
			noteData.kind === "Reading" || noteData.kind === "Lemma"
				? (
						renderCapabilities as {
							readonly compoundSenseEscape?: CompoundSenseEscapeCapability;
						}
					).compoundSenseEscape
				: undefined;
		const readingInspection =
			noteData.kind === "Reading"
				? (renderCapabilities as ReadingPresentationCapabilities)
						.inspection
				: undefined;
		return (
			<NoteFrame
				mode={presentation === "Card" ? "card" : "sheet"}
				underHeading={!heading}
				frameAs={heading ? "article" : "div"}
				data-note-presentation={presentation}
				data-note-kind={noteData.kind}
				data-reading-state={readingInspection?.state}
				data-knowledge-status={readingInspection?.knowledgeStatus}
				data-knowledge-activity={readingInspection?.knowledgeActivity}
				data-request-id={readingInspection?.requestId}
				data-reading-id={readingInspection?.readingId}
				frameLabel={heading ? `${noteData.kind} Note` : undefined}
			>
				{heading}
				{readingSubHeader}
				{surfaceSubHeader}
				{attestationSubHeader}
				{lemmaSubHeader}
				{blocks}
				{compoundSenseEscape ? (
					<CompoundSenseEscapeFooter
						senseEscape={compoundSenseEscape}
					/>
				) : null}
				{plan.heading ? renderNoteMetadata(noteData) : null}
			</NoteFrame>
		);
	} catch (cause) {
		return renderErrorNote(cause, `${safeKind(noteData)} Note unavailable`);
	}
}

function blockContext(
	noteData: NoteData,
	coordinates: NoteCoordinates,
	capabilities: unknown,
	citation: CitationPresenter,
) {
	return noteData.kind === "Surface"
		? {
				noteData,
				PresentationCapabilities: capabilities,
				Citation: citation,
			}
		: {
				noteData,
				RouteKey: { ...coordinates, noteKind: noteData.kind },
				PresentationCapabilities: capabilities,
				Citation: citation,
			};
}

/** A Block whose failure stays inside it, so its siblings still render. */
function renderBlock(
	blockKind: NoteBlockKind,
	renderer: (context: never) => ReactElement | null,
	context: ReturnType<typeof blockContext>,
	identity: string,
): ReactElement | null {
	let rendered: ReactElement | null;
	try {
		rendered = renderer(context as never);
	} catch (cause) {
		rendered = <ErrorBlock blockKind={blockKind} cause={cause} />;
	}
	if (rendered === null) return null;
	return createElement(
		NoteBlockErrorBoundary,
		{
			key:
				context.noteData.kind === "Reading"
					? blockKind
					: `${identity}:${blockKind}`,
			blockKind,
			resetToken: context,
		},
		rendered,
	);
}

/** The quiet tag row that closes Attestation and Shadow Notes; Reading, Lemma & Surface metadata sit in their sub-headers. */
function renderNoteMetadata(note: NoteData): ReactElement | null {
	switch (note.kind) {
		case "Reading":
		case "Lemma":
		case "Surface":
			return null;
		case "Attestation":
			return (
				<NoteMorphReveal visibility="sheet">
					<NoteTags>
						{formatAttestationMetadata(note.presented).map(
							(item) => (
								<span key={item}>{item}</span>
							),
						)}
					</NoteTags>
				</NoteMorphReveal>
			);
		case "Shadow":
			return (
				<NoteTags>
					{formatShadowMetadata(note.descriptor).map((item) => (
						<span key={item}>{item}</span>
					))}
				</NoteTags>
			);
	}
}

function defaultCapabilities(
	note: NoteData,
):
	| ReadingPresentationCapabilities
	| RoutePresentationCapabilities
	| SurfacePresentationCapabilities
	| ShadowPresentationCapabilities {
	if (note.kind === "Reading")
		return {
			knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
			sourceContexts: {
				items: note.sourceContexts.page,
				hasMore: !note.sourceContexts.isDone,
				isLoading: false,
				error: null,
				loadMore: null,
			},
			personalAnnotation: { isSaving: false, error: null, save: null },
			follow: () => {},
		};
	if (note.kind === "Shadow")
		return {
			references: {
				items: note.references.page,
				hasMore: !note.references.isDone,
				isLoading: false,
				error: null,
				loadMore: null,
			},
			cleanup: {
				activeLocator: null,
				actionError: null,
				outcome: null,
				resolve: null,
			},
			follow: () => {},
		};
	if (note.kind === "Surface")
		return {
			pagination: {
				hasMore: false,
				isLoading: false,
				error: null,
				loadMore: null,
			},
			follow: () => {},
		};
	return {
		pagination: {
			hasMore: false,
			isLoading: false,
			error: null,
			loadMore: null,
		},
		follow: () => {},
	};
}

function safeKind(note: NoteData): NoteKind | "Unknown" {
	return isKnownKind(note) ? note.kind : "Unknown";
}

function isKnownKind(note: NoteData): boolean {
	return (noteKindSchema.options as readonly string[]).includes(note.kind);
}
