import type { SupportedTargetLanguage } from "../../shared/supported-target-language";
import { DE_RENDERER_OVERRIDES } from "./de/overrides";
import { NL_RENDERER_OVERRIDES } from "./nl/overrides";
import { LANGUAGE_RENDERER_OVERRIDES } from "./renderer-registry";
import type {
	NoteBlockRenderer,
	ReadingRenderContext,
} from "./universal/blocks/renderer";
import type {
	LanguageRendererOverrides,
	RendererRegistry,
} from "./universal/blocks/renderer-registry";
import { DefaultReadingHeadingRenderer } from "./universal/blocks/renderers/reading/heading/default";

DE_RENDERER_OVERRIDES satisfies LanguageRendererOverrides<"de">;
NL_RENDERER_OVERRIDES satisfies LanguageRendererOverrides<"nl">;
LANGUAGE_RENDERER_OVERRIDES satisfies {
	readonly [L in SupportedTargetLanguage]: LanguageRendererOverrides<L>;
};

type OverridesWithoutGerman = Omit<typeof LANGUAGE_RENDERER_OVERRIDES, "de">;
declare const overridesWithoutGerman: OverridesWithoutGerman;
// @ts-expect-error Every supported language must own an overrides entry.
const missingLanguage: {
	readonly [L in SupportedTargetLanguage]: LanguageRendererOverrides<L>;
} = overridesWithoutGerman;
void missingLanguage;

DE_RENDERER_OVERRIDES.Reading.Lexeme satisfies RendererRegistry<
	"de",
	"Reading",
	"Lexeme"
>;
DE_RENDERER_OVERRIDES.Reading.Lexeme.VERB satisfies RendererRegistry<
	"de",
	"Reading",
	"Lexeme",
	"VERB"
>;

DefaultReadingHeadingRenderer satisfies NoteBlockRenderer<
	"de",
	"Reading",
	"Lexeme",
	"NOUN"
>;
DE_RENDERER_OVERRIDES.Reading.Lexeme.VERB.Heading satisfies NoteBlockRenderer<
	"de",
	"Reading",
	"Lexeme",
	"VERB"
>;

// @ts-expect-error Only supported target languages can own a registry.
type UnknownLanguageRegistry = RendererRegistry<"fr">;
// @ts-expect-error Only stable Note kinds can own a registry slice.
type UnknownNoteRegistry = RendererRegistry<"de", "Resolution">;
// @ts-expect-error Only grammatical Families supported by the language are valid.
type InvalidFamilyRegistry = RendererRegistry<"de", "Reading", "Unknown">;
type InvalidFamilyKindRegistry = RendererRegistry<
	"de",
	"Reading",
	"Lexeme",
	"Saying"
>;
// @ts-expect-error A Saying Kind cannot address a Lexeme slice.
const invalidFamilyKindRegistry: InvalidFamilyKindRegistry = {};
void (null as unknown as UnknownLanguageRegistry);
void (null as unknown as UnknownNoteRegistry);
void (null as unknown as InvalidFamilyRegistry);
void invalidFamilyKindRegistry;

const nounOnlyHeading = (
	_context: ReadingRenderContext<"de", "Lexeme", "NOUN">,
) => null;
const verbRoute = {
	Lexeme: {
		VERB: {
			// @ts-expect-error A NOUN renderer cannot be registered for a VERB route.
			Heading: nounOnlyHeading,
		},
	},
} satisfies RendererRegistry<"de", "Reading">;
void verbRoute;

const invalidBlock = {
	Heading: DefaultReadingHeadingRenderer,
	// @ts-expect-error Unknown Blocks cannot enter a route map.
	PronunciationGuide: DefaultReadingHeadingRenderer,
} satisfies RendererRegistry<"de", "Reading", "Lexeme", "NOUN">;
void invalidBlock;
