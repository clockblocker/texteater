/**
 * `resolve.grammar` (#859): the stored unit a click landed on comes in, its
 * Attestation goes out, or the judge's Unresolved, or a Catalog Miss. The
 * click's language module resolves it.
 */
import * as Effect from "effect/Effect";
import type { CallLog } from "../call.js";
import type { InvalidModelOutput, ProviderFailure } from "../errors.js";
import type { Jev } from "../jev-call.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import type { Luna } from "../luna-call.js";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";
import type { GrammarResolution, ResolveGrammarInput } from "./types.js";

/**
 * Resolves one click. A language with no module, a Sentence whose
 * segmentation failed, a unit routed to another language, or a unit that
 * is no unit of its Sentence is bad input, a Defect raised before anything
 * is asked.
 */
export const resolveGrammar = <L extends SegmentLanguage = SegmentLanguage>(
	input: ResolveGrammarInput<L>,
): Effect.Effect<
	GrammarResolution<L>,
	ProviderFailure | InvalidModelOutput,
	Jev | Luna | CallLog
> =>
	Effect.gen(function* () {
		const modules = yield* Languages;
		const module = languageModuleOf(modules, input.language);
		if (module === undefined)
			return yield* Effect.die(
				Error(
					unsupportedLanguageMessage(
						"resolve.grammar",
						modules,
						input.language,
					),
				),
			);
		if (input.sentence.failed)
			return yield* Effect.die(
				Error(
					"The Sentence's segmentation failed; segment it again before resolving a click on it",
				),
			);
		if (
			input.unit.route !== "Unresolved" &&
			input.unit.route.language !== input.language
		)
			return yield* Effect.die(
				Error(
					`resolve.grammar received a ${JSON.stringify(input.unit.route.language)} unit route for ${JSON.stringify(input.language)} input`,
				),
			);
		return yield* module.resolveGrammar(input);
	});
