export {
	compileAuthoredGuide,
	compileAuthoredGuides,
} from "./guides/compile.js";
export {
	compileGuideExample,
	stripArabicDiacritics,
} from "./guides/example-dsl.js";
export { authoredGuides, guidesForLanguage } from "./guides/registry.js";
export type {
	AuthoredGuide,
	AuthoredLocalizedGuideCopy,
	AuthorGuideExample,
	CompiledAuthoredGuide,
	CompiledLocalizedGuideCopy,
	ExampleSegment,
	ExampleToken,
	FeatureMatch,
	GuideAnchor,
	GuideBeat,
	GuideExample,
	GuideLevel,
	GuideNoteScope,
	GuidePredicate,
	GuidePriority,
	GuideScope,
	HighlightRole,
	MorphHint,
} from "./guides/types.js";
export {
	MAX_GUIDE_ONE_LINER_LENGTH,
	MAX_USAGE_TIP_LENGTH,
	validateGuideCatalog,
} from "./guides/validate.js";
