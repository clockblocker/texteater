import type * as Dumling from "dumling/types";
import { allowedComplementKinds, selectKnowledge } from "dumrel";
import type { ReactElement } from "react";
import type { SupportedTargetLanguage } from "../../../../shared/supported-target-language";
import type { NoteKind } from "../note/kind";
import type { NoteBlockKind } from "./kind";
import type {
	GrammaticalNoteKind,
	NoteBlockRenderer,
	NoteFamilyFor,
	NoteLemmaKindFor,
} from "./renderer";
import { renderDefaultAttestationFusion } from "./renderers/attestation/fusion/default";
import { renderDefaultAttestationRoutes } from "./renderers/attestation/routes/default";
import { renderDefaultAttestationSource } from "./renderers/attestation/source-contexts/default";
import {
	renderDefaultAttestationGuide,
	renderDefaultLemmaGuide,
	renderDefaultReadingGuide,
	renderDefaultSurfaceGuide,
} from "./renderers/common/guide-block";
import { renderDefaultLemmaFormations } from "./renderers/lemma/formations/default";
import { renderDefaultLemmaHeading } from "./renderers/lemma/heading/default";
import { renderDefaultLemmaRoutes } from "./renderers/lemma/routes/default";
import { renderDefaultReadingBreakdown } from "./renderers/reading/breakdown/default";
import { renderReadingDefinition } from "./renderers/reading/definition/static";
import { DefaultReadingHeadingRenderer } from "./renderers/reading/heading/default";
import { renderReadingPersonalAnnotation } from "./renderers/reading/personal-annotation/default";
import { renderDefaultReadingRelations } from "./renderers/reading/relations/default";
import { renderDefaultReadingSourceContexts } from "./renderers/reading/source-contexts/default";
import { renderDefaultReadingTranslations } from "./renderers/reading/translations/default";
import { renderDefaultShadowFormations } from "./renderers/shadow/formations/default";
import { renderDefaultShadowHeading } from "./renderers/shadow/heading/default";
import { renderDefaultShadowRelations } from "./renderers/shadow/relations/default";
import { renderDefaultSurfaceRoutes } from "./renderers/surface/routes/default";
import { renderDefaultSurfaceSourceContexts } from "./renderers/surface/source-contexts/default";

type BlockMap<
	L extends SupportedTargetLanguage,
	N extends NoteKind,
	F extends NoteFamilyFor<L>,
	K extends NoteLemmaKindFor<L, F>,
> = Partial<Record<NoteBlockKind, NoteBlockRenderer<L, N, F, K>>>;
type GrammaticalRegistry<
	L extends SupportedTargetLanguage,
	N extends GrammaticalNoteKind,
> = Partial<{
	[F in NoteFamilyFor<L>]: Partial<{
		[K in NoteLemmaKindFor<L, F>]: BlockMap<L, N, F, K>;
	}>;
}>;
type NoteRegistry<
	L extends SupportedTargetLanguage,
	N extends NoteKind,
> = N extends "Surface"
	? Partial<Record<NoteBlockKind, NoteBlockRenderer<L, "Surface">>>
	: N extends GrammaticalNoteKind
		? GrammaticalRegistry<L, N>
		: never;
type LanguageRegistry<L extends SupportedTargetLanguage> = {
	[N in NoteKind]: NoteRegistry<L, N>;
};

export type RendererRegistry<
	L extends SupportedTargetLanguage = never,
	N extends NoteKind = never,
	F extends L extends SupportedTargetLanguage
		? NoteFamilyFor<L>
		: never = never,
	K extends string = never,
> = [L] extends [never]
	? { [Language in SupportedTargetLanguage]: LanguageRegistry<Language> }
	: L extends SupportedTargetLanguage
		? [N] extends [never]
			? LanguageRegistry<L>
			: N extends NoteKind
				? [F] extends [never]
					? NoteRegistry<L, N>
					: N extends GrammaticalNoteKind
						? F extends NoteFamilyFor<L>
							? [K] extends [never]
								? Partial<{
										[K2 in NoteLemmaKindFor<
											L,
											F
										>]: BlockMap<L, N, F, K2>;
									}>
								: K extends NoteLemmaKindFor<L, F>
									? BlockMap<L, N, F, K>
									: never
							: never
						: never
				: never
		: never;

/**
 * Sparse per-language block renderer overrides merged onto universal defaults
 * derived from Dumrel capabilities (`selectKnowledge`, `allowedComplementKinds`)
 * (#1386). A new language only supplies the routes and headings that diverge
 * from universal defaults instead of duplicating a ~270-line full route table.
 */
export type LanguageRendererOverrides<L extends SupportedTargetLanguage> = {
	readonly Surface?: NoteRegistry<L, "Surface">;
	readonly Reading?: NoteRegistry<L, "Reading">;
	readonly Lemma?: NoteRegistry<L, "Lemma">;
	readonly Attestation?: NoteRegistry<L, "Attestation">;
	readonly Shadow?: NoteRegistry<L, "Shadow">;
	/** Default Valency Block renderer applied to every route whose Dumrel valency policy allows complements. */
	readonly readingValency?: NoteBlockRenderer<L, "Reading">;
	/** Optional default Attestation Heading renderer applied to every Attestation route. */
	readonly attestationHeading?: NoteBlockRenderer<L, "Attestation">;
};

export type AnyBlockMap = Partial<
	Record<NoteBlockKind, (context: never) => ReactElement | null>
>;

const UNIT_NOTE_FAMILIES: ReadonlySet<string> = new Set([
	"Lexeme",
	"Locution",
	"Saying",
	"Morpheme",
]);

const DEFAULT_SURFACE_BLOCKS = {
	SourceContexts: renderDefaultSurfaceSourceContexts,
	Guide: renderDefaultSurfaceGuide,
	Routes: renderDefaultSurfaceRoutes,
} as AnyBlockMap;

const DEFAULT_LEMMA_BLOCKS = {
	Heading: renderDefaultLemmaHeading,
	Guide: renderDefaultLemmaGuide,
	Routes: renderDefaultLemmaRoutes,
	Formations: renderDefaultLemmaFormations,
} as AnyBlockMap;

const DEFAULT_ATTESTATION_BLOCKS = {
	SourceContexts: renderDefaultAttestationSource,
	Guide: renderDefaultAttestationGuide,
	Fusion: renderDefaultAttestationFusion,
	Routes: renderDefaultAttestationRoutes,
} as AnyBlockMap;

const DEFAULT_SHADOW_BLOCKS = {
	Heading: renderDefaultShadowHeading,
	Relations: renderDefaultShadowRelations,
	Formations: renderDefaultShadowFormations,
} as AnyBlockMap;

const DEFAULT_READING_BASE_BLOCKS = {
	Heading: DefaultReadingHeadingRenderer,
	SourceContexts: renderDefaultReadingSourceContexts,
	Breakdown: renderDefaultReadingBreakdown,
	Definition: renderReadingDefinition,
	Translations: renderDefaultReadingTranslations,
	Guide: renderDefaultReadingGuide,
	PersonalAnnotation: renderReadingPersonalAnnotation,
} as AnyBlockMap;

function lookupGrammaticalOverride(
	table: unknown,
	family: string,
	kind: string,
): AnyBlockMap | undefined {
	if (!table || typeof table !== "object") return undefined;
	const byFamily = table as Readonly<
		Record<string, Readonly<Record<string, AnyBlockMap>> | undefined>
	>;
	return byFamily[family]?.[kind];
}

type LanguageNoteCoordinates<L extends SupportedTargetLanguage> = {
	readonly language: L;
	readonly noteKind: NoteKind;
	readonly family?: string;
	readonly kind?: string;
};

/**
 * Resolves the block renderer map for one Note coordinate by deriving
 * universal defaults from Dumrel capabilities and merging the language's
 * sparse `LanguageRendererOverrides`.
 */
export function resolveLanguageBlockMap<L extends SupportedTargetLanguage>(
	coordinates: LanguageNoteCoordinates<L>,
	overrides: LanguageRendererOverrides<L>,
): AnyBlockMap | null {
	const { language, noteKind, family, kind } = coordinates;
	if (noteKind === "Surface") {
		return {
			...DEFAULT_SURFACE_BLOCKS,
			...(overrides.Surface as AnyBlockMap | undefined),
		};
	}
	if (!family || !kind || !UNIT_NOTE_FAMILIES.has(family)) return null;
	const route = { language, family, kind } as Dumling.LemmaRoute;
	const selected = selectKnowledge({ route });
	if (!selected.success) return null;

	const routeOverride = lookupGrammaticalOverride(
		overrides[noteKind],
		family,
		kind,
	);

	switch (noteKind) {
		case "Lemma":
			return { ...DEFAULT_LEMMA_BLOCKS, ...routeOverride };
		case "Shadow":
			return { ...DEFAULT_SHADOW_BLOCKS, ...routeOverride };
		case "Attestation":
			return {
				...DEFAULT_ATTESTATION_BLOCKS,
				...(overrides.attestationHeading
					? {
							Heading:
								overrides.attestationHeading as AnyBlockMap["Heading"],
						}
					: {}),
				...routeOverride,
			};
		case "Reading":
			return {
				...DEFAULT_READING_BASE_BLOCKS,
				...("semanticRelations" in selected.value
					? {
							Relations:
								renderDefaultReadingRelations as AnyBlockMap["Relations"],
						}
					: {}),
				...(overrides.readingValency &&
				allowedComplementKinds(route).length > 0
					? {
							Valency:
								overrides.readingValency as AnyBlockMap["Valency"],
						}
					: {}),
				...routeOverride,
			};
	}
}
