/**
 * English unit stage (`segmentEnglishUnits`): thin wrapper delegating to the
 * unified `segment.inUnits` engine (`segment/engine/`) with `englishProfile`.
 */
import type * as Effect from "effect/Effect";
import type { Ask, AskFailure } from "../ask.js";
import { segmentUnitsWithEngine } from "../engine/run.js";
import type { EngineUnitsResult } from "../engine/types.js";
import type { Propose } from "../proposer.js";
import type { Segment } from "../segmented-sentence.js";
import { englishProfile } from "./profile.js";

/** Groups one English Sentence's Segments into its biggest units and routes each. */
export const segmentEnglishUnits = (
	segmentation: { readonly segments: readonly Segment[] },
	ask: Ask,
	propose?: Propose,
): Effect.Effect<EngineUnitsResult<"en">, AskFailure> =>
	segmentUnitsWithEngine(englishProfile, segmentation, ask, propose);
