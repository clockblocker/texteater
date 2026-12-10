import { convexQuery } from "@convex-dev/react-query";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";

import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { readingBlockLayoutQuery } from "@/lib/note-queries";
import { api } from "../../convex/_generated/api";
import { citationFor, registeredBlockMap } from "./renderer-registry";
import type { NotePresentationCapabilitiesFor } from "./universal/blocks/renderer";
import type { NoteData, NoteDataFor } from "./universal/note/data";
import { renderErrorNote } from "./universal/note/error";
import type { NoteKind } from "./universal/note/kind";
import {
	availableLayoutBlockKinds,
	defaultNoteBlockLayout,
	type NoteBlockLayout,
} from "./universal/note/layout";
import {
	describeRenderableNote,
	renderUniversalNoteBody,
	renderUniversalNoteHeading,
} from "./universal/note/render";

type RenderNoteInputFor<K extends NoteKind> = {
	readonly noteData: NoteDataFor<K>;
	readonly capabilities?: NotePresentationCapabilitiesFor<K>;
};
type RenderNoteInput = {
	readonly [K in NoteKind]: RenderNoteInputFor<K>;
}[NoteKind];

/**
 * A Note split where a host places it. A Card or a Cover draws the Heading
 * Block as its lift handle; a Ground folds it shut. `renderNote` composes the
 * two the way a host that draws no handle shows them.
 */
type NoteParts = {
	/** Null when the Note's route has no Heading Block or the Note cannot render. */
	readonly heading: ReactElement | null;
	/** The Note's frame holding every other Block, or what stands in for it. */
	readonly body: ReactElement;
};

/**
 * Hands the universal renderer a concrete layout. While a persisted Reading
 * layout loads (or before a resolving Reading knows its route), falls back to
 * the default configured layout immediately so Cards never flash a skeleton.
 */
type LayoutAdapter = (
	input: RenderNoteInput,
	renderWithLayout: (layout: NoteBlockLayout) => ReactElement,
) => ReactElement;

function configureRenderNote(layoutAdapter: LayoutAdapter) {
	const universalInput = (input: RenderNoteInput) => ({
		noteData: input.noteData,
		capabilities: input.capabilities,
		registryFor: registeredBlockMap,
		citationFor,
	});
	return {
		renderNote: (input: RenderNoteInput): ReactElement => {
			return layoutAdapter(input, (layout) =>
				renderUniversalNoteBody({
					...universalInput(input),
					layout,
					heading: renderUniversalNoteHeading(universalInput(input)),
				}),
			);
		},
		renderNoteParts: (input: RenderNoteInput): NoteParts => {
			return {
				heading: renderUniversalNoteHeading(universalInput(input)),
				body: layoutAdapter(input, (layout) =>
					renderUniversalNoteBody({
						...universalInput(input),
						layout,
					}),
				),
			};
		},
	};
}

function defaultConfiguredLayout(noteData: NoteData): NoteBlockLayout {
	const registry = configuredRegistry(noteData);
	return defaultNoteBlockLayout(
		registry ? availableLayoutBlockKinds(registry) : [],
	);
}

function configuredRegistry(noteData: NoteData) {
	const described = describeRenderableNote(noteData);
	return described ? registeredBlockMap(described.coordinates) : null;
}

function isReadingInput(
	input: RenderNoteInput,
): input is RenderNoteInputFor<"Reading"> {
	return input.noteData.kind === "Reading";
}

/**
 * The application configures acquisition once. The universal renderer receives
 * only a concrete persisted layout after loading succeeds.
 */
const acquireConfiguredLayout: LayoutAdapter = (input, renderWithLayout) => {
	if (!isReadingInput(input) || typeof window === "undefined") {
		return renderWithLayout(defaultConfiguredLayout(input.noteData));
	}
	if (!configuredRegistry(input.noteData)) {
		return renderWithLayout(defaultConfiguredLayout(input.noteData));
	}
	return (
		<ReadingWithConfiguredLayout
			input={input}
			renderWithLayout={renderWithLayout}
		/>
	);
};

function ReadingWithConfiguredLayout({
	input,
	renderWithLayout,
}: {
	readonly input: RenderNoteInputFor<"Reading">;
	readonly renderWithLayout: (layout: NoteBlockLayout) => ReactElement;
}) {
	const visitorId = useAnonymousVisitorId();
	const routeUnknown = Boolean(input.noteData.pending?.routeUnknown);
	const layoutQuery = useQuery({
		...(routeUnknown
			? convexQuery(api.readingBlockLayouts.getFamilyKind, "skip")
			: readingBlockLayoutQuery(visitorId, input.noteData.reading.lemma)),
		// A resolving Reading laid out by its unit's route may change route
		// once Grammar lands; it keeps its Blocks until the new layout loads.
		placeholderData: keepPreviousData,
	});
	if (routeUnknown || layoutQuery.isPending) {
		// Render immediately with the default configured layout so neither
		// resolving Readings nor cached/Available clicks flash a skeleton.
		return renderWithLayout(defaultConfiguredLayout(input.noteData));
	}
	if (layoutQuery.isError) {
		return renderErrorNote(layoutQuery.error, "Reading Note unavailable");
	}
	return renderWithLayout({
		order: layoutQuery.data.order,
		hidden: new Set(layoutQuery.data.hidden),
	});
}

/** The application-facing Notes interface. */
export const { renderNote, renderNoteParts } = configureRenderNote(
	acquireConfiguredLayout,
);
