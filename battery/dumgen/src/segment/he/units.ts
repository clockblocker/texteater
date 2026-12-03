/**
 * Hebrew unit stage (`segmentHebrewUnits`): thin wrapper delegating to the
 * unified `segment.inUnits` engine (`segment/engine/`) with `hebrewProfile`.
 */
import type * as Effect from "effect/Effect";
import type { Ask, AskFailure } from "../ask.js";
import { segmentUnitsWithEngine } from "../engine/run.js";
import type { EngineUnitsResult } from "../engine/types.js";
import type { Propose } from "../proposer.js";
import type { Segment } from "../segmented-sentence.js";
import { hebrewProfile } from "./profile.js";

/** Groups one Hebrew Sentence's Segments into its biggest units and routes each. */
export const segmentHebrewUnits = (
	segmentation: { readonly segments: readonly Segment[] },
	ask: Ask,
	propose?: Propose,
): Effect.Effect<EngineUnitsResult<"he">, AskFailure> =>
	segmentUnitsWithEngine(hebrewProfile, segmentation, ask, propose);
