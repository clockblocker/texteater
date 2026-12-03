/**
 * Dutch unit stage (`segmentDutchUnits`, Dumgen ADR 0010): thin wrapper
 * delegating to the unified `segment.inUnits` engine (`segment/engine/`) with
 * `dutchProfile`.
 */
import type * as Effect from "effect/Effect";
import type { SentenceSegmentation } from "../../language-module.js";
import type { Ask, AskFailure } from "../ask.js";
import { segmentUnitsWithEngine } from "../engine/run.js";
import type { Propose } from "../proposer.js";
import type { Unit } from "../segmented-sentence.js";
import type { Degraded } from "../stage-graph.js";
import { dutchProfile } from "./profile.js";

/** Dutch unit stage: groups ResolvableText segments into biggest units and routes each to a Dutch Route. */
export const segmentDutchUnits = (
	segmentation: SentenceSegmentation,
	ask: Ask,
	propose?: Propose,
): Effect.Effect<
	{ readonly units: readonly Unit[]; readonly degraded: readonly Degraded[] },
	AskFailure
> => segmentUnitsWithEngine(dutchProfile, segmentation, ask, propose);
