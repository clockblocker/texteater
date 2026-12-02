/**
 * `knowledge.produce` (#883): the Knowledge one occurrence asks for its
 * resolved Reading. The Reading's language module produces it.
 */
import * as Effect from "effect/Effect";
import type { CallLog } from "../call.js";
import type { Jev } from "../jev-call.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import type { Luna } from "../luna-call.js";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";
import type { KnowledgeProduction, ProduceKnowledgeInput } from "./types.js";

/**
 * Produces the Knowledge `input` asks for. A language with no module, or a
 * Reading of another language than the input's, is bad input, a Defect
 * raised before anything is asked; the module checks the rest.
 */
export const produceKnowledge = <
	E,
	L extends SegmentLanguage = SegmentLanguage,
>(
	input: ProduceKnowledgeInput<E, L>,
): Effect.Effect<KnowledgeProduction<L>, E, Jev | Luna | CallLog> =>
	Effect.gen(function* () {
		const modules = yield* Languages;
		const language: string = input.reading.lemma.language;
		const module = languageModuleOf(modules, input.language);
		if (module === undefined)
			return yield* Effect.die(
				Error(
					unsupportedLanguageMessage(
						"knowledge.produce",
						modules,
						input.language,
					),
				),
			);
		if (language !== input.language)
			return yield* Effect.die(
				Error(
					`knowledge.produce received a ${JSON.stringify(language)} Reading for ${JSON.stringify(input.language)} input`,
				),
			);
		return yield* module.produceKnowledge(input);
	});
