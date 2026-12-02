/**
 * The Dutch body of `resolve.grammar`: resolves a clicked Dutch unit into a
 * Dumling-verified Dutch `Attestation`, `Unresolved`, or `CatalogMiss`,
 * routing closed `DET`/`PRON` units through `resolveDutchClosedClass` and all
 * open/PART routes through `resolveDutchOpenRoute`.
 */
import { parseUnit } from "dumling";
import * as Effect from "effect/Effect";
import { CallLog } from "../../call.js";
import type { InvalidModelOutput, ProviderFailure } from "../../errors.js";
import { type Jev, stageAsk } from "../../jev-call.js";
import type { Luna } from "../../luna-call.js";
import { parsedDescription } from "../reading-helpers.js";
import { validateUnitSegments } from "../target.js";
import type { GrammarResolution, ResolveGrammarInput } from "../types.js";
import { resolveDutchClosedClass } from "./closed-class.js";
import { dutchLunaAhead, resolveDutchOpenRoute } from "./open-route.js";

export { dutchLunaAhead };

/** Resolves one click on a segmented Dutch Sentence. */
export const resolveDutchGrammar = Effect.fnUntraced(function* (
	input: ResolveGrammarInput<"nl">,
): Effect.fn.Return<
	GrammarResolution<"nl">,
	ProviderFailure | InvalidModelOutput,
	Jev | Luna | CallLog
> {
	const { unit, sentence } = input;
	const log = yield* CallLog;
	if (unit.route === "Unresolved") {
		log.resolution({ outcome: "Unresolved", reason: "UnresolvedUnit" });
		return { _tag: "Unresolved" };
	}
	if (unit.route.language !== "nl") {
		throw Error(
			`Expected Dutch route in resolveDutchGrammar, got ${unit.route.language}`,
		);
	}
	const route = unit.route;
	validateUnitSegments(sentence, unit);
	const ask = yield* stageAsk;

	const closedOutcome = yield* resolveDutchClosedClass(
		sentence.text,
		sentence.segments,
		unit,
		input.neighbours,
		ask,
	);
	const outcome =
		closedOutcome ??
		(yield* resolveDutchOpenRoute(
			route,
			sentence.text,
			sentence.segments,
			unit,
			input.lemmaCandidates,
			ask,
		));

	if (outcome._tag === "Unresolved") {
		log.resolution({ outcome: "Unresolved", reason: outcome.reason });
		return { _tag: "Unresolved" };
	}
	if (outcome._tag === "CatalogMiss") {
		log.resolution({ outcome: "CatalogMiss", reason: outcome.message });
		return { _tag: "CatalogMiss", route, message: outcome.message };
	}

	const parsed = parseUnit(outcome.attestation);
	if (!parsed.success) {
		throw Error(
			`Dumgen built a Dutch Attestation Dumling rejects: ${parsed.error.message}`,
		);
	}
	const { chain } = parsed;
	if (
		chain.unitKind !== "Attestation" ||
		chain.language !== "nl" ||
		chain.family !== route.family ||
		chain.kind !== route.kind
	) {
		throw Error("The Dutch Attestation left the unit's route");
	}
	const attestation = chain.value;
	const draftedRaw =
		"drafted" in outcome && typeof outcome.drafted === "string"
			? outcome.drafted
			: undefined;
	const drafted =
		draftedRaw === undefined
			? undefined
			: parsedDescription(attestation.surface.lemma, draftedRaw);
	if (draftedRaw !== undefined && drafted === undefined) {
		log.event({
			name: "DraftDropped",
			data: { drafted: draftedRaw.slice(0, 80) },
		});
	}
	log.resolution({ outcome: "Resolved" });
	return {
		_tag: "Resolved",
		attestation,
		...(drafted === undefined ? {} : { drafted }),
	};
});
