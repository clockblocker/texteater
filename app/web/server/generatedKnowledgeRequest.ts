import { routeOf } from "dumling";
import type * as Dumling from "dumling/types";
import { directRelationsFor, selectKnowledge } from "dumrel";
import type * as Dumrel from "dumrel/types";
import type { SupportedTargetLanguage } from "../shared/supported-target-language";

/**
 * The Knowledge one occurrence asks for. The base request of a route with a
 * Valency Frame includes `valency`, so the Knowledge call that creates the
 * Reading proposes its whole frame (ADR 0034); a retry drops it once a frame
 * is stored. A Reading whose Knowledge is already Full asks only for missing
 * translation languages (`topUpOnly`). Government a sentence attests travels
 * beside the request, never in it.
 */
export function generationRequestFor(
	reading: { readonly lemma: Dumling.Lemma<SupportedTargetLanguage> },
	qualifiedKinds: readonly Dumrel.DirectSemanticRelation[],
	options: {
		readonly translationLanguages?: readonly Dumrel.TranslationLanguage[];
		readonly semanticRelations?: Readonly<Record<string, boolean>>;
		readonly topUpOnly?: boolean;
	} = {},
) {
	const selected = selectKnowledge({
		route: routeOf(reading.lemma),
		settings: {
			translations: Object.fromEntries(
				(["en", "ru"] as const).map((language) => [
					language,
					options.translationLanguages?.includes(language) ?? true,
				]),
			),
			...(options.semanticRelations
				? { semanticRelations: options.semanticRelations }
				: {}),
		},
	});
	if (!selected.success) throw selected.error;
	const applicable = selected.value;
	if (options.topUpOnly) {
		return applicable.translations
			? { translations: applicable.translations }
			: {};
	}
	const { source: _source, ...request } = applicable;
	const allowed = new Set(qualifiedKinds);
	const semanticRelations = Object.fromEntries(
		directRelationsFor(reading.lemma.language).flatMap((relation) =>
			allowed.has(relation) &&
			applicable.semanticRelations?.[relation] === null
				? [[relation, null]]
				: [],
		),
	);
	if (Object.keys(semanticRelations).length > 0) {
		return { ...request, semanticRelations };
	}
	const { semanticRelations: _semanticRelations, ...baseRequest } = request;
	return baseRequest;
}
