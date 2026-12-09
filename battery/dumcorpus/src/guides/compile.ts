import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import { compileGuideExample } from "./example-dsl.js";
import type {
	AuthoredGuide,
	CompiledAuthoredGuide,
	CompiledLocalizedGuideCopy,
} from "./types.js";

/** Compiles one `AuthoredGuide`'s DSL examples into static script-safe tokens. */
export function compileAuthoredGuide<L extends Dumling.Language>(
	guide: AuthoredGuide<L>,
): CompiledAuthoredGuide<L> {
	const compiledEntries = Object.entries(guide.copy).flatMap(
		([locale, localized]) => {
			if (!localized) return [];
			const compiled: CompiledLocalizedGuideCopy = {
				title: localized.title,
				oneLiner: localized.oneLiner,
				beats: localized.beats,
				examples: localized.examples.map((example) =>
					compileGuideExample(guide.language, example),
				),
				...(localized.l1Contrast !== undefined
					? { l1Contrast: localized.l1Contrast }
					: {}),
			};
			return [[locale, compiled] as const];
		},
	);
	const compiledCopy = Object.fromEntries(compiledEntries) as Readonly<
		{ readonly en: CompiledLocalizedGuideCopy } & Partial<
			Record<Dumrel.TranslationLanguage, CompiledLocalizedGuideCopy>
		>
	>;
	return {
		...guide,
		copy: compiledCopy,
	};
}

/** Compiles an array of authored guides into static token form. */
export function compileAuthoredGuides<L extends Dumling.Language>(
	guides: readonly AuthoredGuide<L>[],
): readonly CompiledAuthoredGuide<L>[] {
	return guides.map((guide) => compileAuthoredGuide(guide));
}
