/**
 * German unit stage (`segmentGermanUnits`, Dumgen ADR 0010): thin wrapper
 * delegating to the unified `segment.inUnits` engine (`segment/engine/`) with
 * `germanProfile(inventory)`.
 */
import type * as Effect from "effect/Effect";
import type { Ask, AskFailure } from "../ask.js";
import { segmentUnitsWithEngine } from "../engine/run.js";
import type { Propose } from "../proposer.js";
import type { Segment, Unit } from "../segmented-sentence.js";
import type { Degraded } from "../stage-graph.js";
import { authoredInventory, type GermanInventory } from "./inventory.js";
import { germanProfile } from "./profile.js";

/** One Sentence's units, and the stages whose failed request they were settled without. */
export type GermanUnits = {
	readonly units: readonly Unit[];
	readonly degraded: readonly Degraded[];
};

/** Groups one German Sentence's Segments into its biggest units and routes each. */
export const segmentGermanUnits = (
	sentence: { readonly segments: readonly Segment[] },
	ask: Ask,
	propose?: Propose,
	inventory: GermanInventory = authoredInventory,
): Effect.Effect<GermanUnits, AskFailure> =>
	segmentUnitsWithEngine(germanProfile(inventory), sentence, ask, propose);
